from __future__ import annotations

import copy
from typing import Any

from server.cw_authoring_catalog import build_authoring_catalog
from server.cw_package_reader import read_cw_input
from server.cw_package_semantics import validate_package_semantics
from server.cw_relation_projection import apply_owner_scoped_relations


_SEPARATE_RENDER_PATHS = frozenset({"link", "event", "function"})


def _canonical_property_records(document: dict[str, Any]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for entity in document.get("entities", []):
        if not isinstance(entity, dict) or not isinstance(entity.get("id"), str):
            continue
        owner_ref = entity["id"]
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict) or not isinstance(prop.get("id"), str):
                continue
            records.append({
                "property_id": prop["id"],
                "owner_entity_ref": owner_ref,
                "property_type_ref": prop.get("property_type_ref"),
                "ruleset_ref": prop.get("ruleset_ref"),
                "status": prop.get("status"),
                "value": copy.deepcopy(prop.get("value")),
            })
    return sorted(
        records,
        key=lambda item: (
            item["owner_entity_ref"].lower(),
            item["property_id"].lower(),
        ),
    )


def apply_canonical_property_surfaces(
    model: dict[str, Any],
    files: list[dict[str, str]],
) -> dict[str, Any]:
    """Validate package-local semantics, then attach CW-derived editor/render views.

    canonical_property_records is complete but owner-scoped: each record carries
    owner_entity_ref + property_id. Property ids are never promoted into a
    model-global namespace. authoring_catalog is another derived package view.

    Package-local NodeType effective reads select only default visible surfaces and
    never whitelist, delete or redefine canonical Properties.
    """
    resolved = read_cw_input(files)
    document = resolved["document"]
    package = resolved["package"]
    validate_package_semantics(document, package["dr"])

    entities = {
        entity.get("id"): entity
        for entity in document.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    }
    model["canonical_property_records"] = _canonical_property_records(document)
    model["authoring_catalog"] = build_authoring_catalog(files)

    visible_property_count = 0
    unread_property_count = 0
    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        entity_ref = node.get("canonical_ref")
        entity = entities.get(entity_ref)
        if entity is None:
            continue

        type_ref = package["entity_nodetypes"].get(entity_ref)
        node_type = package["nodetypes"].get(type_ref)
        readable_types = set(node_type.get("effective_reads", [])) if isinstance(node_type, dict) else set()

        surfaces: list[dict[str, Any]] = []
        unread_ids: list[str] = []
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict):
                continue
            property_id = prop.get("id")
            if not isinstance(property_id, str) or not property_id:
                continue
            property_type_ref = prop.get("property_type_ref")
            if property_type_ref not in readable_types:
                unread_ids.append(property_id)
                continue
            if property_type_ref in _SEPARATE_RENDER_PATHS:
                continue
            name = prop.get("name")
            label = name.strip() if isinstance(name, str) and name.strip() else property_id
            surfaces.append({
                "property_id": property_id,
                "id": property_id,
                "owner_entity_ref": entity_ref,
                "label": label,
                "property_type_ref": property_type_ref,
                "ruleset_ref": prop.get("ruleset_ref"),
                "status": prop.get("status"),
                "value": copy.deepcopy(prop.get("value")),
                "semantic_status": "canonical",
                "canonical": True,
            })

        node["property_surfaces"] = surfaces
        node["unread_property_ids"] = unread_ids
        visible_property_count += len(surfaces)
        unread_property_count += len(unread_ids)

    # build_cw_projection creates the structural shell first. Rebuild the relation
    # IR here after the package-local semantic gate so bare endpoint strings are
    # resolved in the Link declarer's owner scope, never as model-global Property ids.
    apply_owner_scoped_relations(model, document)

    model.setdefault("summary", {})["canonical_properties"] = len(model["canonical_property_records"])
    model.setdefault("summary", {})["property_surfaces"] = visible_property_count
    model.setdefault("summary", {})["unread_properties"] = unread_property_count
    model.setdefault("projection_policy", {})[
        "package_local_dr_semantics_are_projection_gate"
    ] = True
    model.setdefault("projection_policy", {})[
        "authoring_catalog_is_package_derived"
    ] = True
    model.setdefault("projection_policy", {})[
        "canonical_property_records_are_owner_scoped"
    ] = True
    model.setdefault("projection_policy", {})[
        "canonical_non_link_event_function_properties_are_generic_surfaces"
    ] = True
    model.setdefault("projection_policy", {})[
        "nodetype_reads_control_default_property_projection"
    ] = True
    return model
