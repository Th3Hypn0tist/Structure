from __future__ import annotations

import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any

from CIC import ingest_cw_files, validate_cw
from CIC.identity import canonical_file_key_from_ref
from server.repository_projection import RepositoryProjectionError


IDENTITY_FAMILIES: dict[str, tuple[str, str, str]] = {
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


def _family_for_entity(entity: dict[str, Any]) -> tuple[str, str, str] | None:
    entity_type_ref = entity.get("entity_type_ref")
    return IDENTITY_FAMILIES.get(entity_type_ref) if isinstance(entity_type_ref, str) else None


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


def _canonical_entity_node(source_id: str, entity: dict[str, Any], order: int) -> dict[str, Any]:
    ref = entity["id"]
    family = _family_for_entity(entity)
    family_ref = family[0] if family else None
    family_path = _family_path(entity, family_ref) if family_ref else None
    label = _entity_label(entity)
    if family_path:
        label = PurePosixPath(family_path).name
    surfaces = _function_surfaces(entity)
    events = _event_surfaces(entity)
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
    tree_depth: int,
    order: int,
    family_ref: str | None = None,
    source_path: str | None = None,
) -> dict[str, Any]:
    return {
        "projection_id": _projection_id(source_id, kind, structural_ref),
        "source_id": source_id,
        "source_path": source_path,
        "source_kind": kind,
        "canonical_ref": None,
        "structural_ref": structural_ref,
        "label": label,
        "structural_kind": kind,
        "identity_family_ref": family_ref,
        "semantic_status": "structural",
        "semantic_node": False,
        "is_abstraction": True,
        "tree_depth": tree_depth,
        "layout_slot": {"group": 0, "depth": tree_depth, "order": order},
    }


def _tree_ref_for_directory(family_ref: str, path: str) -> str:
    return f"ST_DIR::{family_ref}::{path}"


def _append_membership(
    memberships: list[dict[str, Any]],
    *,
    member_ref: str,
    parent_ref: str | None,
    member_kind: str,
    order: int,
) -> None:
    memberships.append({
        "membership_id": f"structure_tree::{member_ref}",
        "member_ref": member_ref,
        "member_kind": member_kind,
        "parent_ref": parent_ref,
        "order": order,
    })


def _apply_structure_tree(model: dict[str, Any], cw: dict[str, Any], entities: list[dict[str, Any]]) -> dict[str, Any]:
    source_id = str(model["source_id"])
    identity = cw.get("identity") if isinstance(cw.get("identity"), dict) else {}
    root_label = identity.get("name") or identity.get("id") or source_id
    root_ref = f"ST_ROOT::{source_id}"
    root_node = _structural_node(
        source_id,
        kind="structure_root",
        structural_ref=root_ref,
        label=str(root_label),
        tree_depth=0,
        order=0,
    )
    model["nodes"].append(root_node)

    memberships: list[dict[str, Any]] = []
    _append_membership(memberships, member_ref=root_ref, parent_ref=None, member_kind="root", order=0)

    order = 1
    family_root_refs: dict[str, str] = {}
    for nodetype_ref, (family_ref, family_label, _) in IDENTITY_FAMILIES.items():
        family_root_ref = f"ST_FAMILY::{family_ref}"
        family_root_refs[family_ref] = family_root_ref
        model["nodes"].append(_structural_node(
            source_id,
            kind="identity_family",
            structural_ref=family_root_ref,
            label=family_ref,
            tree_depth=1,
            order=order,
            family_ref=family_ref,
            source_path=f"{family_label}/",
        ))
        _append_membership(
            memberships,
            member_ref=family_root_ref,
            parent_ref=root_ref,
            member_kind="identity_family",
            order=order,
        )
        order += 1

    node_by_ref = {
        node["canonical_ref"]: node
        for node in model["nodes"]
        if isinstance(node, dict) and isinstance(node.get("canonical_ref"), str)
    }
    structural_by_ref = {
        node["structural_ref"]: node
        for node in model["nodes"]
        if isinstance(node, dict) and isinstance(node.get("structural_ref"), str)
    }

    directory_refs: dict[tuple[str, str], str] = {}
    family_entities: list[tuple[dict[str, Any], tuple[str, str, str], str | None]] = []
    generic_entities: list[dict[str, Any]] = []
    for entity in entities:
        family = _family_for_entity(entity)
        if family is None:
            generic_entities.append(entity)
            continue
        family_entities.append((entity, family, _family_path(entity, family[0])))

    for entity, family, family_path in sorted(
        family_entities,
        key=lambda item: (item[1][0], item[2] or "", item[0]["id"]),
    ):
        family_ref = family[0]
        parent_ref = family_root_refs[family_ref]
        if family_path:
            path = PurePosixPath(family_path)
            directory_parts = list(path.parts[:-1])
            cumulative: list[str] = []
            for depth_offset, part in enumerate(directory_parts, start=2):
                cumulative.append(part)
                directory_path = "/".join(cumulative)
                key = (family_ref, directory_path)
                directory_ref = directory_refs.get(key)
                if directory_ref is None:
                    directory_ref = _tree_ref_for_directory(family_ref, directory_path)
                    directory_refs[key] = directory_ref
                    model["nodes"].append(_structural_node(
                        source_id,
                        kind="directory",
                        structural_ref=directory_ref,
                        label=part,
                        tree_depth=depth_offset,
                        order=order,
                        family_ref=family_ref,
                        source_path=directory_path,
                    ))
                    structural_by_ref[directory_ref] = model["nodes"][-1]
                    _append_membership(
                        memberships,
                        member_ref=directory_ref,
                        parent_ref=parent_ref,
                        member_kind="directory",
                        order=order,
                    )
                    order += 1
                parent_ref = directory_ref

        entity_ref = entity["id"]
        node = node_by_ref[entity_ref]
        node["tree_parent_ref"] = parent_ref
        node["tree_depth"] = 2 + (len(PurePosixPath(family_path).parts) - 1 if family_path else 0)
        _append_membership(
            memberships,
            member_ref=entity_ref,
            parent_ref=parent_ref,
            member_kind="entity",
            order=order,
        )
        order += 1

    for entity in sorted(generic_entities, key=lambda item: item["id"]):
        entity_ref = entity["id"]
        node = node_by_ref[entity_ref]
        node["tree_parent_ref"] = root_ref
        node["tree_depth"] = 1
        _append_membership(
            memberships,
            member_ref=entity_ref,
            parent_ref=root_ref,
            member_kind="entity",
            order=order,
        )
        order += 1

    projection_by_ref: dict[str, str] = {}
    for node in model["nodes"]:
        ref = node.get("structural_ref") or node.get("canonical_ref")
        if isinstance(ref, str) and ref:
            projection_by_ref[ref] = node["projection_id"]

    links: list[dict[str, Any]] = []
    for membership in memberships:
        parent_ref = membership.get("parent_ref")
        if not isinstance(parent_ref, str) or not parent_ref:
            continue
        source_projection_id = projection_by_ref.get(parent_ref)
        target_projection_id = projection_by_ref.get(membership["member_ref"])
        if not source_projection_id or not target_projection_id:
            continue
        links.append({
            "projection_id": _projection_id(
                source_id,
                "structure-tree-link",
                f"{parent_ref}->{membership['member_ref']}",
            ),
            "source_id": source_id,
            "source_projection_id": source_projection_id,
            "target_projection_id": target_projection_id,
            "link_kind": "structure_tree",
            "semantic_status": "structural",
            "structure_tree": True,
        })

    hierarchy = {
        "hierarchy_id": "structure_tree",
        "label": "StructureTree",
        "kind": "structure_tree",
        "default": True,
        "authority": "derived_navigation_only",
        "memberships": memberships,
    }
    model["links"] = links
    model["hierarchies"] = [hierarchy]
    model["available_hierarchies"] = [copy.deepcopy(hierarchy)]
    model["active_hierarchy_id"] = "structure_tree"
    model["structure_tree"] = {
        "kind": "structure_tree",
        "abstraction_kind": "repo",
        "derived": True,
        "rebuildable": True,
        "canonical_semantic_authority": False,
        "source_id": source_id,
        "root_ref": root_ref,
        "root_projection_id": root_node["projection_id"],
        "identity_family_roots": dict(family_root_refs),
        "entity_refs": [entity["id"] for entity in entities],
        "file_refs": [entity["id"] for entity in entities if _family_for_entity(entity) and _family_for_entity(entity)[0] == "#FILE"],
        "canonical_file_refs": [entity["id"] for entity in entities if _family_for_entity(entity) and _family_for_entity(entity)[0] == "#FILE"],
    }
    return model


