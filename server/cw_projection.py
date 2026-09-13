from __future__ import annotations

import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any

from CIC.identity import canonical_file_key_from_ref
from server.cw_package_reader import read_cw_input
from server.repository_projection import RepositoryProjectionError


LEGACY_IDENTITY_FAMILIES: dict[str, tuple[str, str, str]] = {
    "code": ("#FILE", "FILE", "file"),
    "abs": ("#ABS", "ABS", "abs"),
    "doc": ("#DOC", "DOC", "doc"),
    "contract": ("#CTRCT", "CTRCT", "contract"),
}


def _safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("CW projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or any(
        character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._:-"
        for character in source_id
    ):
        raise RepositoryProjectionError("CW source_id contains unsupported characters")
    return source_id


def _projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:cw:{kind}:{digest}"


def _entity_label(entity: dict[str, Any]) -> str:
    name = entity.get("name")
    if isinstance(name, str) and name.strip():
        return name.strip()
    return str(entity.get("id") or "Entity")


def _readable_types(package: dict[str, Any] | None, entity: dict[str, Any]) -> set[str] | None:
    if package is None:
        return None
    type_ref = package["entity_nodetypes"].get(entity.get("id"))
    node_type = package["nodetypes"].get(type_ref)
    if not isinstance(node_type, dict):
        return set()
    return set(node_type.get("effective_reads", []))


def _function_surfaces(
    entity: dict[str, Any],
    readable_types: set[str] | None = None,
) -> list[dict[str, Any]]:
    if readable_types is not None and "function" not in readable_types:
        return []
    surfaces: list[dict[str, Any]] = []
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "function":
            continue
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        details = value.get("properties") if isinstance(value.get("properties"), dict) else {}
        name = details.get("name") or value.get("function_type_ref") or prop.get("id")
        qualified_name = details.get("qualified_name") or name
        if not isinstance(qualified_name, str) or not qualified_name:
            continue
        span = details.get("span") if isinstance(details.get("span"), dict) else {}
        function_ref = prop.get("id")
        surfaces.append({
            "label": f"{qualified_name}()",
            "name": name or qualified_name.rsplit(".", 1)[-1],
            "qualified_name": qualified_name,
            "line": span.get("line") if isinstance(span.get("line"), int) else 1,
            "syntax": "cw_function_property",
            "evidence_kind": "canonical_cw_function_property",
            "semantic_status": "canonical",
            "canonical": True,
            "function_property_ref": function_ref,
            "function_ref": function_ref,
            "owner_entity_ref": entity.get("id"),
            "input_refs": copy.deepcopy(value.get("input_refs", [])),
            "output_refs": copy.deepcopy(value.get("output_refs", [])),
            "parameters": copy.deepcopy(details.get("parameters", [])),
            "returns_annotation": details.get("returns_annotation"),
            "async": bool(details.get("async")),
            "decorators": copy.deepcopy(details.get("decorators", [])),
            "span": copy.deepcopy(span),
            "decomposition_state": details.get("decomposition_state"),
            "logic_primitives": copy.deepcopy(value.get("logic", details.get("logic", {}))),
        })
    return sorted(surfaces, key=lambda item: str(item["function_property_ref"]).lower())


def _event_surfaces(
    entity: dict[str, Any],
    readable_types: set[str] | None = None,
) -> list[dict[str, Any]]:
    if readable_types is not None and "event" not in readable_types:
        return []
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


def _family_for_entity(
    entity: dict[str, Any],
    package: dict[str, Any] | None = None,
) -> tuple[str, str, str] | None:
    if package is not None:
        entity_ref = entity.get("id")
        family_ref = package["entity_family_refs"].get(entity_ref)
        if not isinstance(family_ref, str):
            return None
        family_id = family_ref.removeprefix("#")
        structural_kind = "file" if family_ref == "#FILE" else family_id.lower()
        return family_ref, family_id, structural_kind
    entity_type_ref = entity.get("entity_type_ref")
    return LEGACY_IDENTITY_FAMILIES.get(entity_type_ref) if isinstance(entity_type_ref, str) else None


