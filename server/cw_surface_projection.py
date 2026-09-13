from __future__ import annotations

import copy
from typing import Any

from server.cw_package_reader import read_cw_input


_SEPARATE_RENDER_PATHS = frozenset({"link", "event", "function"})


def apply_canonical_property_surfaces(
    model: dict[str, Any],
    files: list[dict[str, str]],
) -> dict[str, Any]:
    """Attach generic canonical Property surfaces to projected Entity nodes.

    Package-local NodeType effective reads select the default visible Property
    surfaces. They never whitelist canonical Properties: unread Properties remain
    canonical and are preserved in cw_property_refs/unread_property_refs.

    Link, Event and Function Properties have dedicated Structure render paths.
    Legacy CW inputs without a package Format retain the old show-all behavior.
    """
    resolved = read_cw_input(files)
    document = resolved["document"]
    package = resolved["package"]
    entities = {
        entity.get("id"): entity
        for entity in document.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    }

    visible_property_count = 0
    unread_property_count = 0
    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        entity_ref = node.get("canonical_ref")
        entity = entities.get(entity_ref)
        if entity is None:
            continue

        readable_types: set[str] | None = None
        if package is not None:
            type_ref = package["entity_nodetypes"].get(entity_ref)
            node_type = package["nodetypes"].get(type_ref)
            readable_types = set(node_type.get("effective_reads", [])) if isinstance(node_type, dict) else set()

        surfaces: list[dict[str, Any]] = []
        unread_refs: list[str] = []
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict):
                continue
            property_ref = prop.get("id")
            if not isinstance(property_ref, str) or not property_ref:
                continue
            property_type_ref = prop.get("property_type_ref")
            if readable_types is not None and property_type_ref not in readable_types:
                unread_refs.append(property_ref)
                continue
            if property_type_ref in _SEPARATE_RENDER_PATHS:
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
        node["unread_property_refs"] = unread_refs
        visible_property_count += len(surfaces)
        unread_property_count += len(unread_refs)

    model.setdefault("summary", {})["property_surfaces"] = visible_property_count
    model.setdefault("summary", {})["unread_properties"] = unread_property_count
    model.setdefault("projection_policy", {})[
        "canonical_non_link_event_function_properties_are_generic_surfaces"
    ] = True
    model.setdefault("projection_policy", {})[
        "nodetype_reads_control_default_property_projection"
    ] = package is not None
    return model
