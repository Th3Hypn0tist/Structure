from __future__ import annotations

import copy
from typing import Any

from server.cw_package_reader import read_cw_input


def _rules(records: Any) -> list[dict[str, Any]]:
    if not isinstance(records, list):
        return []
    result: list[dict[str, Any]] = []
    for item in records:
        if not isinstance(item, dict):
            continue
        rule_id = item.get("id")
        property_type_ref = item.get("property_type_ref")
        if not isinstance(rule_id, str) or not rule_id:
            continue
        if not isinstance(property_type_ref, str) or not property_type_ref:
            continue
        result.append({
            "id": rule_id,
            "property_type_ref": property_type_ref,
            "link_type_ref": item.get("link_type_ref") if isinstance(item.get("link_type_ref"), str) else None,
            "parent_role": item.get("parent_role") if isinstance(item.get("parent_role"), str) else None,
            "child_role": item.get("child_role") if isinstance(item.get("child_role"), str) else None,
            "direction": item.get("direction") if isinstance(item.get("direction"), str) else None,
            # Preserve immutable mounted DR role semantics for all renderers.
            # A missing property_owner is deliberately not guessed from direction.
            "property_owner": item.get("property_owner") if isinstance(item.get("property_owner"), str) else None,
            "semantic_roles": copy.deepcopy(item.get("semantic_roles"))
            if isinstance(item.get("semantic_roles"), dict) else None,
            "required_fields": list(item.get("required_fields", [])) if isinstance(item.get("required_fields"), list) else [],
            "optional_fields": list(item.get("optional_fields", [])) if isinstance(item.get("optional_fields"), list) else [],
            "constraints": copy.deepcopy(item.get("constraints", [])) if isinstance(item.get("constraints"), list) else [],
            # Endpoint shape and mandatory value fields are pinned by the
            # mounted Dependency Rules, never inferred from UI link labels.
            "endpoint_constraints": copy.deepcopy(item.get("endpoint_constraints"))
            if isinstance(item.get("endpoint_constraints"), dict) else None,
            "value_schema": copy.deepcopy(item.get("value_schema"))
            if isinstance(item.get("value_schema"), dict) else None,
            # Event-condition UI metadata comes exclusively from the mounted
            # package Ruleset. Never rebuild modes or value types in the browser.
            "supported_condition_modes": copy.deepcopy(item.get("supported_condition_modes", []))
            if isinstance(item.get("supported_condition_modes"), list) else [],
            "mode_fields": copy.deepcopy(item.get("mode_fields", {}))
            if isinstance(item.get("mode_fields"), dict) else {},
            "expected_value_types": copy.deepcopy(item.get("expected_value_types", []))
            if isinstance(item.get("expected_value_types"), list) else [],
        })
    return sorted(result, key=lambda item: item["id"].lower())


def build_authoring_catalog(files: Any) -> dict[str, Any]:
    """Return authoring choices derived only from mounted package Format + Model.

    Property ids are local to their owner Entity. Catalog records therefore
    always carry owner_entity_ref + property_id as separate fields. Agreed local
    ids may be repeated across Entities and may be used by projections as roles.
    Link endpoint roles and directions are copied from the package-local DR so the
    browser does not maintain a parallel Link semantics registry.
    """
    resolved = read_cw_input(files)
    package = resolved["package"]
    document = resolved["document"]
    dr = package["dr"]

    property_rulesets = _rules(dr.get("property_rulesets"))
    link_rulesets = _rules(dr.get("link_rulesets"))
    entities = [
        {
            "ref": entity_ref,
            "entity_type_ref": package["entity_nodetypes"].get(entity_ref),
            "name": entity.get("name") if isinstance(entity.get("name"), str) else entity_ref,
        }
        for entity_ref, entity in package["entity_index"].items()
    ]
    properties = [
        {
            "owner_entity_ref": owner_ref,
            "property_id": property_id,
            "property_type_ref": prop.get("property_type_ref"),
        }
        for owner_ref, local_index in package["properties_by_entity"].items()
        for property_id, prop in local_index.items()
    ]

    return {
        "node_types": sorted(package["nodetypes"].keys(), key=str.lower),
        "property_rulesets": property_rulesets,
        "link_rulesets": link_rulesets,
        "link_types": sorted(
            [item for item in dr.get("link_types", []) if isinstance(item, str) and item],
            key=str.lower,
        ),
        "forbidden_link_types": sorted(
            [item for item in dr.get("forbidden_link_types", []) if isinstance(item, str) and item],
            key=str.lower,
        ),
        "entities": sorted(entities, key=lambda item: item["ref"].lower()),
        "properties": sorted(
            properties,
            key=lambda item: (item["owner_entity_ref"].lower(), item["property_id"].lower()),
        ),
        "format": {
            "cw_package_version": package["cw_format"].get("version"),
            "ccf_version": package["ccf"].get("version"),
            "dr_version": dr.get("version"),
        },
        "model_identity": document.get("identity", {}).get("id") if isinstance(document.get("identity"), dict) else None,
    }
