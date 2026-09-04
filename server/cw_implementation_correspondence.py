from __future__ import annotations

import copy
import json
from typing import Any

from server.structure_tree_identity import cw_entity_implementation_ref, file_identity, normalize_file_entity_ref


def _document(content: Any) -> dict[str, Any] | None:
    if not isinstance(content, str):
        return None
    try:
        value = json.loads(content)
    except json.JSONDecodeError:
        return None
    if not isinstance(value, dict):
        return None
    format_block = value.get("format")
    if not isinstance(format_block, dict) or format_block.get("contract_format") != "CANONICAL_CONTRACT":
        return None
    return value


def _file_inventory(files: Any) -> set[str]:
    if not isinstance(files, list):
        return set()
    result: set[str] = set()
    for item in files:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str):
            continue
        result.add(file_identity(item["path"]))
    return result


def _entity_records(files: Any) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    if not isinstance(files, list):
        return result
    for item in files:
        if not isinstance(item, dict):
            continue
        source_path = item.get("path")
        document = _document(item.get("content"))
        if document is None:
            continue
        for entity in document.get("entities", []):
            if not isinstance(entity, dict):
                continue
            entity_id = entity.get("id")
            if not isinstance(entity_id, str) or not entity_id:
                continue
            implementation_ref = cw_entity_implementation_ref(entity.get("properties"))
            existing = result.get(entity_id)
            if existing is not None:
                existing_ref = existing.get("implementation_ref")
                if existing_ref is not None and implementation_ref is not None and existing_ref != implementation_ref:
                    raise ValueError(f"canonical Entity {entity_id} has conflicting implementation_ref across CW artifacts")
                if existing_ref is None and implementation_ref is not None:
                    existing["implementation_ref"] = implementation_ref
                continue
            result[entity_id] = {
                "entity": entity,
                "source_path": source_path if isinstance(source_path, str) else None,
                "implementation_ref": implementation_ref,
            }
    return result


def _entity_refs(records: dict[str, dict[str, Any]]) -> dict[str, str]:
    return {
        entity_id: record["implementation_ref"]
        for entity_id, record in records.items()
        if isinstance(record.get("implementation_ref"), str) and record["implementation_ref"]
    }


def _resolved_entity_file_bindings(
    records: dict[str, dict[str, Any]],
    inventory: set[str],
) -> dict[str, str]:
    candidates_by_file: dict[str, list[str]] = {}
    for entity_id, record in records.items():
        implementation_ref = record.get("implementation_ref")
        if not isinstance(implementation_ref, str) or not implementation_ref:
            continue
        normalized = normalize_file_entity_ref(implementation_ref)
        if normalized not in inventory:
            continue
        candidates_by_file.setdefault(normalized, []).append(entity_id)
    return {
        entity_ids[0]: file_ref
        for file_ref, entity_ids in candidates_by_file.items()
        if len(entity_ids) == 1
    }


def _canonical_relation_records(
    records: dict[str, dict[str, Any]],
    inventory: set[str],
) -> list[dict[str, Any]]:
    """Preserve canonical Link Properties as exact relation records.

    These records are not new semantic Links. They are a projection input that
    lets the hierarchy layer derive cw:<link_type_ref> topologies without
    reparsing CW or inventing endpoint meaning. Only exact Entity-to-FILE
    correspondence is annotated here; unresolved Property-level or missing
    endpoints remain explicit.
    """
    entity_file = _resolved_entity_file_bindings(records, inventory)
    result: list[dict[str, Any]] = []
    for owner_entity_ref, record in records.items():
        entity = record.get("entity")
        if not isinstance(entity, dict):
            continue
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict) or prop.get("property_type_ref") != "link":
                continue
            value = prop.get("value")
            if not isinstance(value, dict):
                continue
            link_type_ref = value.get("link_type_ref")
            parent_ref = value.get("parent_ref")
            child_ref = value.get("child_ref")
            if not isinstance(link_type_ref, str) or not link_type_ref:
                continue
            if not isinstance(parent_ref, str) or not parent_ref or not isinstance(child_ref, str) or not child_ref:
                continue
            parent_file_ref = entity_file.get(parent_ref)
            child_file_ref = entity_file.get(child_ref)
            unresolved_endpoint_refs = [
                ref for ref, file_ref in ((parent_ref, parent_file_ref), (child_ref, child_file_ref))
                if file_ref is None
            ]
            result.append({
                "property_id": prop.get("id"),
                "property_type_ref": "link",
                "ruleset_ref": prop.get("ruleset_ref"),
                "status": prop.get("status"),
                "link_type_ref": link_type_ref,
                "parent_ref": parent_ref,
                "child_ref": child_ref,
                "property_owner_entity_ref": owner_entity_ref,
                "source_path": record.get("source_path"),
                "semantic_status": "canonical",
                "authority": "canonical",
                "value": copy.deepcopy(value),
                "properties": copy.deepcopy(value.get("properties")) if isinstance(value.get("properties"), dict) else {},
                "required_link_ref": copy.deepcopy(value.get("required_link_ref")) if "required_link_ref" in value else None,
                "parent_file_ref": parent_file_ref,
                "child_file_ref": child_file_ref,
                "endpoint_resolution_state": "RESOLVED" if not unresolved_endpoint_refs else "UNRESOLVED",
                "unresolved_endpoint_refs": unresolved_endpoint_refs,
            })
    return result


