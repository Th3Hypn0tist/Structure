from __future__ import annotations

import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any, Iterable

from CIC import import_files, validate_cw
from CIC.event_logic import EventTriggerRule
from CIC.identity import canonical_file_ref, observed_file_ref
from CIC.modules.registry import is_recognized_source_path
from server.directory_hierarchy_projection import apply_directory_hierarchy_authority
from server.repository_projection import MAX_FILE_CHARS, RepositoryProjectionError

MAX_REPO_FILES = 5000


def _safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("CIC repo projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or any(character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._:-" for character in source_id):
        raise RepositoryProjectionError("CIC repo source_id contains unsupported characters")
    return source_id


def _safe_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("CIC repo file path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise RepositoryProjectionError(f"CIC repo file path must be relative and normalized: {value!r}")
    return str(path)


def _normalize_files(files: Any) -> list[dict[str, str]]:
    if not isinstance(files, list):
        raise RepositoryProjectionError("CIC repo projection requires files array")
    if len(files) > MAX_REPO_FILES:
        raise RepositoryProjectionError(f"CIC repo projection supports at most {MAX_REPO_FILES} files per load")
    normalized: list[dict[str, str]] = []
    seen: set[str] = set()
    for item in files:
        if not isinstance(item, dict):
            raise RepositoryProjectionError("CIC repo file entry must be an object")
        path = _safe_path(item.get("path"))
        if path in seen:
            raise RepositoryProjectionError(f"duplicate CIC repo file path: {path}")
        seen.add(path)
        content = item.get("content")
        if not isinstance(content, str):
            raise RepositoryProjectionError(f"CIC repo file {path} content must be text")
        if len(content) > MAX_FILE_CHARS:
            raise RepositoryProjectionError(f"CIC repo file exceeds {MAX_FILE_CHARS} characters: {path}")
        normalized.append({"path": path, "content": content})
    normalized.sort(key=lambda item: item["path"].lower())
    if not normalized:
        raise RepositoryProjectionError("selected Repo contains no text files")
    return normalized


def _projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:cic:{kind}:{digest}"


def _file_ref(path: str) -> str:
    return observed_file_ref(path)


def _classification(path: str, content: str) -> list[str]:
    suffix = PurePosixPath(path).suffix.lower()
    if is_recognized_source_path(path):
        return ["code"]
    if suffix == ".md":
        return ["documentation"]
    if suffix == ".cw":
        return ["specification", "cw"]
    if suffix == ".json":
        return ["structured_data"]
    return ["unclassified"]


def _cw_entity_by_ref(cw: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {entity["id"]: entity for entity in cw.get("entities", []) if isinstance(entity, dict) and isinstance(entity.get("id"), str)}


def _data_value(entity: dict[str, Any], data_type_ref: str) -> Any:
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "data":
            continue
        value = prop.get("value")
        if isinstance(value, dict) and value.get("data_type_ref") == data_type_ref:
            return value.get("value")
    return None


def _function_surfaces(entity: dict[str, Any], path: str, language_id: str) -> list[dict[str, Any]]:
    surfaces: list[dict[str, Any]] = []
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "function":
            continue
        value = prop.get("value")
        details = value.get("properties") if isinstance(value, dict) else None
        if not isinstance(details, dict):
            continue
        name = details.get("name")
        if not isinstance(name, str) or not name:
            continue
        owner = details.get("owner") if isinstance(details.get("owner"), str) and details.get("owner") else None
        qualified_name = f"{owner}.{name}" if owner else name
        span = details.get("span") if isinstance(details.get("span"), dict) else {}
        line = span.get("line") if isinstance(span.get("line"), int) else 1
        surfaces.append({
            "label": f"{qualified_name}()",
            "name": name,
            "qualified_name": qualified_name,
            "line": line,
            "syntax": "cic_cw_function_property",
            "target_lang": language_id,
            "provenance": path,
            "evidence_kind": "cic_cw_function_property",
            "semantic_status": "active_cw",
            "function_property_ref": prop.get("id"),
            "owner_entity_ref": entity.get("id"),
            "behavior_id": f"BEHAVIOR::{entity.get('id')}::{qualified_name}()",
            "parameters": copy.deepcopy(details.get("parameters", [])),
            "returns_annotation": details.get("returns_annotation"),
            "async": bool(details.get("async")),
            "decorators": copy.deepcopy(details.get("decorators", [])),
            "span": copy.deepcopy(span),
            "decomposition_state": details.get("decomposition_state"),
            "logic_primitives": copy.deepcopy(details.get("logic", {})),
        })
    return surfaces


def _event_surfaces(entity: dict[str, Any], path: str) -> list[dict[str, Any]]:
    properties = [prop for prop in entity.get("properties", []) if isinstance(prop, dict)]
    handlers_by_event: dict[str, list[str]] = {}
    for prop in properties:
        if prop.get("property_type_ref") != "link":
            continue
        value = prop.get("value")
        if not isinstance(value, dict) or value.get("link_type_ref") != "event_handler":
            continue
        parent_ref = value.get("parent_ref")
        child_ref = value.get("child_ref")
        if isinstance(parent_ref, str) and isinstance(child_ref, str):
            handlers_by_event.setdefault(parent_ref, []).append(child_ref)
    surfaces: list[dict[str, Any]] = []
    for prop in properties:
        if prop.get("property_type_ref") != "event":
            continue
        event_ref = prop.get("id")
        value = prop.get("value")
        if not isinstance(event_ref, str) or not isinstance(value, dict):
            continue
        details = value.get("properties") if isinstance(value.get("properties"), dict) else {}
        handler_refs = sorted(set(handlers_by_event.get(event_ref, [])))
        surfaces.append({
            "event_property_ref": event_ref,
            "event_type_ref": value.get("event_type_ref"),
            "owner_entity_ref": entity.get("id"),
            "handler_function_refs": handler_refs,
            "target_function_ref": handler_refs[0] if len(handler_refs) == 1 else None,
            "trigger_rule_ref": details.get("trigger_rule_ref"),
            "implementation_evidence_ref": details.get("implementation_evidence_ref"),
            "label": details.get("target_function_qualified_name") or value.get("event_type_ref") or event_ref,
            "provenance": path,
            "evidence_kind": "canonical_cw_event",
            "semantic_status": "active_cw",
            "canonical": True,
        })
    return sorted(surfaces, key=lambda item: item["event_property_ref"].lower())


def _canonical_relation_records(cw: dict[str, Any] | None) -> list[dict[str, Any]]:
    if not isinstance(cw, dict):
        return []
    validate_cw(cw)
    records: list[dict[str, Any]] = []
    for entity in cw.get("entities", []):
        if not isinstance(entity, dict):
            continue
        owner_ref = entity.get("id")
        source_path = _data_value(entity, "source_path")
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict) or prop.get("property_type_ref") != "link":
                continue
            value = prop.get("value")
            if not isinstance(value, dict):
                continue
            property_id = prop.get("id")
            link_type_ref = value.get("link_type_ref")
            parent_ref = value.get("parent_ref")
            child_ref = value.get("child_ref")
            if not all(isinstance(item, str) and item for item in (property_id, link_type_ref, parent_ref, child_ref)):
                continue
            records.append({
                "property_id": property_id,
                "property_type_ref": "link",
                "ruleset_ref": prop.get("ruleset_ref"),
                "status": prop.get("status"),
                "link_type_ref": link_type_ref,
                "parent_ref": parent_ref,
                "child_ref": child_ref,
                "property_owner_entity_ref": owner_ref,
                "source_path": source_path,
                "semantic_status": "canonical",
                "authority": "canonical",
                "value": copy.deepcopy(value),
                "properties": copy.deepcopy(value.get("properties")) if isinstance(value.get("properties"), dict) else {},
                "required_link_ref": copy.deepcopy(value.get("required_link_ref")) if "required_link_ref" in value else None,
                "endpoint_resolution_state": "RESOLVED",
                "unresolved_endpoint_refs": [],
                "origin": "CIC_CW",
            })
    return sorted(records, key=lambda item: str(item["property_id"]).lower())


def _derived_abstractions(source_id: str, files: list[dict[str, str]]) -> list[dict[str, Any]]:
    buckets: dict[str, list[str]] = {}
    for item in files:
        for classification in _classification(item["path"], item["content"]):
            buckets.setdefault(classification, []).append(_file_ref(item["path"]))
    return [{
        "abstraction_id": f"ABSTRACTION::{source_id}::{kind.upper()}",
        "abstraction_kind": kind,
        "label": kind.replace("_", " ").title(),
        "derived": True,
        "member_refs": sorted(set(refs)),
        "maps_to_structure_tree": True,
    } for kind, refs in sorted(buckets.items())]


def build_cic_repository_projection(files: Any, *, source_id: str, event_rules: Iterable[EventTriggerRule | dict[str, Any]] = ()) -> dict[str, Any]:
    source_id = _safe_source_id(source_id)
    normalized = _normalize_files(files)
    code_files = [item for item in normalized if is_recognized_source_path(item["path"])]
    bundle = import_files(normalized, event_rules=event_rules)
    cw = validate_cw(bundle.cw)
    ir = bundle.ir
    diagnostics = bundle.diagnostics

    cw_entities = _cw_entity_by_ref(cw)
    cic_relation_records = _canonical_relation_records(cw)
    nodes: list[dict[str, Any]] = []
    files_out: list[dict[str, Any]] = []

    for order, item in enumerate(normalized):
        path = item["path"]
        observed_ref = _file_ref(path)
        canonical_ref = canonical_file_ref(path)
        classes = _classification(path, item["content"])
        entity = cw_entities.get(canonical_ref)
        language_id = str(_data_value(entity, "language_id") or "unclassified") if entity else "unclassified"
        surfaces = _function_surfaces(entity, path, language_id) if entity else []
        event_surfaces = _event_surfaces(entity, path) if entity else []
        is_code = "code" in classes
        nodes.append({
            "projection_id": _projection_id(source_id, "file", path),
            "source_id": source_id,
            "source_path": path,
            "source_kind": "code_file" if is_code else "file",
            "canonical_ref": canonical_ref if entity else None,
            "entity_id": observed_ref,
            "identity_ref": observed_ref,
            "observed_entity_ref": observed_ref,
            "canonical_binding_ref": canonical_ref if entity else None,
            "canonical_binding_state": "MAPPED" if entity else "UNRESOLVED",
            "label": PurePosixPath(path).name,
            "structural_kind": "code_entity" if is_code else "file",
            "semantic_status": "active_cw" if entity else "source",
            "semantic_node": True,
            "content_classification": classes,
            "target_lang": language_id if is_code else None,
            "properties": {"target_lang": language_id, "canonical_file_ref": canonical_ref} if is_code else {"canonical_file_ref": canonical_ref},
            "function_surfaces": surfaces,
            "function_candidates": [copy.deepcopy(surface) for surface in surfaces],
            "event_surfaces": event_surfaces,
            "cw_property_refs": [prop.get("id") for prop in entity.get("properties", []) if isinstance(prop, dict)] if entity else [],
            "layout_slot": {"group": 0, "depth": len(PurePosixPath(path).parts), "order": order},
        })
        files_out.append({
            "path": path,
            "source_kind": "code_file" if is_code else "file",
            "entity_id": observed_ref,
            "identity_ref": observed_ref,
            "observed_entity_ref": observed_ref,
            "canonical_binding_ref": canonical_ref if entity else None,
            "canonical_binding_state": "MAPPED" if entity else "UNRESOLVED",
            "canonical": entity is not None,
            "contract_format": "CANONICAL_CONTRACT" if "cw" in classes else None,
            "content_classification": classes,
            "target_lang": language_id if is_code else None,
            "unresolved_count": 0,
            "function_candidates": len(surfaces),
            "event_surfaces": len(event_surfaces),
        })

    model: dict[str, Any] = {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "cic-cw",
        "structure_tree": {
            "kind": "structure_tree",
            "abstraction_kind": "repo",
            "derived": True,
            "rebuildable": True,
            "canonical_semantic_authority": False,
            "source_id": source_id,
            "file_refs": sorted(_file_ref(item["path"]) for item in normalized),
            "canonical_file_refs": sorted(cw_entities),
        },
        "files": files_out,
        "nodes": nodes,
        "links": [],
        "skipped": [],
        "derived_abstractions": _derived_abstractions(source_id, normalized),
        "semantic_projections": [],
        "implementation_dependency_evidence": copy.deepcopy(ir.get("reference_evidence", [])),
        "implementation_function_call_evidence": copy.deepcopy(ir.get("call_evidence", [])),
        "cic_canonical_relation_records": copy.deepcopy(cic_relation_records),
        "canonical_relation_records": copy.deepcopy(cic_relation_records),
        "cic_import": {
            "used": True,
            "files_imported": bundle.files_imported,
            "code_files": len(code_files),
            "diagnostics": diagnostics,
            "diagnostic_summary": copy.deepcopy(ir.get("diagnostic_summary", {})),
            "cw_identity_ref": cw.get("identity", {}).get("id"),
            "cw_specification_ref": cw.get("specification_ref"),
            "cw_file_refs": sorted(cw_entities),
            "canonical_link_properties": len(cic_relation_records),
            "ir_is_canonical_authority": False,
        },
        "projection_policy": {
            "code_semantic_source": "CIC_CW",
            "same_text_file_set_as_public_cic_import": True,
            "observed_file_identity_preserves_source_suffix": True,
            "canonical_file_identity_is_language_agnostic": True,
            "source_suffix_is_not_canonical_identity": True,
            "function_is_file_property": True,
            "function_is_structure_tree_node": False,
            "implementation_import_is_evidence": True,
            "implementation_import_is_not_canonical_dependency": True,
            "implementation_call_is_property_evidence": True,
            "implementation_call_is_not_canonical_link": True,
            "event_requires_explicit_trigger_evidence": True,
            "event_surface_source": "CANONICAL_CW_EVENT_PROPERTY",
            "canonical_link_source": "CANONICAL_CW_LINK_PROPERTY",
            "canonical_link_property_identity_is_preserved": True,
            "canonical_link_endpoint_orientation_is_preserved": True,
            "mixed_repo_content_supported": True,
            "structure_tree_is_canonical_semantic_authority": False,
            "cw_is_active_code_semantic_source": True,
            "cic_ir_is_evidence_not_parallel_authority": True,
        },
        "summary": {},
    }

    model = apply_directory_hierarchy_authority(model)
    summary = model.setdefault("summary", {})
    summary.update({
        "selected_files": len(files) if isinstance(files, list) else 0,
        "loaded_files": len(normalized),
        "skipped_files": 0,
        "semantic_nodes": len(files_out),
        "semantic_node_count": len(files_out),
        "projected_nodes": len(model.get("nodes", [])),
        "rendered_objects": len(model.get("nodes", [])),
        "derived_abstractions": len(model["derived_abstractions"]),
        "implementation_dependency_evidence": len(model["implementation_dependency_evidence"]),
        "implementation_function_call_evidence": len(model["implementation_function_call_evidence"]),
        "function_properties": sum(len(node.get("function_surfaces", [])) for node in nodes),
        "event_properties": sum(len(node.get("event_surfaces", [])) for node in nodes),
        "canonical_relation_records": len(cic_relation_records),
        "cic_diagnostics": diagnostics,
        "content_classification": {abstraction["abstraction_kind"]: len(abstraction["member_refs"]) for abstraction in model["derived_abstractions"]},
    })
    return model
