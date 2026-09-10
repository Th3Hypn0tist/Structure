from __future__ import annotations

import copy
from typing import Any

from CIC import ingest_cw_files


_SEPARATE_RENDER_PATHS = frozenset({"link", "event", "function"})


def apply_canonical_property_surfaces(
    model: dict[str, Any],
    files: list[dict[str, str]],
) -> dict[str, Any]:
    """Attach generic canonical Property surfaces to projected Entity nodes.

    Link, Event and Function Properties already have dedicated Structure render
    paths. Every other Property type is projected generically from canonical
    fields only, so new Property types remain visible without a closed type list.
    """
    document = ingest_cw_files(files)
    entities = {
        entity.get("id"): entity
        for entity in document.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    }

    visible_property_count = 0
    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        entity_ref = node.get("canonical_ref")
        entity = entities.get(entity_ref)
        if entity is None:
            continue

        surfaces: list[dict[str, Any]] = []
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict):
                continue
            property_type_ref = prop.get("property_type_ref")
            if property_type_ref in _SEPARATE_RENDER_PATHS:
                continue
            property_ref = prop.get("id")
            if not isinstance(property_ref, str) or not property_ref:
                continue
            name = prop.get("name")
            label = name.strip() if isinstance(name, str) and name.strip() else property_ref
            surfaces.append({
                "property_ref": property_ref,
                "id": property_ref,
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
        visible_property_count += len(surfaces)

    model.setdefault("summary", {})["property_surfaces"] = visible_property_count
    model.setdefault("projection_policy", {})[
        "canonical_non_link_event_function_properties_are_generic_surfaces"
    ] = True
    return model
