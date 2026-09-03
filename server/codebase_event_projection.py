from __future__ import annotations

import hashlib
from typing import Any


def _strip_event_only_fields(surface: dict[str, Any]) -> None:
    for field in ("event_id", "trigger_evidence", "target"):
        surface.pop(field, None)


def _function_ref(entity_ref: str, surface: dict[str, Any]) -> str:
    label = str(surface.get("label") or "UNRESOLVED")
    line = str(surface.get("line") or 0)
    digest = hashlib.sha256(f"{entity_ref}|{label}|{line}".encode("utf-8")).hexdigest()[:20]
    return f"FUNCTION::{entity_ref}::{digest}"


def finalize_codebase_event_projection(model: dict[str, Any]) -> dict[str, Any]:
    """Finalize Event identity only after evidence-based behavior classification.

    Pre-classification function/method records are behavior evidence, not Events.
    Every observed function surface receives a stable observed Function ref so
    runtime/view projection can address execution touches without inventing a
    canonical Entity or Event identity.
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

        function_ref_by_key: dict[tuple[str, int], str] = {}
        for surface in node.get("function_surfaces", []):
            if not isinstance(surface, dict):
                continue
            ref = _function_ref(entity_ref, surface)
            surface["function_ref"] = ref
            function_ref_by_key[(str(surface.get("label") or ""), int(surface.get("line") or 0))] = ref
            if surface.get("description"):
                behavior_descriptions += 1

        for collection in ("function_surfaces", "callable_surfaces", "implementation_functions"):
            for surface in node.get(collection, []):
                if not isinstance(surface, dict):
                    continue
                _strip_event_only_fields(surface)
                key = (str(surface.get("label") or ""), int(surface.get("line") or 0))
                surface["function_ref"] = function_ref_by_key.get(key) or _function_ref(entity_ref, surface)

        for event in node.get("event_surfaces", []):
            if not isinstance(event, dict):
                continue
            label = event.get("label")
            if not isinstance(label, str) or not label:
                continue
            event["event_id"] = f"EVENT::{entity_ref}::{label}"
            event["owner_entity_ref"] = entity_ref
            event["classification"] = "event"
            key = (label, int(event.get("line") or 0))
            event["function_ref"] = function_ref_by_key.get(key) or _function_ref(entity_ref, event)
            if event.get("description"):
                event_descriptions += 1

    summary = model.setdefault("summary", {})
    summary["event_descriptions"] = event_descriptions
    summary["behavior_descriptions"] = behavior_descriptions
    return model
