from __future__ import annotations

import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any

from CIC.identity import canonical_file_key_from_ref
from server.cw_package_reader import read_cw_input
from server.repository_projection import RepositoryProjectionError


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


def _readable_types(package: dict[str, Any], entity: dict[str, Any]) -> set[str]:
    type_ref = package["entity_nodetypes"].get(entity.get("id"))
    node_type = package["nodetypes"].get(type_ref)
    if not isinstance(node_type, dict):
        return set()
    return set(node_type.get("effective_reads", []))


def _property_endpoint(value: Any) -> tuple[str, str] | None:
    if not isinstance(value, dict):
        return None
    entity_ref = value.get("entity_ref")
    property_ref = value.get("property_ref")
    if not isinstance(entity_ref, str) or not entity_ref:
        return None
    if not isinstance(property_ref, str) or not property_ref:
        return None
    return entity_ref, property_ref


def _endpoint_record(value: Any) -> dict[str, Any] | None:
    if isinstance(value, str) and value:
        return {
            "kind": "entity",
            "entity_ref": value,
            "property_id": None,
        }
    address = _property_endpoint(value)
    if address is None:
        return None
    return {
        "kind": "property",
        "entity_ref": address[0],
        "property_id": address[1],
    }


def _function_surfaces(entity: dict[str, Any], readable_types: set[str]) -> list[dict[str, Any]]:
    if "function" not in readable_types:
        return []
    owner_ref = entity.get("id")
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
        property_id = prop.get("id")
        if not isinstance(property_id, str) or not property_id:
            continue
        surfaces.append({
            "label": f"{qualified_name}()",
            "name": name or qualified_name.rsplit(".", 1)[-1],
            "qualified_name": qualified_name,
            "line": span.get("line") if isinstance(span.get("line"), int) else 1,
            "syntax": "cw_function_property",
            "evidence_kind": "canonical_cw_function_property",
            "semantic_status": "canonical",
            "canonical": True,
            "function_property_id": property_id,
            "owner_entity_ref": owner_ref,
            "input_ids": copy.deepcopy(value.get("input_refs", [])),
            "output_ids": copy.deepcopy(value.get("output_refs", [])),
            "parameters": copy.deepcopy(details.get("parameters", [])),
            "returns_annotation": details.get("returns_annotation"),
            "async": bool(details.get("async")),
            "decorators": copy.deepcopy(details.get("decorators", [])),
            "span": copy.deepcopy(span),
            "decomposition_state": details.get("decomposition_state"),
            "logic_primitives": copy.deepcopy(value.get("logic", details.get("logic", {}))),
        })
    return sorted(surfaces, key=lambda item: item["function_property_id"].lower())


def _event_surfaces(entity: dict[str, Any], readable_types: set[str]) -> list[dict[str, Any]]:
    if "event" not in readable_types:
        return []
    owner_ref = entity.get("id")
    properties = [prop for prop in entity.get("properties", []) if isinstance(prop, dict)]
    handlers_by_event: dict[str, list[str]] = {}
    for prop in properties:
        if prop.get("property_type_ref") != "link":
            continue
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        if value.get("link_type_ref") != "event_handler":
            continue
        parent = _property_endpoint(value.get("parent_ref"))
        child = _property_endpoint(value.get("child_ref"))
        if parent is None or child is None:
            continue
        if parent[0] == owner_ref and child[0] == owner_ref:
            handlers_by_event.setdefault(parent[1], []).append(child[1])

    surfaces: list[dict[str, Any]] = []
    for prop in properties:
        if prop.get("property_type_ref") != "event":
            continue
        property_id = prop.get("id")
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        if not isinstance(property_id, str):
            continue
        details = value.get("properties") if isinstance(value.get("properties"), dict) else {}
        handler_ids = sorted(set(handlers_by_event.get(property_id, [])))
        surfaces.append({
            "event_property_id": property_id,
            "event_type_ref": value.get("event_type_ref"),
            "owner_entity_ref": owner_ref,
            "handler_function_ids": handler_ids,
            "target_function_id": handler_ids[0] if len(handler_ids) == 1 else None,
            "trigger_rule_ref": details.get("trigger_rule_ref"),
            "label": details.get("target_function_qualified_name") or value.get("event_type_ref") or property_id,
            "evidence_kind": "canonical_cw_event",
            "semantic_status": "canonical",
            "canonical": True,
        })
    return sorted(surfaces, key=lambda item: item["event_property_id"].lower())


