from __future__ import annotations

import copy
import json
import threading
from pathlib import PurePosixPath
from typing import Any

from CIC.cw_version import stamp_entity_version, verify_entity_version
from server.cw_package_reader import read_cw_input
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
        if not isinstance(path, str) or not path:
            raise CWEditorError("CW editor artifact path missing")
        has_text = "content" in item
        has_binary = "content_base64" in item
        if has_text == has_binary:
            raise CWEditorError(f"CW editor artifact requires exactly one content encoding: {path}")
        normalized_path = path.replace("\\", "/")
        if has_text:
            content = item.get("content")
            if not isinstance(content, str):
                raise CWEditorError(f"CW editor artifact content must be text: {path}")
            copied.append({"path": normalized_path, "content": content})
        else:
            content_base64 = item.get("content_base64")
            if not isinstance(content_base64, str):
                raise CWEditorError(f"CW editor binary artifact content_base64 must be text: {path}")
            copied.append({"path": normalized_path, "content_base64": content_base64})
    return copied


def _parse(content: str, path: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWEditorError(f"invalid CW JSON serialization in {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWEditorError(f"CW artifact root must be an object: {path}")
    return value


def _artifact_index(files: list[dict[str, str]], path: str) -> int:
    matches = [index for index, item in enumerate(files) if item["path"] == path]
    if len(matches) != 1:
        raise CWEditorError(f"CW artifact resolution must be unique: {path}")
    return matches[0]


def _text_content(item: dict[str, str], path: str) -> str:
    content = item.get("content")
    if not isinstance(content, str):
        raise CWEditorError(f"canonical CW artifact must use text content encoding: {path}")
    return content


def _serialize(value: dict[str, Any]) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


def _entity_artifact(
    files: list[dict[str, str]], entity_ref: str
) -> tuple[int, dict[str, Any], dict[str, Any]]:
    resolved = read_cw_input(files)
    package = resolved["package"]

    manifest_path = package.get("manifest_path")
    model_root = package.get("model_root")
    if not isinstance(manifest_path, str) or not isinstance(model_root, str):
        raise CWEditorError("CW package Model paths are unresolved")

    manifest_index = _artifact_index(files, manifest_path)
    manifest = _parse(_text_content(files[manifest_index], manifest_path), manifest_path)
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
    entity = _parse(_text_content(files[index], shard_path), shard_path)
    if entity.get("id") != entity_ref or not isinstance(entity.get("properties"), list):
        raise CWEditorError(f"CW package shard does not contain direct Entity {entity_ref}: {shard_path}")
    return index, entity, entity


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
) -> tuple[int, dict[str, Any], dict[str, Any], dict[str, Any]]:
    entity_ids = {item["id"] for item in _all_entities(files)}
    if target_ref in entity_ids:
        index, document, entity = _entity_artifact(files, target_ref)
        return index, document, entity, entity

    owner_ref = _property_owner(files, target_ref)
    if owner_ref is None:
        raise CWEditorError(f"canonical target does not resolve: {target_ref}")
    index, document, entity = _entity_artifact(files, owner_ref)
    matches = [item for item in entity.get("properties", []) if isinstance(item, dict) and item.get("id") == target_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW Property {target_ref} must resolve exactly once; found {len(matches)}")
    return index, document, entity, matches[0]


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


def _serialize_entity_version(entity: dict[str, Any]) -> dict[str, Any]:
    stamped = stamp_entity_version(entity)
    verify_entity_version(stamped)
    return stamped


def _project(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    model = build_cw_projection(files, source_id=source_id)
    return apply_canonical_property_surfaces(model, files)


def _manifest_context(files: list[dict[str, str]]) -> tuple[dict[str, Any], int, dict[str, Any]]:
    package = read_cw_input(files)["package"]
    manifest_path = package.get("manifest_path")
    if not isinstance(manifest_path, str) or not manifest_path:
        raise CWEditorError("CW package Model manifest path is unresolved")
    index = _artifact_index(files, manifest_path)
    manifest = _parse(_text_content(files[index], manifest_path), manifest_path)
    if not isinstance(manifest.get("shards"), list):
        raise CWEditorError("CW package Model manifest shards must be an array")
    return package, index, manifest


def _safe_model_artifact_ref(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWEditorError("CW Entity artifact_ref must be a non-empty relative .cw path")
    raw = value.strip().replace("\\", "/")
    path = PurePosixPath(raw)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise CWEditorError(f"invalid CW Entity artifact_ref: {value!r}")
    if path.suffix.lower() != ".cw":
        raise CWEditorError("CW Entity artifact_ref must end in .cw")
    return str(path)


def _default_model_artifact_ref(entity: dict[str, Any], package: dict[str, Any]) -> str:
    entity_ref = entity.get("id")
    entity_type_ref = entity.get("entity_type_ref")
    if not isinstance(entity_ref, str) or not entity_ref:
        raise CWEditorError("new CW Entity requires a non-empty id")
    if not isinstance(entity_type_ref, str) or entity_type_ref not in package["nodetypes"]:
        raise CWEditorError(f"new CW Entity NodeType does not resolve: {entity_type_ref!r}")
    family_ref = package["nodetypes"][entity_type_ref]["family_ref"]
    prefix = f"{family_ref}:"
    if not entity_ref.startswith(prefix):
        raise CWEditorError(f"new CW Entity id must belong to {family_ref}: {entity_ref}")
    raw = entity_ref[len(prefix):]
    parts = raw.split(":") if raw else []
    if not parts or any(not part or part in {".", ".."} or "/" in part or "\\" in part for part in parts):
        raise CWEditorError(f"new CW Entity id cannot derive a safe shard path: {entity_ref}")
    family_id = family_ref.removeprefix("#")
    return str(PurePosixPath(family_id, *parts[:-1], f"{parts[-1]}.cw"))


def _asset_payload_paths(entity: dict[str, Any], package_root: str) -> set[str]:
    result: set[str] = set()
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "asset":
            continue
        value = prop.get("value")
        asset_ref = value.get("asset_ref") if isinstance(value, dict) else None
        if not isinstance(asset_ref, str) or not asset_ref:
            continue
        result.add(str(PurePosixPath(package_root, asset_ref)) if package_root else str(PurePosixPath(asset_ref)))
    return result


class CWEditorStore:
    """Transactional editor over mounted self-contained CW packages.

    Projection state stays derived/read-only. Mutations are applied to a deep
    candidate copy, changed Entities receive a new Node version, and the entire
    candidate must pass the same package-aware CW ingress/projection gate before
    it replaces the accepted mounted source. Opaque Asset payloads are preserved
    byte-for-byte as base64 package members and are never parsed by the editor.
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

    def files(self, *, source_id: str) -> list[dict[str, str]]:
        source_id = _source_key(source_id)
        with self._lock:
            files = copy.deepcopy(self._files_by_source.get(source_id))
        if not files:
            raise CWEditorError(f"CW source is not mounted: {source_id}")
        return files

    def entity(self, *, source_id: str, entity_ref: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity ref is required")
        files = self.files(source_id=source_id)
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
                index, _document, entity, target = _resolve_target(candidate, mutation["target_ref"])
                _apply(target, mutation)
                finalized = _serialize_entity_version(entity)
                candidate[index]["content"] = _serialize(finalized)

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

    def create_entity(
        self,
        *,
        source_id: str,
        entity: Any,
        artifact_ref: Any = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity, dict):
            raise CWEditorError("CW Entity create requires an entity object")
        draft = copy.deepcopy(entity)
        entity_ref = draft.get("id")
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("new CW Entity requires a non-empty id")
        if not isinstance(draft.get("name"), str) or not draft["name"].strip():
            raise CWEditorError("new CW Entity requires a non-empty name")
        if not isinstance(draft.get("properties"), list):
            raise CWEditorError("new CW Entity properties must be an array")
        draft.setdefault("status", "unlocked")

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(accepted)
            package, manifest_index, manifest = _manifest_context(candidate)
            if entity_ref in package["entity_index"] or entity_ref in package["property_index"]:
                raise CWEditorError(f"canonical identity already exists: {entity_ref}")
            for prop in draft["properties"]:
                prop_ref = prop.get("id") if isinstance(prop, dict) else None
                if not isinstance(prop_ref, str) or not prop_ref:
                    raise CWEditorError("new CW Entity Property requires a non-empty id")
                if prop_ref in package["entity_index"] or prop_ref in package["property_index"]:
                    raise CWEditorError(f"canonical identity already exists: {prop_ref}")

            relative_ref = _safe_model_artifact_ref(artifact_ref) if artifact_ref is not None else _default_model_artifact_ref(draft, package)
            shard_path = str(PurePosixPath(package["model_root"], relative_ref))
            if any(item["path"] == shard_path for item in candidate):
                raise CWEditorError(f"CW Entity artifact already exists: {shard_path}")
            if any(isinstance(item, dict) and item.get("artifact_ref") == relative_ref for item in manifest["shards"]):
                raise CWEditorError(f"CW Entity artifact_ref already exists in manifest: {relative_ref}")

            finalized = _serialize_entity_version(draft)
            manifest["shards"].append({"entity_ref": entity_ref, "artifact_ref": relative_ref})
            manifest["shards"].sort(key=lambda item: str(item.get("entity_ref", "")).lower())
            candidate[manifest_index]["content"] = _serialize(manifest)
            candidate.append({"path": shard_path, "content": _serialize(finalized)})

            projection = _project(candidate, source_id)
            self._files_by_source[source_id] = candidate

        return {"entity": copy.deepcopy(finalized), "projection": projection}

    def delete_entity(self, *, source_id: str, entity_ref: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity delete requires entity_ref")
        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(accepted)
            package, manifest_index, manifest = _manifest_context(candidate)
            entity = package["entity_index"].get(entity_ref)
            if not isinstance(entity, dict):
                raise CWEditorError(f"CW Entity does not resolve: {entity_ref}")
            matches = [item for item in manifest["shards"] if isinstance(item, dict) and item.get("entity_ref") == entity_ref]
            if len(matches) != 1:
                raise CWEditorError(f"CW package manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
            artifact_ref = matches[0].get("artifact_ref")
            if not isinstance(artifact_ref, str) or not artifact_ref:
                raise CWEditorError(f"CW package shard artifact_ref missing for {entity_ref}")
            shard_path = str(PurePosixPath(package["model_root"], artifact_ref))
            remove_paths = {shard_path, *_asset_payload_paths(entity, package["package_root"])}

            manifest["shards"] = [item for item in manifest["shards"] if not (isinstance(item, dict) and item.get("entity_ref") == entity_ref)]
            candidate[manifest_index]["content"] = _serialize(manifest)
            candidate = [item for item in candidate if item["path"] not in remove_paths]

            projection = _project(candidate, source_id)
            self._files_by_source[source_id] = candidate

        return {"deleted_entity_ref": entity_ref, "projection": projection}

    def create_property(self, *, source_id: str, owner_entity_ref: str, property: Any) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(owner_entity_ref, str) or not owner_entity_ref:
            raise CWEditorError("CW Property create requires owner_entity_ref")
        if not isinstance(property, dict):
            raise CWEditorError("CW Property create requires a property object")
        draft = copy.deepcopy(property)
        property_ref = draft.get("id")
        if not isinstance(property_ref, str) or not property_ref:
            raise CWEditorError("new CW Property requires a non-empty id")
        draft.setdefault("status", "unlocked")

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(accepted)
            package = read_cw_input(candidate)["package"]
            if property_ref in package["entity_index"] or property_ref in package["property_index"]:
                raise CWEditorError(f"canonical identity already exists: {property_ref}")
            index, _document, entity = _entity_artifact(candidate, owner_entity_ref)
            entity["properties"].append(draft)
            finalized = _serialize_entity_version(entity)
            candidate[index]["content"] = _serialize(finalized)

            projection = _project(candidate, source_id)
            self._files_by_source[source_id] = candidate

        created = next(item for item in finalized["properties"] if isinstance(item, dict) and item.get("id") == property_ref)
        return {"entity": copy.deepcopy(finalized), "property": copy.deepcopy(created), "projection": projection}

    def delete_property(self, *, source_id: str, property_ref: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(property_ref, str) or not property_ref:
            raise CWEditorError("CW Property delete requires property_ref")
        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(accepted)
            package = read_cw_input(candidate)["package"]
            owner_ref = package["property_owner"].get(property_ref)
            prop = package["property_index"].get(property_ref)
            if not isinstance(owner_ref, str) or not isinstance(prop, dict):
                raise CWEditorError(f"CW Property does not resolve: {property_ref}")
            index, _document, entity = _entity_artifact(candidate, owner_ref)
            entity["properties"] = [item for item in entity["properties"] if not (isinstance(item, dict) and item.get("id") == property_ref)]
            remove_paths = _asset_payload_paths({"properties": [prop]}, package["package_root"])
            finalized = _serialize_entity_version(entity)
            candidate[index]["content"] = _serialize(finalized)
            candidate = [item for item in candidate if item["path"] not in remove_paths]

            projection = _project(candidate, source_id)
            self._files_by_source[source_id] = candidate

        return {"deleted_property_ref": property_ref, "entity": copy.deepcopy(finalized), "projection": projection}
