from __future__ import annotations

import copy
from typing import Any


class CWRelationProjectionError(ValueError):
    pass


def _model_index(document: dict[str, Any]) -> tuple[set[str], dict[str, set[str]]]:
    entity_ids: set[str] = set()
    properties_by_entity: dict[str, set[str]] = {}
    for entity in document.get("entities", []):
        if not isinstance(entity, dict):
            continue
        entity_ref = entity.get("id")
        if not isinstance(entity_ref, str) or not entity_ref:
            continue
        entity_ids.add(entity_ref)
        properties_by_entity[entity_ref] = {
            prop["id"]
            for prop in entity.get("properties", [])
            if isinstance(prop, dict) and isinstance(prop.get("id"), str) and prop["id"]
        }
    return entity_ids, properties_by_entity


def _endpoint_record(
    *,
    link_owner_entity_ref: str,
    value: Any,
    entity_ids: set[str],
    properties_by_entity: dict[str, set[str]],
) -> dict[str, Any]:
    if isinstance(value, dict):
        entity_ref = value.get("entity_ref")
        property_ref = value.get("property_ref")
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWRelationProjectionError("structured Property endpoint requires entity_ref")
        if not isinstance(property_ref, str) or not property_ref:
            raise CWRelationProjectionError("structured Property endpoint requires property_ref")
        if entity_ref not in entity_ids or property_ref not in properties_by_entity.get(entity_ref, set()):
            raise CWRelationProjectionError(f"structured Property endpoint is unresolved: {entity_ref}/{property_ref}")
        return {"kind": "property", "entity_ref": entity_ref, "property_id": property_ref}

    if not isinstance(value, str) or not value:
        raise CWRelationProjectionError("Link endpoint must be a non-empty string or Property address")

    is_local_property = value in properties_by_entity.get(link_owner_entity_ref, set())
    is_entity = value in entity_ids
    if is_local_property and is_entity:
        raise CWRelationProjectionError(
            f"ambiguous bare Link endpoint in {link_owner_entity_ref}: {value}"
        )
    if is_local_property:
        return {"kind": "property", "entity_ref": link_owner_entity_ref, "property_id": value}
    if is_entity:
        return {"kind": "entity", "entity_ref": value, "property_id": None}
    raise CWRelationProjectionError(
        f"bare Link endpoint resolves neither owner-local Property nor Entity: {link_owner_entity_ref}/{value}"
    )


def canonical_relation_records(document: dict[str, Any]) -> list[dict[str, Any]]:
    """Build transient owner-scoped relation IR from canonical Link Properties.

    Bare endpoint strings are resolved only against the declaring Link owner's
    Property scope or the model-global Entity namespace. No Model-wide Property
    lookup exists. Structured {entity_ref, property_ref} endpoints remain explicit.
    """
    entity_ids, properties_by_entity = _model_index(document)
    records: list[dict[str, Any]] = []
    for entity in document.get("entities", []):
        if not isinstance(entity, dict):
            continue
        owner_ref = entity.get("id")
        if not isinstance(owner_ref, str) or not owner_ref:
            continue
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict) or prop.get("property_type_ref") != "link":
                continue
            property_id = prop.get("id")
            value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
            link_type_ref = value.get("link_type_ref")
            if not isinstance(property_id, str) or not property_id:
                continue
            if not isinstance(link_type_ref, str) or not link_type_ref:
                continue
            records.append({
                "property_id": property_id,
                "property_type_ref": "link",
                "ruleset_ref": prop.get("ruleset_ref"),
                "status": prop.get("status"),
                "link_type_ref": link_type_ref,
                "parent_endpoint": _endpoint_record(
                    link_owner_entity_ref=owner_ref,
                    value=value.get("parent_ref"),
                    entity_ids=entity_ids,
                    properties_by_entity=properties_by_entity,
                ),
                "child_endpoint": _endpoint_record(
                    link_owner_entity_ref=owner_ref,
                    value=value.get("child_ref"),
                    entity_ids=entity_ids,
                    properties_by_entity=properties_by_entity,
                ),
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


def _refresh_event_handlers(model: dict[str, Any], records: list[dict[str, Any]]) -> None:
    handlers: dict[tuple[str, str], list[str]] = {}
    for record in records:
        if record.get("link_type_ref") != "event_handler":
            continue
        parent = record.get("parent_endpoint") or {}
        child = record.get("child_endpoint") or {}
        if parent.get("kind") != "property" or child.get("kind") != "property":
            continue
        if parent.get("entity_ref") != child.get("entity_ref"):
            continue
        owner_ref = parent.get("entity_ref")
        event_id = parent.get("property_id")
        function_id = child.get("property_id")
        if all(isinstance(item, str) and item for item in (owner_ref, event_id, function_id)):
            handlers.setdefault((owner_ref, event_id), []).append(function_id)

    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        owner_ref = node.get("canonical_ref")
        if not isinstance(owner_ref, str):
            continue
        for surface in node.get("event_surfaces", []):
            if not isinstance(surface, dict):
                continue
            event_id = surface.get("event_property_id")
            if not isinstance(event_id, str):
                continue
            values = sorted(set(handlers.get((owner_ref, event_id), [])))
            surface["handler_function_ids"] = values
            surface["target_function_id"] = values[0] if len(values) == 1 else None


def apply_owner_scoped_relations(model: dict[str, Any], document: dict[str, Any]) -> dict[str, Any]:
    records = canonical_relation_records(document)
    model["canonical_relation_records"] = records
    model.setdefault("summary", {})["canonical_relations"] = len(records)
    model.setdefault("projection_policy", {})["relation_endpoints_are_owner_scoped"] = True
    model.setdefault("projection_policy", {})["bare_property_endpoint_model_wide_lookup"] = False
    _refresh_event_handlers(model, records)
    return model