def _canonical_relation_records(cw: dict[str, Any]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for entity in cw.get("entities", []):
        if not isinstance(entity, dict):
            continue
        owner_ref = entity.get("id")
        if not isinstance(owner_ref, str) or not owner_ref:
            continue
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict) or prop.get("property_type_ref") != "link":
                continue
            value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
            property_id = prop.get("id")
            link_type_ref = value.get("link_type_ref")
            parent_endpoint = _endpoint_record(value.get("parent_ref"))
            child_endpoint = _endpoint_record(value.get("child_ref"))
            if not isinstance(property_id, str) or not property_id:
                continue
            if not isinstance(link_type_ref, str) or not link_type_ref:
                continue
            if parent_endpoint is None or child_endpoint is None:
                continue
            records.append({
                "property_id": property_id,
                "property_type_ref": "link",
                "ruleset_ref": prop.get("ruleset_ref"),
                "status": prop.get("status"),
                "link_type_ref": link_type_ref,
                "parent_endpoint": parent_endpoint,
                "child_endpoint": child_endpoint,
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
    return sorted(
        records,
        key=lambda item: (
            item["property_owner_entity_ref"].lower(),
            item["property_id"].lower(),
        ),
    )


def _family_for_entity(entity: dict[str, Any], package: dict[str, Any]) -> tuple[str, str, str] | None:
    entity_ref = entity.get("id")
    family_ref = package["entity_family_refs"].get(entity_ref)
    if not isinstance(family_ref, str):
        return None
    family_id = family_ref.removeprefix("#")
    structural_kind = "file" if family_ref == "#FILE" else family_id.lower()
    return family_ref, family_id, structural_kind


def _family_definitions(package: dict[str, Any]) -> list[tuple[str, str, str]]:
    return [
        (item["family_ref"], item["family_id"], "file" if item["family_ref"] == "#FILE" else item["family_id"].lower())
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


def _canonical_entity_node(source_id: str, entity: dict[str, Any], order: int, package: dict[str, Any]) -> dict[str, Any]:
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
    node_type_ref = package["entity_nodetypes"].get(ref)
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
        "effective_reads": sorted(readable_types),
        "identity_family_ref": family_ref,
        "content_classification": ["cw"],
        "properties": {},
        "function_surfaces": surfaces,
        "function_candidates": [copy.deepcopy(surface) for surface in surfaces],
        "event_surfaces": events,
        "cw_property_ids": [prop.get("id") for prop in entity.get("properties", []) if isinstance(prop, dict)],
        "layout_slot": {"group": 0, "depth": 0, "order": order},
    }


def _structural_node(source_id: str, *, kind: str, structural_ref: str, label: str, depth: int, order: int, family_ref: str | None = None, path: str | None = None) -> dict[str, Any]:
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
        "cw_property_ids": [],
        "layout_slot": {"group": 0, "depth": depth, "order": order},
    }


def _tree_ref_for_directory(family_ref: str, path: str) -> str:
    return f"ST_DIR::{family_ref}::{path}"


def _append_membership(model: dict[str, Any], memberships: list[dict[str, Any]], *, parent_ref: str | None, child_ref: str, parent_projection_id: str | None, child_projection_id: str, depth: int, order: int) -> None:
    membership = {"member_ref": child_ref, "parent_ref": parent_ref, "depth": depth, "order": order}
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


def _members_hierarchies(entities: list[dict[str, Any]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for entity in entities:
        owner_ref = entity["id"]
        member_props = [
            prop for prop in entity.get("properties", [])
            if isinstance(prop, dict)
            and prop.get("id") == "MEMBERS"
            and prop.get("property_type_ref") == "members"
        ]
        for prop in member_props:
            value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
            refs = value.get("member_refs") if isinstance(value.get("member_refs"), list) else []
            memberships = [{"member_ref": owner_ref, "parent_ref": None, "depth": 0, "order": 0}]
            memberships.extend(
                {"member_ref": ref, "parent_ref": owner_ref, "depth": 1, "order": index}
                for index, ref in enumerate(refs)
                if isinstance(ref, str) and ref
            )
            result.append({
                "hierarchy_id": owner_ref,
                "label": _entity_label(entity),
                "kind": "members",
                "members_property_id": "MEMBERS",
                "owner_entity_ref": owner_ref,
                "default": False,
                "authority": "derived_from_agreed_members_property",
                "memberships": memberships,
            })
    return result


def _apply_structure_tree(model: dict[str, Any], cw: dict[str, Any], entities: list[dict[str, Any]], package: dict[str, Any]) -> None:
    source_id = model["source_id"]
    root_ref = f"ST_ROOT::{source_id}"
    root_id = _projection_id(source_id, "structure-tree-root", root_ref)
    root = _structural_node(source_id, kind="structure_tree_root", structural_ref=root_ref, label=model.get("source_label") or source_id, depth=0, order=0)
    root["is_projection_root"] = True

    semantic_nodes = [node for node in model["nodes"] if node.get("semantic_node")]
    node_by_ref = {node["canonical_ref"]: node for node in semantic_nodes if isinstance(node.get("canonical_ref"), str)}
    entity_by_ref = {entity["id"]: entity for entity in entities}
    model["nodes"] = [root, *semantic_nodes]
    memberships: list[dict[str, Any]] = []
    _append_membership(model, memberships, parent_ref=None, child_ref=root_ref, parent_projection_id=None, child_projection_id=root_id, depth=0, order=0)

    family_roots: dict[str, str] = {}
    family_definitions = _family_definitions(package)
    for family_index, (family_ref, family_label, _kind) in enumerate(family_definitions):
        structural_ref = f"ST_FAMILY::{family_ref}"
        family_node = _structural_node(source_id, kind="structure_tree_family", structural_ref=structural_ref, label=family_label, depth=1, order=family_index, family_ref=family_ref)
        family_roots[family_ref] = family_node["projection_id"]
        model["nodes"].append(family_node)
        _append_membership(model, memberships, parent_ref=root_ref, child_ref=structural_ref, parent_projection_id=root_id, child_projection_id=family_node["projection_id"], depth=1, order=family_index)

    directory_nodes: dict[tuple[str, str], dict[str, Any]] = {}
    for order, entity in enumerate(entities):
        ref = entity["id"]
        node = node_by_ref[ref]
        family = _family_for_entity(entity, package)
        if family is None or family[0] not in family_roots:
            _append_membership(model, memberships, parent_ref=root_ref, child_ref=ref, parent_projection_id=root_id, child_projection_id=node["projection_id"], depth=1, order=order)
            node["tree_depth"] = 1
            node["tree_parent_ref"] = root_ref
            continue

        family_ref, _family_label, _kind = family
        family_root_projection_id = family_roots[family_ref]
        family_path = _family_path(entity, family_ref)
        if not family_path:
            family_root_ref = f"ST_FAMILY::{family_ref}"
            _append_membership(model, memberships, parent_ref=family_root_ref, child_ref=ref, parent_projection_id=family_root_projection_id, child_projection_id=node["projection_id"], depth=2, order=order)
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
                directory = _structural_node(source_id, kind="structure_tree_directory", structural_ref=structural_ref, label=parts[depth_index], depth=depth_index + 2, order=depth_index, family_ref=family_ref, path=directory_path)
                directory_nodes[key] = directory
                model["nodes"].append(directory)
                _append_membership(model, memberships, parent_ref=parent_ref, child_ref=structural_ref, parent_projection_id=parent_projection_id, child_projection_id=directory["projection_id"], depth=depth_index + 2, order=depth_index)
            parent_ref = directory_nodes[key]["structural_ref"]
            parent_projection_id = directory_nodes[key]["projection_id"]

        depth = len(parts) + 1
        _append_membership(model, memberships, parent_ref=parent_ref, child_ref=ref, parent_projection_id=parent_projection_id, child_projection_id=node["projection_id"], depth=depth, order=len(parts))
        node["tree_depth"] = depth
        node["tree_parent_ref"] = parent_ref

    structure_tree = {
        "hierarchy_id": "structure_tree",
        "label": "StructureTree",
        "kind": "structure_tree",
        "default": True,
        "authority": "derived_navigation_only",
        "memberships": memberships,
    }
    hierarchies = [structure_tree, *_members_hierarchies(entities)]
    model["hierarchies"] = hierarchies
    model["available_hierarchies"] = copy.deepcopy(hierarchies)
    model["active_hierarchy_id"] = "structure_tree"
    model["structure_tree"] = {
        "root_ref": root_ref,
        "root_projection_id": root_id,
        "identity_family_roots": family_roots,
        "entity_refs": sorted(entity_by_ref),
        "file_refs": sorted(ref for ref, entity in entity_by_ref.items() if (_family_for_entity(entity, package) or (None, None, None))[0] == "#FILE"),
    }
    model.setdefault("summary", {})["hierarchies"] = len(hierarchies)
    model.setdefault("summary", {})["members_hierarchies"] = len(hierarchies) - 1


def build_cw_projection(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    source_id = _safe_source_id(source_id)
    resolved = read_cw_input(files)
    cw = resolved["document"]
    package = resolved["package"]
    entities = [entity for entity in cw.get("entities", []) if isinstance(entity, dict) and isinstance(entity.get("id"), str)]
    nodes = [_canonical_entity_node(source_id, entity, index, package) for index, entity in enumerate(entities)]
    model: dict[str, Any] = {
        "kind": "cw_projection",
        "projection_ir_version": "1.1.0",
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
            "hierarchies_are_derived_views": True,
            "structure_tree_is_hierarchical_navigation": True,
            "agreed_members_property_id_defines_selectable_hierarchies": True,
            "canonical_links_are_not_hierarchies": True,
            "canonical_entity_identity_is_structure_identity": True,
            "property_ids_are_owner_scoped": True,
            "relation_property_endpoints_are_owner_scoped": True,
            "nodetype_reads_are_projection_not_property_whitelist": True,
        },
        "adapter": "cw-package",
    }
    model["format_context"] = {
        "package": True,
        "cw_package_version": package["cw_format"].get("version"),
        "ccf_version": package["ccf"].get("version"),
        "dr_version": package["dr"].get("version"),
        "primary_family_ref": package["primary_family_ref"],
        "family_refs": [item["family_ref"] for item in package["families"]],
        "nodetype_refs": sorted(package["nodetypes"]),
    }
    model["summary"]["canonical_relations"] = len(model["canonical_relation_records"])
    _apply_structure_tree(model, cw, entities, package)
    return model
