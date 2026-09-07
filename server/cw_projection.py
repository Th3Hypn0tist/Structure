from __future__ import annotations

import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any

from CIC import ingest_cw_files, validate_cw
from CIC.identity import canonical_file_key_from_ref
from server.relation_hierarchy_projection import apply_relation_hierarchy_projection
from server.repository_projection import RepositoryProjectionError


def _safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("CW projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or any(character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._:-" for character in source_id):
        raise RepositoryProjectionError("CW source_id contains unsupported characters")
    return source_id


def _projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:cw:{kind}:{digest}"


def _directory_ref(path: str) -> str:
    return f"DIR::{path}"


def _data_value(entity: dict[str, Any], data_type_ref: str) -> Any:
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "data":
            continue
        value = prop.get("value")
        if isinstance(value, dict) and value.get("data_type_ref") == data_type_ref:
            return value.get("value")
    return None


def _function_surfaces(entity: dict[str, Any]) -> list[dict[str, Any]]:
    surfaces: list[dict[str, Any]] = []
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "function":
            continue
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        details = value.get("properties") if isinstance(value.get("properties"), dict) else {}
        name = details.get("name")
        qualified_name = details.get("qualified_name") or name
        if not isinstance(qualified_name, str) or not qualified_name:
            continue
        span = details.get("span") if isinstance(details.get("span"), dict) else {}
        surfaces.append({
            "label": f"{qualified_name}()",
            "name": name or qualified_name.rsplit(".", 1)[-1],
            "qualified_name": qualified_name,
            "line": span.get("line") if isinstance(span.get("line"), int) else 1,
            "syntax": "cw_function_property",
            "evidence_kind": "canonical_cw_function_property",
            "semantic_status": "canonical",
            "canonical": True,
            "function_property_ref": prop.get("id"),
            "owner_entity_ref": entity.get("id"),
            "parameters": copy.deepcopy(details.get("parameters", [])),
            "returns_annotation": details.get("returns_annotation"),
            "async": bool(details.get("async")),
            "decorators": copy.deepcopy(details.get("decorators", [])),
            "span": copy.deepcopy(span),
            "decomposition_state": details.get("decomposition_state"),
            "logic_primitives": copy.deepcopy(details.get("logic", {})),
        })
    return sorted(surfaces, key=lambda item: str(item["function_property_ref"]).lower())


def _event_surfaces(entity: dict[str, Any]) -> list[dict[str, Any]]:
    properties = [prop for prop in entity.get("properties", []) if isinstance(prop, dict)]
    handlers_by_event: dict[str, list[str]] = {}
    for prop in properties:
        if prop.get("property_type_ref") != "link":
            continue
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        if value.get("link_type_ref") != "event_handler":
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
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        if not isinstance(event_ref, str):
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
            "label": details.get("target_function_qualified_name") or value.get("event_type_ref") or event_ref,
            "evidence_kind": "canonical_cw_event",
            "semantic_status": "canonical",
            "canonical": True,
        })
    return sorted(surfaces, key=lambda item: item["event_property_ref"].lower())


def _canonical_relation_records(cw: dict[str, Any]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for entity in cw.get("entities", []):
        if not isinstance(entity, dict):
            continue
        owner_ref = entity.get("id")
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict) or prop.get("property_type_ref") != "link":
                continue
            value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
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
                "semantic_status": "canonical",
                "authority": "canonical",
                "value": copy.deepcopy(value),
                "properties": copy.deepcopy(value.get("properties")) if isinstance(value.get("properties"), dict) else {},
                "required_link_ref": copy.deepcopy(value.get("required_link_ref")) if "required_link_ref" in value else None,
                "endpoint_resolution_state": "RESOLVED",
                "unresolved_endpoint_refs": [],
                "origin": "CW",
            })
    return sorted(records, key=lambda item: str(item["property_id"]).lower())