def _append_identity_alias(node: dict[str, Any], *refs: str) -> None:
    aliases: list[str] = []
    for value in node.get("identity_aliases", []):
        if isinstance(value, str) and value and value not in aliases:
            aliases.append(value)
    for value in refs:
        if isinstance(value, str) and value and value not in aliases:
            aliases.append(value)
    node["identity_aliases"] = aliases


def _canonical_surface(prop: dict[str, Any], source_path: str | None) -> dict[str, Any]:
    value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
    prop_type = prop.get("property_type_ref")
    label = prop.get("id")
    if prop_type == "event":
        label = value.get("event_type_ref") or label
    elif prop_type == "function":
        label = value.get("name") or value.get("function_type_ref") or label
    return {
        "id": prop.get("id"),
        "label": label or str(prop_type or "property"),
        "property_type_ref": prop_type,
        "ruleset_ref": prop.get("ruleset_ref"),
        "semantic_status": "canonical",
        "canonical": True,
        "provenance": source_path,
    }


def _merge_surfaces(node: dict[str, Any], entity: dict[str, Any], source_path: str | None) -> None:
    surfaces = {
        "event": "event_surfaces",
        "function": "function_surfaces",
        "effect": "effect_surfaces",
    }
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict):
            continue
        prop_type = prop.get("property_type_ref")
        if prop_type == "link":
            continue
        target = surfaces.get(str(prop_type), "property_surfaces")
        existing = node.setdefault(target, [])
        if not isinstance(existing, list):
            existing = []
            node[target] = existing
        surface = _canonical_surface(prop, source_path)
        surface_id = surface.get("id")
        if surface_id and any(isinstance(item, dict) and item.get("id") == surface_id and item.get("canonical") for item in existing):
            continue
        existing.append(surface)


