from __future__ import annotations

import copy
from typing import Any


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


def function_surfaces(entity: dict[str, Any], readable_types: set[str]) -> list[dict[str, Any]]:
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


def event_surfaces(entity: dict[str, Any], readable_types: set[str]) -> list[dict[str, Any]]:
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