def _family_definitions(package: dict[str, Any] | None = None) -> list[tuple[str, str, str]]:
    if package is None:
        return list(LEGACY_IDENTITY_FAMILIES.values())
    return [
        (
            item["family_ref"],
            item["family_id"],
            "file" if item["family_ref"] == "#FILE" else item["family_id"].lower(),
        )
        for item in package["families"]
    ]


def _family_path(entity: dict[str, Any], family_ref: str) -> str | None:
    ref = entity.get("id")
    if not isinstance(ref, str):
        return None
    if family_ref == "#FILE":
        try:
            return canonical_file_key_from_ref(ref)
        except Exception:
            return None
    prefix = f"{family_ref}:"
    if not ref.startswith(prefix):
        return None
    raw = ref[len(prefix):]
    parts = raw.split(":") if raw else []
    if not parts or any(not part or part in {".", ".."} or "/" in part or "\\" in part for part in parts):
        return None
    return "/".join(parts)


def _canonical_entity_node(
    source_id: str,
    entity: dict[str, Any],
    order: int,
    package: dict[str, Any] | None = None,
) -> dict[str, Any]:
    ref = entity["id"]
    family = _family_for_entity(entity, package)
    family_ref = family[0] if family else None
    family_path = _family_path(entity, family_ref) if family_ref else None
    label = _entity_label(entity)
    if family_path:
        label = PurePosixPath(family_path).name
    readable_types = _readable_types(package, entity)
    surfaces = _function_surfaces(entity, readable_types)
    events = _event_surfaces(entity, readable_types)
    node_type_ref = package["entity_nodetypes"].get(ref) if package is not None else entity.get("entity_type_ref")
    return {
        "projection_id": _projection_id(source_id, "entity", ref),
        "source_id": source_id,
        "source_path": family_path,
        "source_kind": "cw_entity",
        "canonical_ref": ref,
        "canonical_binding_ref": ref,
        "canonical_binding_state": "CANONICAL",
        "entity_id": ref,
        "identity_ref": ref,
        "label": label,
        "structural_kind": family[2] if family else "entity",
        "semantic_status": "canonical",
        "semantic_node": True,
        "entity_type_ref": entity.get("entity_type_ref"),
        "nodetype_ref": node_type_ref,
        "effective_reads": sorted(readable_types) if readable_types is not None else None,
        "identity_family_ref": family_ref,
        "content_classification": ["cw"],
        "properties": {},
        "function_surfaces": surfaces,
        "function_candidates": [copy.deepcopy(surface) for surface in surfaces],
        "event_surfaces": events,
        "cw_property_refs": [prop.get("id") for prop in entity.get("properties", []) if isinstance(prop, dict)],
        "layout_slot": {"group": 0, "depth": 0, "order": order},
    }


def _structural_node(
    source_id: str,
    *,
    kind: str,
    structural_ref: str,
    label: str,
    depth: int,
    order: int,
    family_ref: str | None = None,
    path: str | None = None,
) -> dict[str, Any]:
    return {
        "projection_id": _projection_id(source_id, kind, structural_ref),
        "source_id": source_id,
        "source_kind": kind,
        "canonical_ref": None,
        "canonical_binding_ref": None,
        "canonical_binding_state": "DERIVED_NAVIGATION",
        "entity_id": None,
        "identity_ref": structural_ref,
        "structural_ref": structural_ref,
        "label": label,
        "structural_kind": kind,
        "semantic_status": "structural",
        "semantic_node": False,
        "entity_type_ref": None,
        "nodetype_ref": None,
        "effective_reads": None,
        "identity_family_ref": family_ref,
        "structure_tree_path": path,
        "content_classification": ["structure_tree"],
        "properties": {},
        "function_surfaces": [],
        "function_candidates": [],
        "event_surfaces": [],
        "cw_property_refs": [],
        "layout_slot": {"group": 0, "depth": depth, "order": order},
    }


def _tree_ref_for_directory(family_ref: str, path: str) -> str:
    return f"ST_DIR::{family_ref}::{path}"