def _directory_paths(file_paths: list[str]) -> list[str]:
    directories: set[str] = set()
    for path in file_paths:
        parent = PurePosixPath(path).parent
        while str(parent) not in {"", "."}:
            directories.add(str(parent))
            parent = parent.parent
    return sorted(directories, key=lambda value: (len(PurePosixPath(value).parts), value.lower()))


def _apply_cw_file_hierarchy(model: dict[str, Any]) -> dict[str, Any]:
    source_id = str(model["source_id"])
    file_nodes = {
        node["canonical_ref"]: node
        for node in model.get("nodes", [])
        if isinstance(node, dict) and isinstance(node.get("canonical_ref"), str) and node["canonical_ref"].startswith("#FILE:")
    }
    file_paths = {
        ref: canonical_file_key_from_ref(ref)
        for ref in file_nodes
    }
    directories = _directory_paths(list(file_paths.values()))
    directory_nodes: dict[str, dict[str, Any]] = {}

    for order, directory in enumerate(directories):
        node = {
            "projection_id": _projection_id(source_id, "directory", directory),
            "source_id": source_id,
            "source_path": directory,
            "source_kind": "directory_abstraction",
            "canonical_ref": None,
            "structural_ref": _directory_ref(directory),
            "label": PurePosixPath(directory).name,
            "structural_kind": "abstraction",
            "abstraction_kind": "directory",
            "is_abstraction": True,
            "semantic_status": "structural",
            "semantic_node": False,
            "layout_slot": {"group": 0, "depth": len(PurePosixPath(directory).parts) - 1, "order": order},
        }
        directory_nodes[directory] = node
        model["nodes"].append(node)

    memberships: list[dict[str, Any]] = []
    order = 0
    for directory in directories:
        parent = str(PurePosixPath(directory).parent)
        memberships.append({
            "membership_id": f"cw_structure::{_directory_ref(directory)}",
            "member_ref": _directory_ref(directory),
            "member_kind": "abstraction",
            "parent_ref": None if parent in {"", "."} else _directory_ref(parent),
            "order": order,
        })
        order += 1

    for ref, path in sorted(file_paths.items(), key=lambda item: item[1].lower()):
        parent = str(PurePosixPath(path).parent)
        node = file_nodes[ref]
        node["structural_ref"] = ref
        node["directory_abstraction_ref"] = None if parent in {"", "."} else _directory_ref(parent)
        memberships.append({
            "membership_id": f"cw_structure::{ref}",
            "member_ref": ref,
            "member_kind": "entity",
            "parent_ref": None if parent in {"", "."} else _directory_ref(parent),
            "order": order,
        })
        order += 1

    projection_by_ref = {
        (node.get("structural_ref") or node.get("canonical_ref")): node.get("projection_id")
        for node in model["nodes"]
        if isinstance(node, dict) and node.get("projection_id")
    }
    for membership in memberships:
        parent_ref = membership.get("parent_ref")
        if not parent_ref:
            continue
        source_projection_id = projection_by_ref.get(parent_ref)
        target_projection_id = projection_by_ref.get(membership["member_ref"])
        if not source_projection_id or not target_projection_id:
            continue
        model["links"].append({
            "projection_id": _projection_id(source_id, "directory-membership", f"{parent_ref}->{membership['member_ref']}"),
            "source_id": source_id,
            "source_projection_id": source_projection_id,
            "target_projection_id": target_projection_id,
            "link_kind": "hierarchy",
            "hierarchy_id": "cw_structure",
            "relation_type": "abstraction_contains",
            "semantic_status": "structural",
        })

    model["hierarchies"] = [{
        "hierarchy_id": "cw_structure",
        "label": "CW Structure",
        "kind": "directory",
        "default": True,
        "authority": "derived_from_canonical_file_identity",
        "memberships": memberships,
    }]
    model["active_hierarchy_id"] = "cw_structure"
    model["directory_hierarchy_id"] = "cw_structure"
    return model