def build_cw_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build exactly one StructureTree projection from canonical CW.

    StructureTree is hierarchical navigation only. Canonical Links are preserved
    separately as relation records for later overlays; they do not create alternate
    hierarchies or duplicate canonical truth.
    """
    source_id = _safe_source_id(source_id)
    cw = validate_cw(ingest_cw_files(files))
    relation_records = _canonical_relation_records(cw)

    entities = [
        entity
        for entity in cw.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    ]
    entities = sorted(entities, key=lambda item: item["id"].lower())
    nodes = [_canonical_entity_node(source_id, entity, order) for order, entity in enumerate(entities)]

    file_entities = [
        entity for entity in entities
        if (_family_for_entity(entity) or (None,))[0] == "#FILE"
    ]

    files_out: list[dict[str, Any]] = []
    for entity in file_entities:
        ref = entity["id"]
        path = _family_path(entity, "#FILE")
        surfaces = _function_surfaces(entity)
        events = _event_surfaces(entity)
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
            "event_surfaces": len(events),
        })

    model: dict[str, Any] = {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "cw-only",
        "files": files_out,
        "nodes": nodes,
        "links": [],
        "hierarchies": [],
        "available_hierarchies": [],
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
            "entity_refs": [entity["id"] for entity in entities],
            "file_refs": [entity["id"] for entity in file_entities],
        },
        "projection_policy": {
            "structure_reads_only_cw": True,
            "source_code_ingress": False,
            "language_specific_semantics": False,
            "structure_tree_is_only_projection": True,
            "structure_tree_is_hierarchical_navigation": True,
            "canonical_links_are_not_hierarchies": True,
            "canonical_entity_identity_is_structure_identity": True,
        },
        "summary": {
            "loaded_files": len(file_entities),
            "semantic_nodes": len(entities),
            "projected_nodes": len(entities),
            "function_properties": sum(len(node["function_surfaces"]) for node in nodes),
            "event_properties": sum(len(node["event_surfaces"]) for node in nodes),
            "canonical_relation_records": len(relation_records),
            "canonical_relation_records_resolved": len(relation_records),
            "canonical_relation_records_unresolved": 0,
            "content_classification": {"cw": len(entities)},
        },
    }
    return _apply_structure_tree(model, cw, entities)