def _append_membership(
    model: dict[str, Any],
    memberships: list[dict[str, Any]],
    *,
    parent_ref: str | None,
    child_ref: str,
    parent_projection_id: str | None,
    child_projection_id: str,
    depth: int,
    order: int,
) -> None:
    membership = {
        "member_ref": child_ref,
        "parent_ref": parent_ref,
        "depth": depth,
        "order": order,
    }
    memberships.append(membership)
    if parent_projection_id is not None:
        model["links"].append({
            "projection_id": _projection_id(model["source_id"], "structure-tree-link", f"{parent_ref}->{child_ref}"),
            "source_projection_id": parent_projection_id,
            "target_projection_id": child_projection_id,
            "link_kind": "structure_tree",
            "semantic_status": "structural",
            "structure_tree": True,
            "ruleset_ref": None,
            "parent_ref": parent_ref,
            "child_ref": child_ref,
        })


def _apply_structure_tree(
    model: dict[str, Any],
    cw: dict[str, Any],
    entities: list[dict[str, Any]],
    package: dict[str, Any] | None = None,
) -> None:
    source_id = model["source_id"]
    root_ref = f"ST_ROOT::{source_id}"
    root_id = _projection_id(source_id, "structure-tree-root", root_ref)
    root = _structural_node(
        source_id,
        kind="structure_tree_root",
        structural_ref=root_ref,
        label=model.get("source_label") or source_id,
        depth=0,
        order=0,
    )
    root["is_projection_root"] = True

    semantic_nodes = [node for node in model["nodes"] if node.get("semantic_node")]
    node_by_ref = {node["canonical_ref"]: node for node in semantic_nodes if isinstance(node.get("canonical_ref"), str)}
    entity_by_ref = {entity["id"]: entity for entity in entities}
    model["nodes"] = [root, *semantic_nodes]
    memberships: list[dict[str, Any]] = []
    _append_membership(
        model, memberships, parent_ref=None, child_ref=root_ref,
        parent_projection_id=None, child_projection_id=root_id, depth=0, order=0,
    )

    family_roots: dict[str, str] = {}
    family_definitions = _family_definitions(package)
    for family_index, (family_ref, family_label, _kind) in enumerate(family_definitions):
        structural_ref = f"ST_FAMILY::{family_ref}"
        family_node = _structural_node(
            source_id,
            kind="structure_tree_family",
            structural_ref=structural_ref,
            label=family_label,
            depth=1,
            order=family_index,
            family_ref=family_ref,
        )
        family_roots[family_ref] = family_node["projection_id"]
        model["nodes"].append(family_node)
        _append_membership(
            model, memberships,
            parent_ref=root_ref, child_ref=structural_ref,
            parent_projection_id=root_id, child_projection_id=family_node["projection_id"],
            depth=1, order=family_index,
        )

    directory_nodes: dict[tuple[str, str], dict[str, Any]] = {}
    for order, entity in enumerate(entities):
        ref = entity["id"]
        node = node_by_ref[ref]
        family = _family_for_entity(entity, package)
        if family is None or family[0] not in family_roots:
            _append_membership(
                model, memberships, parent_ref=root_ref, child_ref=ref,
                parent_projection_id=root_id, child_projection_id=node["projection_id"],
                depth=1, order=order,
            )
            node["tree_depth"] = 1
            node["tree_parent_ref"] = root_ref
            continue

        family_ref, _family_label, _kind = family
        family_root_projection_id = family_roots[family_ref]
        family_path = _family_path(entity, family_ref)
        if not family_path:
            family_root_ref = f"ST_FAMILY::{family_ref}"
            _append_membership(
                model, memberships, parent_ref=family_root_ref, child_ref=ref,
                parent_projection_id=family_root_projection_id, child_projection_id=node["projection_id"],
                depth=2, order=order,
            )
            node["tree_depth"] = 2
            node["tree_parent_ref"] = family_root_ref
            continue

        parts = list(PurePosixPath(family_path).parts)
        parent_ref = f"ST_FAMILY::{family_ref}"
        parent_projection_id = family_root_projection_id
        for depth_index in range(max(0, len(parts) - 1)):
            directory_path = "/".join(parts[: depth_index + 1])
            key = (family_ref, directory_path)
            if key not in directory_nodes:
                structural_ref = _tree_ref_for_directory(family_ref, directory_path)
                directory = _structural_node(
                    source_id,
                    kind="structure_tree_directory",
                    structural_ref=structural_ref,
                    label=parts[depth_index],
                    depth=depth_index + 2,
                    order=depth_index,
                    family_ref=family_ref,
                    path=directory_path,
                )
                directory_nodes[key] = directory
                model["nodes"].append(directory)
                _append_membership(
                    model, memberships, parent_ref=parent_ref, child_ref=structural_ref,
                    parent_projection_id=parent_projection_id, child_projection_id=directory["projection_id"],
                    depth=depth_index + 2, order=depth_index,
                )
            parent_ref = directory_nodes[key]["structural_ref"]
            parent_projection_id = directory_nodes[key]["projection_id"]

        depth = len(parts) + 1
        _append_membership(
            model, memberships, parent_ref=parent_ref, child_ref=ref,
            parent_projection_id=parent_projection_id, child_projection_id=node["projection_id"],
            depth=depth, order=len(parts),
        )
        node["tree_depth"] = depth
        node["tree_parent_ref"] = parent_ref

    hierarchy = {
        "hierarchy_id": "structure_tree",
        "label": "StructureTree",
        "kind": "structure_tree",
        "default": True,
        "authority": "derived_navigation_only",
        "memberships": memberships,
    }
    model["hierarchies"] = [hierarchy]
    model["available_hierarchies"] = [copy.deepcopy(hierarchy)]
    model["active_hierarchy_id"] = "structure_tree"
    model["structure_tree"] = {
        "root_ref": root_ref,
        "root_projection_id": root_id,
        "identity_family_roots": family_roots,
        "entity_refs": sorted(entity_by_ref),
        "file_refs": sorted(
            ref for ref, entity in entity_by_ref.items()
            if (_family_for_entity(entity, package) or (None, None, None))[0] == "#FILE"
        ),
    }