def _top_level_file_nodes(model: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        candidates = [
            node.get("structural_ref"),
            node.get("identity_ref"),
            node.get("observed_entity_ref"),
        ]
        for ref in candidates:
            if isinstance(ref, str) and ref.startswith("FILE::"):
                result.setdefault(ref, node)
                break
    return result


def _materialize_resolved_file_bindings(
    model: dict[str, Any],
    records: dict[str, dict[str, Any]],
    inventory: set[str],
) -> tuple[int, int]:
    file_nodes = _top_level_file_nodes(model)
    candidates_by_file: dict[str, list[tuple[str, dict[str, Any]]]] = {}
    for entity_id, record in records.items():
        implementation_ref = record.get("implementation_ref")
        if not isinstance(implementation_ref, str) or not implementation_ref:
            continue
        normalized = normalize_file_entity_ref(implementation_ref)
        if normalized not in inventory:
            continue
        candidates_by_file.setdefault(normalized, []).append((entity_id, record))

    materialized = 0
    conflicts = 0
    for file_ref, candidates in candidates_by_file.items():
        node = file_nodes.get(file_ref)
        if node is None:
            continue
        if len(candidates) != 1:
            node["canonical_binding_ref"] = None
            node["canonical_binding_state"] = "SEMANTIC_CONFLICT"
            node["canonical_binding_candidates"] = sorted(entity_id for entity_id, _ in candidates)
            node["canonical_binding_authority"] = "canonical_entity_property"
            conflicts += 1
            continue

        entity_id, record = candidates[0]
        entity = record["entity"]
        source_path = record.get("source_path")
        node["canonical_binding_ref"] = entity_id
        node["canonical_binding_state"] = "RESOLVED"
        node["canonical_binding_authority"] = "canonical_entity_property"
        node["canonical_entity_ref"] = entity_id
        node["canonical_entity_type_ref"] = entity.get("entity_type_ref")
        node["canonical_entity_status"] = entity.get("status")
        node["canonical_source_path"] = source_path
        node["canonical_properties"] = entity.get("properties", [])
        if isinstance(entity.get("entity_type_ref"), str) and entity.get("entity_type_ref"):
            node["entity_type_ref"] = entity["entity_type_ref"]
        canonical_name = entity.get("name")
        if isinstance(canonical_name, str) and canonical_name:
            if node.get("label") != canonical_name:
                node.setdefault("observed_label", node.get("label"))
            node["label"] = canonical_name
            node["canonical_label"] = canonical_name
        node["semantic_status"] = "canonical"
        _append_identity_alias(node, file_ref, entity_id)
        _merge_surfaces(node, entity, source_path)
        materialized += 1

    return materialized, conflicts


def _annotate_nodes(model: dict[str, Any], refs: dict[str, str], inventory: set[str]) -> tuple[int, int]:
    resolved = 0
    unresolved = 0

    def visit(value: Any) -> None:
        nonlocal resolved, unresolved
        if isinstance(value, list):
            for item in value:
                visit(item)
            return
        if not isinstance(value, dict):
            return

        canonical_ref = value.get("canonical_ref")
        if isinstance(canonical_ref, str) and canonical_ref in refs:
            implementation_ref = normalize_file_entity_ref(refs[canonical_ref])
            state = "RESOLVED" if implementation_ref in inventory else "UNRESOLVED"
            value["implementation_ref"] = implementation_ref
            value["implementation_ref_state"] = state
            value["implementation_ref_authority"] = "canonical_entity_property"
            if state == "RESOLVED":
                value["implementation_file_identity"] = implementation_ref
                resolved += 1
            else:
                value.pop("implementation_file_identity", None)
                unresolved += 1

        for key, child in value.items():
            if key in {"source_snapshot", "canonical_properties", "canonical_relation_records"}:
                continue
            if isinstance(child, (dict, list)):
                visit(child)

    visit(model)
    return resolved, unresolved


def apply_cw_implementation_correspondence(model: dict[str, Any], files: Any) -> dict[str, Any]:
    """Resolve canonical CW Entities against the shared FILE inventory.

    Import starts from the physical Repo StructureTree. Canonical Entity
    implementation_ref Properties then bind standard CW semantics onto the same
    observed FILE Node. A resolved Entity therefore does not create a duplicate
    top-level semantic Node beside its implementation FILE Entity. Canonical
    Link Properties are preserved separately as exact relation records for the
    hierarchy layer; correspondence never invents or rewrites their semantics.
    """
    if not isinstance(model, dict):
        return model

    inventory = _file_inventory(files)
    records = _entity_records(files)
    refs = _entity_refs(records)
    resolved, unresolved = _annotate_nodes(model, refs, inventory)
    materialized, conflicts = _materialize_resolved_file_bindings(model, records, inventory)
    relation_records = _canonical_relation_records(records, inventory)

    model["file_entity_inventory"] = sorted(inventory)
    model["canonical_relation_records"] = relation_records
    policy = model.setdefault("projection_policy", {})
    policy.update({
        "implementation_ref_authority": "canonical_entity_property",
        "implementation_ref_identity_format": "FILE::<normalized relative path>",
        "implementation_ref_requires_exact_file_inventory_match": True,
        "physical_cw_artifact_identity_is_separate": True,
        "directory_projection_must_not_derive_implementation_ref": True,
        "directory_projection_must_not_modify_implementation_ref": True,
        "resolved_canonical_entity_reuses_observed_file_node": True,
        "canonical_binding_is_identity_alias_not_node_duplication": True,
        "multiple_canonical_entities_for_one_file_is_conflict": True,
        "canonical_link_property_identity_is_preserved": True,
        "canonical_link_endpoint_orientation_is_preserved": True,
        "canonical_link_hierarchy_mapping_requires_resolved_shared_node_identity": True,
        "canonical_link_type_registry_is_open_ended": True,
    })
    summary = model.setdefault("summary", {})
    summary["implementation_refs_declared"] = len(refs)
    summary["implementation_refs_resolved"] = resolved
    summary["implementation_refs_unresolved"] = unresolved
    summary["canonical_file_bindings_materialized"] = materialized
    summary["canonical_file_binding_conflicts"] = conflicts
    summary["canonical_relation_records"] = len(relation_records)
    summary["canonical_relation_records_resolved"] = sum(
        1 for item in relation_records if item.get("endpoint_resolution_state") == "RESOLVED"
    )
    summary["canonical_relation_records_unresolved"] = sum(
        1 for item in relation_records if item.get("endpoint_resolution_state") != "RESOLVED"
    )
    return model
