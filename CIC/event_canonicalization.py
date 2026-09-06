from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from CIC.event_mapping import EventMappingProposal


class EventCanonicalizationError(ValueError):
    pass


@dataclass(frozen=True)
class CanonicalEventProposal:
    owner_entity_ref: str
    event_property: dict[str, Any]
    handler_link_property: dict[str, Any]
    target_function_ref: str
    status: str = "PROPOSED"
    canonical_ready: bool = False
    canonical_semantic_authority: bool = False


def _safe_fragment(value: str) -> str:
    return (
        value.replace("::", "__")
        .replace("/", "_")
        .replace("\\", "_")
        .replace("<", "_")
        .replace(">", "_")
        .replace(" ", "_")
    )


def propose_canonical_event(mapping: EventMappingProposal) -> CanonicalEventProposal:
    """Build a CW-shaped Event + event_handler proposal without mutating CW.

    The proposal mirrors the locked CW orientation:

        Event Property --event_handler--> Function Property

    It is intentionally not canonical-ready. Event causality, effects, inputs,
    conditions and any other applicable obligations remain separate validation
    concerns and are never implied by the handler binding.
    """
    if not isinstance(mapping, EventMappingProposal):
        raise EventCanonicalizationError("canonical Event proposal requires EventMappingProposal")
    if mapping.status != "TARGET_VALIDATED":
        raise EventCanonicalizationError("Event mapping target must be validated before canonical proposal")
    if mapping.canonical_ready or mapping.canonical_semantic_authority:
        raise EventCanonicalizationError("Event mapping proposal must remain noncanonical evidence")

    owner_ref = mapping.owner_entity_ref
    function_ref = mapping.target_function_ref
    event_type_ref = mapping.event_type_ref
    trigger_rule_ref = mapping.trigger_rule_ref
    qualified_name = mapping.target_function_qualified_name

    for value, label in (
        (owner_ref, "owner_entity_ref"),
        (function_ref, "target_function_ref"),
        (event_type_ref, "event_type_ref"),
        (trigger_rule_ref, "trigger_rule_ref"),
        (qualified_name, "target_function_qualified_name"),
    ):
        if not isinstance(value, str) or not value:
            raise EventCanonicalizationError(f"Event canonicalization {label} missing")

    if not owner_ref.startswith("FILE::"):
        raise EventCanonicalizationError(f"Event owner must be FILE identity: {owner_ref}")

    event_id = f"EVENT::{owner_ref.removeprefix('FILE::')}::{qualified_name}::{trigger_rule_ref}"
    handler_id = f"LINK::EVENT_HANDLER::{_safe_fragment(event_id)}"

    event_property = {
        "id": event_id,
        "property_type_ref": "event",
        "ruleset_ref": "RULESET_EVENT",
        "status": "unlocked",
        "value": {
            "event_type_ref": event_type_ref,
            "properties": {
                "implementation_evidence_ref": mapping.proposal_id,
                "trigger_rule_ref": trigger_rule_ref,
                "target_function_qualified_name": qualified_name,
            },
        },
    }

    handler_link_property = {
        "id": handler_id,
        "property_type_ref": "link",
        "ruleset_ref": "RULESET_LINK_EVENT_HANDLER",
        "status": "unlocked",
        "value": {
            "link_type_ref": "event_handler",
            "parent_ref": event_id,
            "child_ref": function_ref,
            "properties": {
                "implementation_evidence_ref": mapping.proposal_id,
                "trigger_rule_ref": trigger_rule_ref,
            },
        },
    }

    return CanonicalEventProposal(
        owner_entity_ref=owner_ref,
        event_property=event_property,
        handler_link_property=handler_link_property,
        target_function_ref=function_ref,
    )
