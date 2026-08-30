from __future__ import annotations

from typing import Any


EVENT_DEPENDENCY_LINK_TYPES = {
    "event_read",
    "event_input",
    "event_output",
    "event_effect",
    "event_cause",
    "event_condition",
}


def _canonical_owner_index(entities: list[dict[str, Any]]) -> dict[str, str]:
    owners: dict[str, str] = {}
    for entity in entities:
        entity_id = entity["id"]
        owners[entity_id] = entity_id
        for prop in entity["properties"]:
            owners[prop["id"]] = entity_id
    return owners


def evaluate_derived_dependencies(workspace: dict[str, Any]) -> list[dict[str, Any]]:
    """Derive read-only Entity dependencies from canonical cross-owner Event use.

    The returned records are transient evaluation/projection records. They are not
    canonical Properties and MUST NOT be persisted into Workspace.entities.
    """
    entities = workspace["entities"]
    owners = _canonical_owner_index(entities)
    grouped: dict[tuple[str, str], list[str]] = {}

    for entity in entities:
        for prop in entity["properties"]:
            if prop.get("property_type_ref") != "link":
                continue
            value = prop.get("value") or {}
            if value.get("link_type_ref") not in EVENT_DEPENDENCY_LINK_TYPES:
                continue
            parent_owner = owners.get(value.get("parent_ref"))
            child_owner = owners.get(value.get("child_ref"))
            if parent_owner is None or child_owner is None or parent_owner == child_owner:
                continue
            grouped.setdefault((parent_owner, child_owner), []).append(prop["id"])

    result: list[dict[str, Any]] = []
    for (dependency_target, dependent), causes in sorted(grouped.items()):
        result.append({
            "id": f"DERIVED_DEPENDENCY__{dependency_target}__{dependent}",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_DEPENDENCY",
            "derived": True,
            "locked": True,
            "cause_property_ids": sorted(causes),
            "value": {
                "link_type_ref": "dependency",
                "parent_ref": dependency_target,
                "child_ref": dependent,
                "properties": {},
            },
        })
    return result
