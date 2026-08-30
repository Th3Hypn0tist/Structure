from __future__ import annotations

import copy
import re
from typing import Any

from server.abstractions import ABSTRACTION_VERSION, AbstractionLibrary
from server.nodetypes import effective_required_links, validate_node_types
from server.semantics import validate_color_spaces, validate_rulesets
from server.workspace import WorkspaceStore

_ABSTRACTION_ID = re.compile(r"^[A-Z][A-Z0-9_]{0,127}$")


def _canonical_index(entities: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for entity in entities:
        index[entity["id"]] = {"kind": "entity", "owner": entity, "object": entity}
        for prop in entity["properties"]:
            index[prop["id"]] = {"kind": "property", "owner": entity, "object": prop}
    return index


def _selected_closure(entities: list[dict[str, Any]], selected_ids: set[str]) -> set[str]:
    result = set(selected_ids)
    for entity in entities:
        if entity["id"] not in selected_ids:
            continue
        result.update(prop["id"] for prop in entity["properties"])
    return result


def _crossing(direction: str, owner: dict[str, Any], prop: dict[str, Any], field: str, ref: str, ruleset: dict[str, Any] | None) -> dict[str, Any]:
    return {
        "direction": direction,
        "owner_id": owner["id"],
        "property_id": prop["id"],
        "property_type_ref": prop["property_type_ref"],
        "reference_field": field,
        "reference_ref": ref,
        "ruleset_id": ruleset.get("id") if ruleset else None,
        "boundary_policy": ruleset.get("boundary_policy") if ruleset else None,
    }


def _link_crossings(
    entities: list[dict[str, Any]],
    internal_refs: set[str],
    ruleset_index: dict[str, dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    incoming: list[dict[str, Any]] = []
    outgoing: list[dict[str, Any]] = []
    internal_link_ids: list[str] = []
    for owner in entities:
        for prop in owner["properties"]:
            if prop.get("property_type_ref") != "link":
                continue
            value = prop["value"]
            parent_inside = value["parent_ref"] in internal_refs
            child_inside = value["child_ref"] in internal_refs
            if parent_inside and child_inside:
                internal_link_ids.append(prop["id"])
                continue
            if parent_inside == child_inside:
                continue
            ruleset = ruleset_index[prop["ruleset_ref"]]
            if child_inside:
                incoming.append(_crossing("incoming", owner, prop, "parent_ref", value["parent_ref"], ruleset))
            else:
                outgoing.append(_crossing("outgoing", owner, prop, "child_ref", value["child_ref"], ruleset))
    return incoming, outgoing, internal_link_ids


def _function_crossings(
    entities: list[dict[str, Any]], internal_refs: set[str], ruleset_index: dict[str, dict[str, Any]]
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    incoming: list[dict[str, Any]] = []
    outgoing: list[dict[str, Any]] = []
    for owner in entities:
        owner_inside = owner["id"] in internal_refs
        for prop in owner["properties"]:
            if prop.get("property_type_ref") != "function":
                continue
            prop_inside = prop["id"] in internal_refs
            ruleset = ruleset_index[prop["ruleset_ref"]]
            for field in ("input_refs", "output_refs"):
                for ref in prop["value"].get(field, []):
                    ref_inside = ref in internal_refs
                    if prop_inside == ref_inside:
                        continue
                    if prop_inside:
                        direction = "incoming" if field == "input_refs" else "outgoing"
                        target = incoming if direction == "incoming" else outgoing
                        target.append(_crossing(direction, owner, prop, field, ref, ruleset))
                    else:
                        direction = "outgoing" if field == "input_refs" else "incoming"
                        target = outgoing if direction == "outgoing" else incoming
                        target.append(_crossing(direction, owner, prop, field, ref, ruleset))
    return incoming, outgoing


def _spatial_crossings(entities: list[dict[str, Any]], selected_ids: set[str]) -> list[dict[str, Any]]:
    issues: list[dict[str, Any]] = []
    for entity in entities:
        coordinate_space_ref = entity.get("coordinate_space_ref")
        if coordinate_space_ref is None:
            continue
        entity_inside = entity["id"] in selected_ids
        space_inside = coordinate_space_ref in selected_ids
        if entity_inside and not space_inside:
            issues.append({
                "kind": "coordinate_space_crossing",
                "direction": "incoming",
                "entity_id": entity["id"],
                "coordinate_space_ref": coordinate_space_ref,
                "status": "requires_policy",
            })
        elif not entity_inside and space_inside:
            issues.append({
                "kind": "coordinate_space_crossing",
                "direction": "outgoing",
                "entity_id": entity["id"],
                "coordinate_space_ref": coordinate_space_ref,
                "status": "requires_policy",
            })
    return issues


def _requirement_preview(
    selected_entities: list[dict[str, Any]],
    internal_refs: set[str],
    node_type_index: dict[str, dict[str, Any]],
    ruleset_index: dict[str, dict[str, Any]],
    canonical_index: dict[str, dict[str, Any]],
    entities: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    links: list[dict[str, Any]] = []
    for owner in entities:
        for prop in owner["properties"]:
            if prop.get("property_type_ref") == "link":
                links.append({"property": prop, "ruleset": ruleset_index[prop["ruleset_ref"]]})

    result: list[dict[str, Any]] = []
    for entity in selected_entities:
        node_type_ref = entity.get("entity_type_ref")
        if node_type_ref is None:
            continue
        for requirement in effective_required_links(node_type_ref, node_type_index):
            matching_rulesets = [
                ruleset for ruleset in ruleset_index.values()
                if ruleset.get("property_type_ref") == "link" and ruleset.get("link_type_ref") == requirement["link_type_ref"]
            ]
            if len(matching_rulesets) != 1:
                raise ValueError(
                    f"required_link {requirement['id']} link_type_ref must resolve exactly one Ruleset"
                )
            ruleset = matching_rulesets[0]
            self_field = next(
                (field for field, role in ruleset["semantic_roles"].items() if role == requirement["self_role"]),
                None,
            )
            if self_field is None:
                raise ValueError(
                    f"required_link {requirement['id']} self_role does not resolve Ruleset {ruleset['id']}"
                )
            other_field = "child_ref" if self_field == "parent_ref" else "parent_ref"
            count = 0
            for record in links:
                if record["ruleset"]["id"] != ruleset["id"]:
                    continue
                value = record["property"]["value"]
                if value[self_field] != entity["id"] or value[other_field] not in internal_refs:
                    continue
                constraint = requirement.get("other_endpoint") or {}
                item = canonical_index[value[other_field]]
                if "entity_nodetype_ref" in constraint:
                    if item["kind"] != "entity" or item["object"].get("entity_type_ref") != constraint["entity_nodetype_ref"]:
                        continue
                if "property_type_ref" in constraint:
                    if item["kind"] != "property" or item["object"].get("property_type_ref") != constraint["property_type_ref"]:
                        continue
                count += 1
            maximum = requirement.get("max")
            resolved_inside = count >= requirement["min"] and (maximum is None or count <= maximum)
            if not resolved_inside:
                result.append({
                    "entity_id": entity["id"],
                    "requirement_id": requirement["id"],
                    "link_type_ref": requirement["link_type_ref"],
                    "ruleset_id": ruleset["id"],
                    "self_role": requirement["self_role"],
                    "other_endpoint": copy.deepcopy(requirement.get("other_endpoint")),
                    "min": requirement["min"],
                    "max": maximum,
                    "internal_count": count,
                    "status": "requires_input_boundary",
                })
    return result


def _registry_closure(
    selected_entities: list[dict[str, Any]],
    node_type_index: dict[str, dict[str, Any]],
    ruleset_index: dict[str, dict[str, Any]],
) -> dict[str, list[str]]:
    node_type_ids: set[str] = set()
    ruleset_ids: set[str] = set()
    color_space_ids: set[str] = set()

    def include_node_type(node_type_id: str | None) -> None:
        current = node_type_id
        while current:
            if current in node_type_ids:
                return
            if current not in node_type_index:
                raise ValueError(f"NodeType does not resolve: {current}")
            node_type_ids.add(current)
            node_type = node_type_index[current]
            for requirement in node_type.get("required_links", []):
                target_type = (requirement.get("other_endpoint") or {}).get("entity_nodetype_ref")
                if target_type:
                    include_node_type(target_type)
            current = node_type.get("extends")

    for entity in selected_entities:
        include_node_type(entity.get("entity_type_ref"))
        for prop in entity["properties"]:
            ruleset_ids.add(prop["ruleset_ref"])

    for node_type_id in list(node_type_ids):
        for requirement in node_type_index[node_type_id].get("required_links", []):
            matches = [
                ruleset for ruleset in ruleset_index.values()
                if ruleset.get("property_type_ref") == "link" and ruleset.get("link_type_ref") == requirement["link_type_ref"]
            ]
            if len(matches) == 1:
                ruleset_ids.add(matches[0]["id"])

    for ruleset_id in ruleset_ids:
        color_space_ref = ruleset_index[ruleset_id].get("color_space_ref")
        if color_space_ref:
            color_space_ids.add(color_space_ref)

    return {
        "node_type_ids": sorted(node_type_ids),
        "ruleset_ids": sorted(ruleset_ids),
        "color_space_ids": sorted(color_space_ids),
    }


def analyze_abstraction_creation(workspace: dict[str, Any], selected_entity_ids: list[str]) -> dict[str, Any]:
    if not isinstance(selected_entity_ids, list) or not selected_entity_ids:
        raise ValueError("selected_entity_ids must contain at least one Entity id")
    if any(not isinstance(entity_id, str) or not entity_id for entity_id in selected_entity_ids):
        raise ValueError("selected_entity_ids must be non-empty strings")
    if len(set(selected_entity_ids)) != len(selected_entity_ids):
        raise ValueError("selected_entity_ids must not contain duplicates")

    entities = workspace["entities"]
    by_id = {entity["id"]: entity for entity in entities}
    missing = [entity_id for entity_id in selected_entity_ids if entity_id not in by_id]
    if missing:
        raise ValueError(f"selected Entity does not resolve: {missing[0]}")

    selected_ids = set(selected_entity_ids)
    selected_entities = [by_id[entity_id] for entity_id in selected_entity_ids]
    internal_refs = _selected_closure(entities, selected_ids)
    canonical_index = _canonical_index(entities)
    node_type_index = validate_node_types(workspace["node_types"])
    color_index = validate_color_spaces(workspace["color_spaces"])
    ruleset_index = validate_rulesets(workspace["rulesets"], color_index)

    incoming_links, outgoing_links, internal_link_ids = _link_crossings(entities, internal_refs, ruleset_index)
    incoming_functions, outgoing_functions = _function_crossings(entities, internal_refs, ruleset_index)
    incoming = incoming_links + incoming_functions
    outgoing = outgoing_links + outgoing_functions
    unresolved_requirements = _requirement_preview(
        selected_entities,
        internal_refs,
        node_type_index,
        ruleset_index,
        canonical_index,
        entities,
    )
    spatial_issues = _spatial_crossings(entities, selected_ids)

    boundary_policy_issues = [
        {
            "kind": "missing_boundary_policy",
            "direction": item["direction"],
            "property_id": item["property_id"],
            "ruleset_id": item["ruleset_id"],
            "status": "blocks_commit",
        }
        for item in incoming + outgoing
        if item["boundary_policy"] is None
    ]

    issues = boundary_policy_issues + spatial_issues
    return {
        "selected_entity_ids": selected_entity_ids,
        "internal": {
            "entity_ids": selected_entity_ids,
            "canonical_ref_count": len(internal_refs),
            "internal_link_ids": sorted(internal_link_ids),
        },
        "boundary": {
            "incoming": incoming,
            "outgoing": outgoing,
            "required_inputs": unresolved_requirements,
        },
        "semantic_closure": _registry_closure(selected_entities, node_type_index, ruleset_index),
        "issues": issues,
        "can_commit": not issues,
    }


def _require_vector(value: Any, label: str) -> list[float]:
    if not (isinstance(value, list) and len(value) == 3 and all(isinstance(item, (int, float)) for item in value)):
        raise ValueError(f"{label} must be [x,y,z]")
    return [float(item) for item in value]


def _fresh_id(prefix: str, used: set[str]) -> str:
    base = re.sub(r"[^A-Z0-9_]", "_", prefix.upper()).strip("_") or "ID"
    candidate = base
    index = 1
    while candidate in used:
        candidate = f"{base}_{index:03d}"
        index += 1
    used.add(candidate)
    return candidate


def _role_field(ruleset: dict[str, Any], role: str) -> str:
    matches = [field for field, declared in ruleset["semantic_roles"].items() if declared == role]
    if len(matches) != 1:
        raise ValueError(f"Ruleset {ruleset['id']} role must resolve exactly one endpoint field: {role}")
    return matches[0]


def _add_required_input_boundary(
    entities: list[dict[str, Any]],
    requirement: dict[str, Any],
    ruleset_index: dict[str, dict[str, Any]],
    position: list[float],
    used_ids: set[str],
) -> dict[str, str]:
    ruleset = ruleset_index[requirement["ruleset_id"]]
    input_id = _fresh_id(f"INPUT_{requirement['entity_id']}_{requirement['requirement_id']}", used_ids)
    link_id = _fresh_id(f"LINK_{input_id}", used_ids)
    boundary = {
        "id": input_id,
        "name": f"Input · {requirement['requirement_id']}",
        "entity_type_ref": "input",
        "status": "unlocked",
        "position": position,
        "properties": [],
    }
    by_id = {entity["id"]: entity for entity in entities}
    by_id[input_id] = boundary
    self_field = _role_field(ruleset, requirement["self_role"])
    other_field = "child_ref" if self_field == "parent_ref" else "parent_ref"
    value = {
        "link_type_ref": ruleset["link_type_ref"],
        "parent_ref": None,
        "child_ref": None,
        "properties": {},
    }
    value[self_field] = requirement["entity_id"]
    value[other_field] = input_id
    owner_field = _role_field(ruleset, ruleset["property_owner"])
    owner_ref = value[owner_field]
    owner = by_id.get(owner_ref)
    if owner is None:
        raise ValueError(f"Required Input Link owner must resolve Entity: {owner_ref}")
    link = {
        "id": link_id,
        "property_type_ref": "link",
        "ruleset_ref": ruleset["id"],
        "status": "unlocked",
        "value": value,
    }
    owner["properties"].append(link)
    entities.append(boundary)
    return {"input_entity_id": input_id, "boundary_link_id": link_id}


def compile_abstraction_creation(
    workspace: dict[str, Any],
    selected_entity_ids: list[str],
    *,
    abstraction_id: str,
    abstraction_name: str,
    mount_position: list[float],
    required_input_positions: dict[str, list[float]] | None = None,
) -> dict[str, Any]:
    if not isinstance(abstraction_id, str) or not _ABSTRACTION_ID.fullmatch(abstraction_id):
        raise ValueError("abstraction_id must match ^[A-Z][A-Z0-9_]{0,127}$")
    if not isinstance(abstraction_name, str) or not abstraction_name.strip():
        raise ValueError("abstraction_name must be non-empty")
    mount_position = _require_vector(mount_position, "mount_position")
    required_input_positions = required_input_positions or {}

    source_workspace = copy.deepcopy(workspace)
    preview = analyze_abstraction_creation(source_workspace, selected_entity_ids)
    if preview["issues"]:
        raise ValueError("abstraction creation has unresolved blocking issues")
    if preview["boundary"]["incoming"] or preview["boundary"]["outgoing"]:
        raise ValueError("cross-boundary canonical rewrites require an explicit boundary policy/address contract")

    selected = set(selected_entity_ids)
    abstraction_entities = [copy.deepcopy(entity) for entity in source_workspace["entities"] if entity["id"] in selected]
    used_ids = set(_canonical_index(source_workspace["entities"]))
    color_index = validate_color_spaces(source_workspace["color_spaces"])
    ruleset_index = validate_rulesets(source_workspace["rulesets"], color_index)

    created_inputs: list[dict[str, str]] = []
    for requirement in preview["boundary"]["required_inputs"]:
        key = f"{requirement['entity_id']}:{requirement['requirement_id']}"
        if key not in required_input_positions:
            raise ValueError(f"required_input_positions missing explicit position for {key}")
        position = _require_vector(required_input_positions[key], f"required_input_positions[{key}]")
        created = _add_required_input_boundary(
            abstraction_entities,
            requirement,
            ruleset_index,
            position,
            used_ids,
        )
        created_inputs.append({"key": key, **created})

    closure = copy.deepcopy(preview["semantic_closure"])
    if created_inputs and "input" not in closure["node_type_ids"]:
        closure["node_type_ids"].append("input")
        closure["node_type_ids"].sort()

    node_types = [copy.deepcopy(item) for item in source_workspace["node_types"] if item["id"] in set(closure["node_type_ids"])]
    rulesets = [copy.deepcopy(item) for item in source_workspace["rulesets"] if item["id"] in set(closure["ruleset_ids"])]
    color_spaces = [copy.deepcopy(item) for item in source_workspace["color_spaces"] if item["id"] in set(closure["color_space_ids"])]

    abstraction = {
        "version": ABSTRACTION_VERSION,
        "id": abstraction_id,
        "name": abstraction_name.strip(),
        "entities": abstraction_entities,
        "node_types": node_types,
        "rulesets": rulesets,
        "color_spaces": color_spaces,
    }
    abstraction = AbstractionLibrary(".")._validate(copy.deepcopy(abstraction))

    parent = copy.deepcopy(source_workspace)
    parent["entities"] = [entity for entity in parent["entities"] if entity["id"] not in selected]
    parent_used = set(_canonical_index(parent["entities"]))
    mount_entity_id = _fresh_id(f"ABSTRACTION_{abstraction_id}", parent_used)
    mount_property_id = _fresh_id(f"MOUNT_{abstraction_id}", parent_used)
    mount_entity = {
        "id": mount_entity_id,
        "name": abstraction_name.strip(),
        "entity_type_ref": None,
        "status": "unlocked",
        "position": mount_position,
        "properties": [{
            "id": mount_property_id,
            "property_type_ref": "mount",
            "ruleset_ref": "RULESET_MOUNT",
            "status": "unlocked",
            "value": {"abstraction_ref": abstraction_id, "properties": {}},
        }],
    }
    parent["entities"].append(mount_entity)
    parent = WorkspaceStore(".")._validate(parent)

    if workspace != source_workspace:
        raise AssertionError("abstraction compiler mutated source workspace")

    return {
        "preview": preview,
        "abstraction": abstraction,
        "parent_workspace": parent,
        "mount": {"entity_id": mount_entity_id, "property_id": mount_property_id},
        "created_inputs": created_inputs,
        "source_mutated": False,
    }