def build_cw_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build Structure's view from CW only.

    Structure never parses source code here. CIC or another producer must have
    already converted any implementation into CW before this boundary.
    """
    source_id = _safe_source_id(source_id)
    cw = validate_cw(ingest_cw_files(files))
    relation_records = _canonical_relation_records(cw)
    nodes: list[dict[str, Any]] = []
    files_out: list[dict[str, Any]] = []

    file_entities = [
        entity for entity in cw.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str) and entity["id"].startswith("#FILE:")
    ]
    for order, entity in enumerate(sorted(file_entities, key=lambda item: item["id"].lower())):
        ref = entity["id"]
        path = canonical_file_key_from_ref(ref)
        entity_name = entity.get("name")
        display_name = entity_name.strip() if isinstance(entity_name, str) and entity_name.strip() else PurePosixPath(path).name
        surfaces = _function_surfaces(entity)
        event_surfaces = _event_surfaces(entity)
        node = {
            "projection_id": _projection_id(source_id, "file", ref),
            "source_id": source_id,
            "source_path": path,
            "source_kind": "cw_file_entity",
            "canonical_ref": ref,
            "canonical_binding_ref": ref,
            "canonical_binding_state": "CANONICAL",
            "entity_id": ref,
            "identity_ref": ref,
            "label": display_name,
            "structural_kind": "file",
            "semantic_status": "canonical",
            "semantic_node": True,
            "content_classification": ["cw"],
            "properties": {"canonical_file_ref": ref},
            "function_surfaces": surfaces,
            "function_candidates": [copy.deepcopy(surface) for surface in surfaces],
            "event_surfaces": event_surfaces,
            "cw_property_refs": [prop.get("id") for prop in entity.get("properties", []) if isinstance(prop, dict)],
            "layout_slot": {"group": 0, "depth": len(PurePosixPath(path).parts), "order": order},
        }
        nodes.append(node)
        files_out.append({
            "path": path,
            "source_kind": "cw_file_entity",
            "entity_id": ref,
            "identity_ref": ref,
            "canonical_binding_ref": ref,
            "canonical_binding_state": "CANONICAL",
            "canonical": True,
            "contract_format": "CANONICAL_CONTRACT",
            "content_classification": ["cw"],
            "unresolved_count": 0,
            "function_candidates": len(surfaces),
            "event_surfaces": len(event_surfaces),
        })

    model: dict[str, Any] = {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "cw-only",
        "structure_tree": {
            "kind": "structure_tree",
            "abstraction_kind": "cw_model",
            "derived": True,
            "rebuildable": True,
            "canonical_semantic_authority": False,
            "source_id": source_id,
            "file_refs": sorted(entity["id"] for entity in file_entities),
            "canonical_file_refs": sorted(entity["id"] for entity in file_entities),
        },
        "files": files_out,
        "nodes": nodes,
        "links": [],
        "skipped": [],
        "derived_abstractions": [],
        "semantic_projections": [],
        "implementation_dependency_evidence": [],
        "implementation_function_call_evidence": [],
        "canonical_relation_records": relation_records,
        "cw": {
            "used": True,
            "identity_ref": cw.get("identity", {}).get("id"),
            "specification_ref": cw.get("specification_ref"),
            "file_refs": sorted(entity["id"] for entity in file_entities),
        },
        "projection_policy": {
            "structure_reads_only_cw": True,
            "source_code_ingress": False,
            "language_specific_semantics": False,
            "structure_tree_is_thin_cw_projection": True,
            "canonical_file_identity_is_structure_identity": True,
        },
        "summary": {
            "loaded_files": len(file_entities),
            "semantic_nodes": len(file_entities),
            "projected_nodes": len(file_entities),
            "function_properties": sum(len(node["function_surfaces"]) for node in nodes),
            "event_properties": sum(len(node["event_surfaces"]) for node in nodes),
            "canonical_relation_records": len(relation_records),
            "canonical_relation_records_resolved": len(relation_records),
            "canonical_relation_records_unresolved": 0,
            "content_classification": {"cw": len(file_entities)},
        },
    }
    model = _apply_cw_file_hierarchy(model)
    return apply_relation_hierarchy_projection(model)
