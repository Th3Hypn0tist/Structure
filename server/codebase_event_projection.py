from __future__ import annotations

from typing import Any


def _strip_event_only_fields(surface: dict[str, Any]) -> None:
    for field in ("event_id", "trigger_evidence", "target"):
        surface.pop(field, None)


def finalize_codebase_event_projection(model: dict[str, Any]) -> dict[str, Any]:
    """Finalize Event identity only after evidence-based behavior classification.

    Pre-classification function/method records are behavior evidence, not Events.
    This pass makes that boundary explicit and recalculates Event-only summary data.
    """
    if not isinstance(model, dict) or model.get("adapter") != "pure-codebase":
        return model

    event_descriptions = 0
    behavior_descriptions = 0
    for node in model.get("nodes", []):
        if not isinstance(node, dict) or node.get("source_kind") != "code_file":
            continue
        entity_ref = node.get("canonical_ref")
        if not isinstance(entity_ref, str) or not entity_ref:
            continue

        for surface in node.get("function_surfaces", []):
            if isinstance(surface, dict) and surface.get("description"):
                behavior_descriptions += 1

        for collection in ("function_surfaces", "callable_surfaces", "implementation_functions"):
            for surface in node.get(collection, []):
                if isinstance(surface, dict):
                    _strip_event_only_fields(surface)

        for event in node.get("event_surfaces", []):
            if not isinstance(event, dict):
                continue
            label = event.get("label")
            if not isinstance(label, str) or not label:
                continue
            event["event_id"] = f"EVENT::{entity_ref}::{label}"
            event["owner_entity_ref"] = entity_ref
            event["classification"] = "event"
            if event.get("description"):
                event_descriptions += 1

    summary = model.setdefault("summary", {})
    summary["event_descriptions"] = event_descriptions
    summary["behavior_descriptions"] = behavior_descriptions
    return model