def build_cw_projection(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    source_id = _safe_source_id(source_id)
    resolved = read_cw_input(files)
    cw = resolved["document"]
    package = resolved["package"]
    entities = [
        entity for entity in cw.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    ]
    nodes = [
        _canonical_entity_node(source_id, entity, index, package)
        for index, entity in enumerate(entities)
    ]
    model: dict[str, Any] = {
        "kind": "cw_projection",
        "projection_ir_version": "1.0.0",
        "source_id": source_id,
        "source_label": cw.get("identity", {}).get("name") if isinstance(cw.get("identity"), dict) else source_id,
        "nodes": nodes,
        "links": [],
        "canonical_relation_records": _canonical_relation_records(cw),
        "summary": {
            "entities": len(nodes),
            "canonical_relations": 0,
            "functions": sum(len(node["function_surfaces"]) for node in nodes),
            "events": sum(len(node["event_surfaces"]) for node in nodes),
        },
        "projection_policy": {
            "canonical_truth_is_never_replaced": True,
            "structure_reads_only_cw": True,
            "source_code_ingress": False,
            "structure_tree_is_only_projection": True,
            "structure_tree_is_hierarchical_navigation": True,
            "canonical_links_are_not_hierarchies": True,
            "canonical_entity_identity_is_structure_identity": True,
            "nodetype_reads_are_projection_not_property_whitelist": package is not None,
        },
        "adapter": "cw-package" if package is not None else "cw-only",
        "implementation_dependency_evidence": [],
        "implementation_function_call_evidence": [],
    }
    if package is not None:
        model["format_context"] = {
            "package": True,
            "cw_package_version": package["cw_format"].get("version"),
            "ccf_version": package["ccf"].get("version"),
            "dr_version": package["dr"].get("version"),
            "primary_family_ref": package["primary_family_ref"],
            "family_refs": [item["family_ref"] for item in package["families"]],
            "nodetype_refs": sorted(package["nodetypes"]),
        }
    else:
        model["format_context"] = {"package": False}
    model["summary"]["canonical_relations"] = len(model["canonical_relation_records"])
    _apply_structure_tree(model, cw, entities, package)
    return model
