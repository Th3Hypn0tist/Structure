from __future__ import annotations

import copy
from typing import Any


def _contract(human: str) -> dict[str, Any]:
    return {
        "human": human,
        "human_revision": 1 if human else 0,
        "machine": {
            "status": "needs_generation" if human else "not_generated",
            "generated_from_human_revision": None,
            "data": None,
        },
    }


def _property(prop_id: str, property_type_ref: str, ruleset_ref: str, value: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": prop_id,
        "property_type_ref": property_type_ref,
        "ruleset_ref": ruleset_ref,
        "status": "unlocked",
        "value": value,
    }


def _type(prop_id: str, type_ref: str) -> dict[str, Any]:
    return _property(prop_id, "type", "RULESET_TYPE", {"type_ref": type_ref, "properties": {}})


def _event(prop_id: str, event_type_ref: str) -> dict[str, Any]:
    return _property(prop_id, "event", "RULESET_EVENT", {"event_type_ref": event_type_ref, "properties": {}})


def _effect(prop_id: str, effect_type_ref: str) -> dict[str, Any]:
    return _property(prop_id, "effect", "RULESET_EFFECT", {"effect_type_ref": effect_type_ref, "properties": {}})


def _link(
    prop_id: str,
    ruleset_ref: str,
    link_type_ref: str,
    parent_ref: str,
    child_ref: str,
) -> dict[str, Any]:
    return _property(
        prop_id,
        "link",
        ruleset_ref,
        {
            "link_type_ref": link_type_ref,
            "parent_ref": parent_ref,
            "child_ref": child_ref,
            "properties": {},
        },
    )


def _entity(
    entity_id: str,
    name: str,
    type_ref: str,
    position: list[float],
    properties: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    items = [_type(f"TYPE_{entity_id}", type_ref), *(properties or [])]
    return {
        "id": entity_id,
        "name": name,
        "description": "",
        "status": "unlocked",
        "position": position,
        "contract": _contract(""),
        "properties": items,
    }


STARTING_ENTITIES: list[dict[str, Any]] = [
    _entity(
        "CMS_ROOT",
        "Ultralight CMS",
        "system",
        [0.0, 4.0, 0.0],
        [
            _event("EVENT_CMS_GET_PAGE", "get_page"),
        ],
    ),
    _entity(
        "JSON_SOURCE",
        "JSON Source",
        "data_source",
        [-6.0, 0.0, 0.0],
        [
            _link(
                "LINK_CMS_JSON",
                "RULESET_LINK_CONTAINMENT",
                "containment",
                "CMS_ROOT",
                "JSON_SOURCE",
            ),
        ],
    ),
    _entity(
        "RENDERER",
        "Renderer",
        "component",
        [2.0, 0.0, 0.0],
        [
            _event("EVENT_RENDERER_GET_PAGE", "get_page"),
            _effect("EFFECT_RENDER_PAGE", "render_page"),
            _link(
                "LINK_CMS_RENDERER",
                "RULESET_LINK_CONTAINMENT",
                "containment",
                "CMS_ROOT",
                "RENDERER",
            ),
            _link(
                "LINK_JSON_RENDERER",
                "RULESET_LINK_DEPENDENCY",
                "dependency",
                "JSON_SOURCE",
                "RENDERER",
            ),
            _link(
                "LINK_CMS_GET_PAGE_TO_RENDERER_GET_PAGE",
                "RULESET_LINK_EVENT_CAUSE",
                "event_cause",
                "EVENT_CMS_GET_PAGE",
                "EVENT_RENDERER_GET_PAGE",
            ),
            _link(
                "LINK_JSON_TO_RENDERER_GET_PAGE",
                "RULESET_LINK_EVENT_READ",
                "event_read",
                "JSON_SOURCE",
                "EVENT_RENDERER_GET_PAGE",
            ),
            _link(
                "LINK_CSS_TO_RENDERER_GET_PAGE",
                "RULESET_LINK_EVENT_READ",
                "event_read",
                "CSS_TEMPLATE",
                "EVENT_RENDERER_GET_PAGE",
            ),
            _link(
                "LINK_RENDERER_GET_PAGE_TO_RENDER_PAGE",
                "RULESET_LINK_EVENT_EFFECT",
                "event_effect",
                "EVENT_RENDERER_GET_PAGE",
                "EFFECT_RENDER_PAGE",
            ),
            _link(
                "LINK_RENDER_PAGE_TO_HTML_OUTPUT",
                "RULESET_LINK_EFFECT_TARGET",
                "effect_target",
                "EFFECT_RENDER_PAGE",
                "HTML_OUTPUT",
            ),
        ],
    ),
    _entity(
        "CSS_TEMPLATE",
        "CSS Template",
        "presentation",
        [-2.0, 0.0, 0.0],
        [
            _link(
                "LINK_CMS_CSS",
                "RULESET_LINK_CONTAINMENT",
                "containment",
                "CMS_ROOT",
                "CSS_TEMPLATE",
            ),
            _link(
                "LINK_CSS_RENDERER",
                "RULESET_LINK_DEPENDENCY",
                "dependency",
                "CSS_TEMPLATE",
                "RENDERER",
            ),
        ],
    ),
    _entity(
        "HTML_OUTPUT",
        "HTML Output",
        "derived_output",
        [6.0, 0.0, 0.0],
        [
            _link(
                "LINK_CMS_OUTPUT",
                "RULESET_LINK_CONTAINMENT",
                "containment",
                "CMS_ROOT",
                "HTML_OUTPUT",
            ),
            _link(
                "LINK_RENDERER_OUTPUT",
                "RULESET_LINK_DEPENDENCY",
                "dependency",
                "RENDERER",
                "HTML_OUTPUT",
            ),
        ],
    ),
]


def starting_entities() -> list[dict[str, Any]]:
    return copy.deepcopy(STARTING_ENTITIES)
