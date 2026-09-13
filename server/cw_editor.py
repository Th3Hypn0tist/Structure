from __future__ import annotations

import copy
import json
import threading
from pathlib import PurePosixPath
from typing import Any

from CIC.cw_version import stamp_entity_version, verify_entity_version
from server.cw_package_reader import is_cw_package_files, read_cw_input
from server.cw_projection import build_cw_projection
from server.cw_surface_projection import apply_canonical_property_surfaces


class CWEditorError(ValueError):
    pass


def _source_key(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWEditorError("CW source_id must be a non-empty string")
    return value.strip()


def _copy_files(files: Any) -> list[dict[str, str]]:
    if not isinstance(files, list) or not files:
        raise CWEditorError("CW editor requires a non-empty CW artifact array")
    copied: list[dict[str, str]] = []
    for item in files:
        if not isinstance(item, dict):
            raise CWEditorError("CW editor artifact entry must be an object")
        path = item.get("path")
        content = item.get("content")
        if not isinstance(path, str) or not path:
            raise CWEditorError("CW editor artifact path missing")
        if not isinstance(content, str):
            raise CWEditorError(f"CW editor artifact content must be text: {path}")
        copied.append({"path": path.replace("\\", "/"), "content": content})
    return copied


def _parse(content: str, path: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWEditorError(f"invalid CW JSON serialization in {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWEditorError(f"CW artifact root must be an object: {path}")
    return value


def _manifest(files: list[dict[str, str]]) -> tuple[int, str, dict[str, Any]]:
    if len(files) == 1:
        path = files[0]["path"]
        suffix = PurePosixPath(path).suffix.lower()
        if suffix not in {".cw", ".json"}:
            raise CWEditorError(f"monolithic CW must use .cw or .json: {path}")
        return 0, path, _parse(files[0]["content"], path)

    matches = [
        index for index, item in enumerate(files)
        if PurePosixPath(item["path"]).name == "model.cw"
    ]
    if len(matches) != 1:
        raise CWEditorError(f"sharded CW editor requires exactly one model.cw; found {len(matches)}")
    index = matches[0]
    return index, files[index]["path"], _parse(files[index]["content"], files[index]["path"])


def _artifact_index(files: list[dict[str, str]], path: str) -> int:
    matches = [index for index, item in enumerate(files) if item["path"] == path]
    if len(matches) != 1:
        raise CWEditorError(f"CW artifact resolution must be unique: {path}")
    return matches[0]


def _entity_in(document: dict[str, Any], entity_ref: str, path: str) -> dict[str, Any]:
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWEditorError(f"CW entities must be an array: {path}")
    matches = [item for item in entities if isinstance(item, dict) and item.get("id") == entity_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW Entity {entity_ref} must resolve exactly once; found {len(matches)}")
    return matches[0]


def _package_entity_artifact(
    files: list[dict[str, str]], entity_ref: str
) -> tuple[int, dict[str, Any], dict[str, Any], bool]:
    resolved = read_cw_input(files)
    package = resolved.get("package")
    if not isinstance(package, dict):
        raise CWEditorError("CW package editor could not resolve package context")

    manifest_path = package.get("manifest_path")
    model_root = package.get("model_root")
    if not isinstance(manifest_path, str) or not isinstance(model_root, str):
        raise CWEditorError("CW package Model paths are unresolved")

    manifest_index = _artifact_index(files, manifest_path)
    manifest = _parse(files[manifest_index]["content"], manifest_path)
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        raise CWEditorError("CW package Model manifest shards must be an array")

    matches = [item for item in shards if isinstance(item, dict) and item.get("entity_ref") == entity_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW package manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
    artifact_ref = matches[0].get("artifact_ref")
    if not isinstance(artifact_ref, str) or not artifact_ref:
        raise CWEditorError(f"CW package shard artifact_ref missing for {entity_ref}")

    shard_path = str(PurePosixPath(model_root) / PurePosixPath(artifact_ref))
    index = _artifact_index(files, shard_path)
    document = _parse(files[index]["content"], shard_path)
    if document.get("id") != entity_ref or not isinstance(document.get("properties"), list):
        raise CWEditorError(f"CW package shard does not contain direct Entity {entity_ref}: {shard_path}")
    return index, document, document, True


def _entity_artifact(
    files: list[dict[str, str]], entity_ref: str
) -> tuple[int, dict[str, Any], dict[str, Any], bool]:
    if is_cw_package_files(files):
        return _package_entity_artifact(files, entity_ref)

    manifest_index, manifest_path, manifest = _manifest(files)
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        return manifest_index, manifest, _entity_in(manifest, entity_ref, manifest_path), False

    matches = [item for item in shards if isinstance(item, dict) and item.get("entity_ref") == entity_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW shard manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
    artifact_ref = matches[0].get("artifact_ref")
    if not isinstance(artifact_ref, str) or not artifact_ref:
        raise CWEditorError(f"CW shard artifact_ref missing for {entity_ref}")
    root = PurePosixPath(manifest_path).parent
    upload_path = str(root / PurePosixPath(artifact_ref)) if str(root) != "." else artifact_ref
    index = _artifact_index(files, upload_path)
    document = _parse(files[index]["content"], files[index]["path"])
    if document.get("id") != entity_ref or not isinstance(document.get("properties"), list):
        raise CWEditorError(f"CW shard does not contain direct Entity {entity_ref}: {upload_path}")
    return index, document, document, True


def _all_entities(files: list[dict[str, str]]) -> list[dict[str, Any]]:
    document = read_cw_input(files)["document"]
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWEditorError("composed CW entities must be an array")
    return [copy.deepcopy(item) for item in entities if isinstance(item, dict)]


def _property_owner(files: list[dict[str, str]], property_ref: str) -> str | None:
    matches: list[str] = []
    for entity in _all_entities(files):
        for prop in entity.get("properties", []):
            if isinstance(prop, dict) and prop.get("id") == property_ref:
                matches.append(entity["id"])
    if len(matches) > 1:
        raise CWEditorError(f"CW Property identity is not unique: {property_ref}")
    return matches[0] if matches else None


def _resolve_target(
    files: list[dict[str, str]], target_ref: str
) -> tuple[int, dict[str, Any], dict[str, Any], dict[str, Any], bool]:
    entity_ids = {item["id"] for item in _all_entities(files)}
    if target_ref in entity_ids:
        index, document, entity, direct = _entity_artifact(files, target_ref)
        return index, document, entity, entity, direct

    owner_ref = _property_owner(files, target_ref)
    if owner_ref is None:
        raise CWEditorError(f"canonical target does not resolve: {target_ref}")
    index, document, entity, direct = _entity_artifact(files, owner_ref)
    matches = [item for item in entity.get("properties", []) if isinstance(item, dict) and item.get("id") == target_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW Property {target_ref} must resolve exactly once; found {len(matches)}")
    return index, document, entity, matches[0], direct


def _mutation_path(value: Any) -> tuple[str, ...]:
    if not isinstance(value, list) or not value or len(value) > 16:
        raise CWEditorError("CW mutation path must contain 1..16 field names")
    result: list[str] = []
    for field in value:
        if not isinstance(field, str) or not field or field in {"__proto__", "prototype", "constructor"}:
            raise CWEditorError("CW mutation path contains an invalid field name")
        result.append(field)
    if result[0] == "id":
        raise CWEditorError("canonical identity cannot be changed by editor mutation")
    return tuple(result)


def _apply(target: dict[str, Any], mutation: dict[str, Any]) -> None:
    operation = mutation.get("op")
    if operation not in {"set", "remove"}:
        raise CWEditorError(f"unsupported CW mutation operation: {operation!r}")
    path = _mutation_path(mutation.get("path"))
    container = target
    for field in path[:-1]:
        child = container.get(field)
        if not isinstance(child, dict):
            raise CWEditorError(f"CW mutation path is not an object at {field!r}")
        container = child
    field = path[-1]
    if operation == "remove":
        if field not in container:
            raise CWEditorError(f"CW mutation remove target does not exist: {'.'.join(path)}")
        del container[field]
    else:
        container[field] = copy.deepcopy(mutation.get("value"))


def _serialize_entity_version(document: dict[str, Any], entity: dict[str, Any], direct: bool) -> dict[str, Any]:
    stamped = stamp_entity_version(entity)
    verify_entity_version(stamped)
    if direct:
        return stamped
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWEditorError("monolithic CW entities must be an array")
    for index, item in enumerate(entities):
        if isinstance(item, dict) and item.get("id") == entity.get("id"):
            entities[index] = stamped
            return document
    raise CWEditorError(f"edited Entity disappeared from artifact: {entity.get('id')}")


def _project(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    model = build_cw_projection(files, source_id=source_id)
    return apply_canonical_property_surfaces(model, files)


class CWEditorStore:
    """Transactional editor over mounted CW artifacts.

    Projection state stays derived/read-only. Mutations are applied to a deep
    candidate copy, changed Entities receive a new Node version, and the entire
    candidate must pass the same package-aware CW ingress/projection gate before
    it replaces the accepted mounted source.
    """

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._files_by_source: dict[str, list[dict[str, str]]] = {}

    def project(self, files: Any, *, source_id: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        candidate = _copy_files(files)
        projection = _project(candidate, source_id)
        with self._lock:
            self._files_by_source[source_id] = candidate
        return projection

    def entity(self, *, source_id: str, entity_ref: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity ref is required")
        with self._lock:
            files = copy.deepcopy(self._files_by_source.get(source_id))
        if not files:
            raise CWEditorError(f"CW source is not mounted: {source_id}")
        matches = [item for item in _all_entities(files) if item.get("id") == entity_ref]
        if len(matches) != 1:
            raise CWEditorError(f"CW Entity {entity_ref} must resolve exactly once; found {len(matches)}")
        return matches[0]

    def mutate(self, *, source_id: str, mutations: Any) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(mutations, list) or not mutations or len(mutations) > 128:
            raise CWEditorError("CW mutate requires 1..128 mutation records")
        for mutation in mutations:
            if not isinstance(mutation, dict):
                raise CWEditorError("CW mutation records must be objects")
            if not isinstance(mutation.get("target_ref"), str) or not mutation["target_ref"]:
                raise CWEditorError("CW mutation target_ref is required")

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(accepted)

            for mutation in mutations:
                index, document, entity, target, direct = _resolve_target(candidate, mutation["target_ref"])
                _apply(target, mutation)
                finalized = _serialize_entity_version(document, entity, direct)
                candidate[index]["content"] = json.dumps(finalized, ensure_ascii=False, indent=2) + "\n"

            projection = _project(candidate, source_id)
            self._files_by_source[source_id] = candidate

        return {"projection": projection}

    def rename_entity(self, *, source_id: str, entity_ref: str, name: str) -> dict[str, Any]:
        if not isinstance(name, str) or not name.strip():
            raise CWEditorError("CW Entity name must be non-empty")
        result = self.mutate(
            source_id=source_id,
            mutations=[{
                "target_ref": entity_ref,
                "op": "set",
                "path": ["name"],
                "value": name.strip(),
            }],
        )
        return {
            "entity": self.entity(source_id=source_id, entity_ref=entity_ref),
            "projection": result["projection"],
        }
