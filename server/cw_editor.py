from __future__ import annotations

import copy
import hashlib
import json
import threading
from pathlib import PurePosixPath
from typing import Any

from server.cw_projection import build_cw_projection


class CWEditorError(ValueError):
    pass


def _source_key(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWEditorError("CW source_id must be a non-empty string")
    return value.strip()


def _copy_uploaded_files(files: Any) -> list[dict[str, str]]:
    if not isinstance(files, list) or not files:
        raise CWEditorError("CW editor requires a non-empty .cw files array")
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
        copied.append({"path": path, "content": content})
    return copied


def _parse_document(content: str, path: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWEditorError(f"invalid CW JSON serialization in {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWEditorError(f"CW artifact root must be an object: {path}")
    return value


def _manifest_index(files: list[dict[str, str]]) -> int:
    matches = [
        index for index, item in enumerate(files)
        if PurePosixPath(item["path"].replace("\\", "/")).name == "model.cw"
    ]
    if len(matches) != 1:
        raise CWEditorError(f"CW editor requires exactly one model.cw; found {len(matches)}")
    return matches[0]


def _artifact_index(files: list[dict[str, str]], path: str) -> int:
    normalized = path.replace("\\", "/")
    matches = [
        index for index, item in enumerate(files)
        if item["path"].replace("\\", "/") == normalized
    ]
    if len(matches) != 1:
        raise CWEditorError(f"CW artifact resolution must be unique: {path}")
    return matches[0]


def _entity_in_document(document: dict[str, Any], entity_ref: str, path: str) -> dict[str, Any]:
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWEditorError(f"CW entities must be an array: {path}")
    matches = [entity for entity in entities if isinstance(entity, dict) and entity.get("id") == entity_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW Entity {entity_ref} must resolve exactly once in {path}; found {len(matches)}")
    return matches[0]


def _manifest(files: list[dict[str, str]]) -> tuple[int, str, dict[str, Any]]:
    index = _manifest_index(files)
    path = files[index]["path"].replace("\\", "/")
    return index, path, _parse_document(files[index]["content"], path)


def _shard_upload_path(manifest_path: str, artifact_ref: str) -> str:
    root = PurePosixPath(manifest_path).parent
    return str(root / PurePosixPath(artifact_ref)) if str(root) != "." else artifact_ref


def _all_entities(files: list[dict[str, str]]) -> list[dict[str, Any]]:
    _, manifest_path, manifest = _manifest(files)
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        entities = manifest.get("entities")
        if not isinstance(entities, list):
            raise CWEditorError(f"CW entities must be an array: {manifest_path}")
        result = [copy.deepcopy(entity) for entity in entities if isinstance(entity, dict)]
    else:
        result: list[dict[str, Any]] = []
        for record in shards:
            if not isinstance(record, dict):
                raise CWEditorError("CW shard manifest entries must be objects")
            entity_ref = record.get("entity_ref")
            artifact_ref = record.get("artifact_ref")
            if not isinstance(entity_ref, str) or not entity_ref:
                raise CWEditorError("CW shard entity_ref missing")
            if not isinstance(artifact_ref, str) or not artifact_ref:
                raise CWEditorError(f"CW shard artifact_ref missing for {entity_ref}")
            upload_path = _shard_upload_path(manifest_path, artifact_ref)
            index = _artifact_index(files, upload_path)
            document = _parse_document(files[index]["content"], files[index]["path"])
            result.append(copy.deepcopy(_entity_in_document(document, entity_ref, files[index]["path"])))
    ids = [entity.get("id") for entity in result]
    if any(not isinstance(entity_ref, str) or not entity_ref for entity_ref in ids):
        raise CWEditorError("every CW Entity requires a non-empty canonical id")
    if len(ids) != len(set(ids)):
        raise CWEditorError("CW Entity identities must be unique")
    return result


def _entity_artifact(files: list[dict[str, str]], entity_ref: str) -> tuple[int, dict[str, Any], dict[str, Any]]:
    manifest_index, manifest_path, manifest = _manifest(files)
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        entity = _entity_in_document(manifest, entity_ref, manifest_path)
        return manifest_index, manifest, entity

    matches = [
        record for record in shards
        if isinstance(record, dict) and record.get("entity_ref") == entity_ref
    ]
    if len(matches) != 1:
        raise CWEditorError(f"CW shard manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
    artifact_ref = matches[0].get("artifact_ref")
    if not isinstance(artifact_ref, str) or not artifact_ref:
        raise CWEditorError(f"CW shard artifact_ref missing for {entity_ref}")
    upload_path = _shard_upload_path(manifest_path, artifact_ref)
    index = _artifact_index(files, upload_path)
    document = _parse_document(files[index]["content"], files[index]["path"])
    entity = _entity_in_document(document, entity_ref, files[index]["path"])
    return index, document, entity


def _property_owner_ref(files: list[dict[str, str]], property_ref: str) -> str:
    matches: list[str] = []
    for entity in _all_entities(files):
        for prop in entity.get("properties", []) if isinstance(entity.get("properties"), list) else []:
            if isinstance(prop, dict) and prop.get("id") == property_ref:
                matches.append(entity["id"])
    if len(matches) != 1:
        raise CWEditorError(f"CW Property {property_ref} must resolve exactly once; found {len(matches)}")
    return matches[0]


def _target_artifact(files: list[dict[str, str]], target_ref: str) -> tuple[int, dict[str, Any], dict[str, Any]]:
    entity_refs = {entity["id"] for entity in _all_entities(files)}
    entity_match = target_ref in entity_refs
    property_owner: str | None = None
    try:
        property_owner = _property_owner_ref(files, target_ref)
    except CWEditorError as exc:
        if "found 0" not in str(exc):
            raise
    if entity_match and property_owner is not None:
        raise CWEditorError(f"canonical identity collision: {target_ref}")
    if entity_match:
        return _entity_artifact(files, target_ref)
    if property_owner is None:
        raise CWEditorError(f"canonical target does not resolve: {target_ref}")
    index, document, entity = _entity_artifact(files, property_owner)
    properties = entity.get("properties")
    if not isinstance(properties, list):
        raise CWEditorError(f"CW Entity {property_owner}.properties must be an array")
    matches = [prop for prop in properties if isinstance(prop, dict) and prop.get("id") == target_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW Property {target_ref} must resolve exactly once; found {len(matches)}")
    return index, document, matches[0]


def _mutation_path(value: Any) -> tuple[str, ...]:
    if not isinstance(value, list) or not value or len(value) > 16:
        raise CWEditorError("CW mutation path must be a non-empty array of at most 16 field names")
    path: list[str] = []
    for field in value:
        if not isinstance(field, str) or not field or field in {"__proto__", "prototype", "constructor"}:
            raise CWEditorError("CW mutation path contains an invalid field name")
        path.append(field)
    if path[0] == "id":
        raise CWEditorError("canonical identity is immutable through generic mutation")
    return tuple(path)


def _apply_mapping_mutation(target: dict[str, Any], mutation: dict[str, Any]) -> None:
    operation = mutation.get("op")
    if operation not in {"set", "remove"}:
        raise CWEditorError(f"unsupported CW mutation operation: {operation!r}")
    path = _mutation_path(mutation.get("path"))
    container: dict[str, Any] = target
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
        return
    container[field] = copy.deepcopy(mutation.get("value"))


def _projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"editor:{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:cw:editor:{kind}:{digest}"


def _apply_entity_hierarchy(projection: dict[str, Any], files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    entities = sorted(_all_entities(files), key=lambda entity: str(entity["id"]).lower())
    by_ref = {
        node.get("canonical_ref"): node
        for node in projection.get("nodes", [])
        if isinstance(node, dict) and isinstance(node.get("canonical_ref"), str)
    }
    for order, entity in enumerate(entities):
        entity_ref = entity["id"]
        node = by_ref.get(entity_ref)
        if node is None:
            name = entity.get("name")
            node = {
                "projection_id": _projection_id(source_id, "entity", entity_ref),
                "source_id": source_id,
                "source_path": None,
                "source_kind": "cw_entity",
                "canonical_ref": entity_ref,
                "canonical_binding_ref": entity_ref,
                "canonical_binding_state": "CANONICAL",
                "entity_id": entity_ref,
                "identity_ref": entity_ref,
                "label": name.strip() if isinstance(name, str) and name.strip() else entity_ref,
                "structural_kind": "entity",
                "semantic_status": "canonical",
                "semantic_node": True,
                "entity_type_ref": entity.get("entity_type_ref"),
                "content_classification": ["cw"],
                "properties": {},
                "function_surfaces": [],
                "function_candidates": [],
                "event_surfaces": [],
                "cw_property_refs": [
                    prop.get("id") for prop in entity.get("properties", [])
                    if isinstance(prop, dict) and isinstance(prop.get("id"), str)
                ],
                "layout_slot": {"group": 0, "depth": 1, "order": order},
            }
            projection["nodes"].append(node)
            by_ref[entity_ref] = node
        else:
            node["entity_type_ref"] = entity.get("entity_type_ref")

    root_ref = f"CW_ENTITIES::{source_id}"
    root_projection_id = _projection_id(source_id, "entities-root", root_ref)
    projection["nodes"].append({
        "projection_id": root_projection_id,
        "source_id": source_id,
        "source_path": None,
        "source_kind": "cw_entity_root",
        "canonical_ref": None,
        "structural_ref": root_ref,
        "label": "Entities",
        "structural_kind": "abstraction",
        "abstraction_kind": "canonical_entities",
        "is_abstraction": True,
        "semantic_status": "structural",
        "semantic_node": False,
        "layout_slot": {"group": 0, "depth": 0, "order": 0},
    })
    memberships = [{
        "membership_id": f"cw_entities::{root_ref}",
        "member_ref": root_ref,
        "member_kind": "abstraction",
        "parent_ref": None,
        "order": 0,
    }]
    for order, entity in enumerate(entities, start=1):
        entity_ref = entity["id"]
        memberships.append({
            "membership_id": f"cw_entities::{entity_ref}",
            "member_ref": entity_ref,
            "member_kind": "entity",
            "parent_ref": root_ref,
            "order": order,
        })
        node = by_ref[entity_ref]
        projection["links"].append({
            "projection_id": _projection_id(source_id, "entity-membership", f"{root_ref}->{entity_ref}"),
            "source_id": source_id,
            "source_projection_id": root_projection_id,
            "target_projection_id": node["projection_id"],
            "link_kind": "hierarchy",
            "hierarchy_id": "cw_entities",
            "relation_type": "canonical_entity_member",
            "semantic_status": "structural",
        })

    hierarchies = projection.setdefault("hierarchies", [])
    has_file_members = any(
        isinstance(item, dict) and str(item.get("member_ref", "")).startswith("#FILE:")
        for hierarchy in hierarchies if isinstance(hierarchy, dict) and hierarchy.get("hierarchy_id") == "cw_structure"
        for item in hierarchy.get("memberships", []) if isinstance(hierarchy.get("memberships"), list)
    )
    if not has_file_members:
        for hierarchy in hierarchies:
            if isinstance(hierarchy, dict):
                hierarchy["default"] = False
    hierarchies.append({
        "hierarchy_id": "cw_entities",
        "label": "Canonical Entities",
        "kind": "canonical_entities",
        "default": not has_file_members,
        "authority": "derived_from_canonical_entity_identity",
        "memberships": memberships,
    })
    if not has_file_members:
        projection["active_hierarchy_id"] = "cw_entities"

    entity_refs = [entity["id"] for entity in entities]
    projection.setdefault("structure_tree", {})["entity_refs"] = entity_refs
    projection.setdefault("cw", {})["entity_refs"] = entity_refs
    projection.setdefault("projection_policy", {})["canonical_entity_identity_is_structure_identity"] = True
    summary = projection.setdefault("summary", {})
    summary["semantic_nodes"] = len(entities)
    summary["projected_nodes"] = len(entities)
    return projection


def _project_candidate(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    projection = build_cw_projection(files, source_id=source_id)
    return _apply_entity_hierarchy(projection, files, source_id)


class CWEditorStore:
    """Transactional in-memory editing host for CW models mounted in Structure.

    Projection state is derived and read-only. Every edit is applied to a deep
    copied source-artifact candidate, the candidate is sent through the same CW
    ingress/projection validation used for initial loading, and only a validated
    candidate replaces the mounted source.
    """

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._files_by_source: dict[str, list[dict[str, str]]] = {}

    def project(self, files: Any, *, source_id: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        candidate = _copy_uploaded_files(files)
        projection = _project_candidate(candidate, source_id)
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
        matches = [entity for entity in _all_entities(files) if entity.get("id") == entity_ref]
        if len(matches) != 1:
            raise CWEditorError(f"CW Entity {entity_ref} must resolve exactly once; found {len(matches)}")
        return copy.deepcopy(matches[0])

    def mutate(self, *, source_id: str, mutations: Any) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(mutations, list) or not mutations or len(mutations) > 128:
            raise CWEditorError("CW mutate requires 1..128 mutation records")
        for mutation in mutations:
            if not isinstance(mutation, dict):
                raise CWEditorError("CW mutation records must be objects")
            target_ref = mutation.get("target_ref")
            if not isinstance(target_ref, str) or not target_ref:
                raise CWEditorError("CW mutation target_ref is required")

        with self._lock:
            current = self._files_by_source.get(source_id)
            if not current:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(current)
            for mutation in mutations:
                target_ref = mutation["target_ref"]
                artifact_index, document, target = _target_artifact(candidate, target_ref)
                _apply_mapping_mutation(target, mutation)
                candidate[artifact_index]["content"] = json.dumps(document, ensure_ascii=False, indent=2)
            projection = _project_candidate(candidate, source_id)
            self._files_by_source[source_id] = candidate
        return {"projection": projection}

    def rename_entity(self, *, source_id: str, entity_ref: str, name: str) -> dict[str, Any]:
        if not isinstance(name, str) or not name.strip():
            raise CWEditorError("CW Entity name must be non-empty")
        source_id = _source_key(source_id)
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
