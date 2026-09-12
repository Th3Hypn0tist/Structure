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


def _event(prop_id: str, event_type_ref: str) -> dict[str, Any]:
    return _property(prop_id, "event", "RULESET_EVENT", {"event_type_ref": event_type_ref, "properties": {}})


def _effect(prop_id: str, effect_type_ref: str) -> dict[str, Any]:
    return _property(prop_id, "effect", "RULESET_EFFECT", {"effect_type_ref": effect_type_ref, "properties": {}})


def _data(prop_id: str, data_type_ref: str) -> dict[str, Any]:
    return _property(prop_id, "data", "RULESET_DATA", {"data_type_ref": data_type_ref, "value": None, "properties": {}})


def _function(
    prop_id: str,
    function_type_ref: str,
    *,
    input_refs: list[str] | None = None,
    output_refs: list[str] | None = None,
) -> dict[str, Any]:
    value: dict[str, Any] = {
        "function_type_ref": function_type_ref,
        "properties": {
            "name": function_type_ref,
            "qualified_name": prop_id,
        },
    }
    if input_refs is not None:
        value["input_refs"] = list(input_refs)
    if output_refs is not None:
        value["output_refs"] = list(output_refs)
    return _property(prop_id, "function", "RULESET_FUNCTION", value)


def _link(prop_id: str, ruleset_ref: str, link_type_ref: str, parent_ref: str, child_ref: str) -> dict[str, Any]:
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


def _function_call(
    prop_id: str,
    parent_ref: str,
    child_ref: str,
    *,
    input_refs: list[str],
    output_refs: list[str],
) -> dict[str, Any]:
    value = _link(
        prop_id,
        "RULESET_LINK_FUNCTION_CALL",
        "function_call",
        parent_ref,
        child_ref,
    )
    value["value"]["input_refs"] = list(input_refs)
    value["value"]["output_refs"] = list(output_refs)
    return value


def _entity(
    entity_id: str,
    name: str,
    entity_type_ref: str | None,
    position: list[float],
    properties: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return {
        "id": entity_id,
        "name": name,
        "entity_type_ref": entity_type_ref,
        "description": "",
        "status": "unlocked",
        "position": position,
        "contract": _contract(""),
        "properties": properties or [],
    }


# Starter scene mirrors CW/Examples/Ultralight_CMS_CW_Open_Page_v1.6.json.
# The runtime workspace still uses containment for the ABS visual grouping because
# its transitional ruleset registry does not yet host the open generic RULESET_LINK.
# Causality itself is canonical and explicit: Event -> handler/function calls ->
# Effect -> target. Dependency remains a separate structural truth.
STARTING_ENTITIES: list[dict[str, Any]] = [
    _entity(
        "#ABS:UltralightCMS",
        "Ultralight CMS",
        "abs",
        [0.0, 7.0, 0.0],
        [],
    ),
    _entity(
        "#FILE:content.json",
        "content.json",
        "code",
        [-5.0, 3.0, 0.0],
        [
            _data("DATA_CONTENT_DOCUMENT", "json_document"),
            _link("LINK_ABS_CONTENT", "RULESET_LINK_CONTAINMENT", "containment", "#ABS:UltralightCMS", "#FILE:content.json"),
        ],
    ),
    _entity(
        "#FILE:style.css",
        "style.css",
        "code",
        [5.0, 3.0, 0.0],
        [
            _data("DATA_STYLE_STYLESHEET", "css_stylesheet"),
            _link("LINK_ABS_STYLE", "RULESET_LINK_CONTAINMENT", "containment", "#ABS:UltralightCMS", "#FILE:style.css"),
        ],
    ),
    _entity(
        "#FILE:renderer.js",
        "renderer.js",
        "code",
        [0.0, -1.0, 0.0],
        [
            _data("DATA_READ_CONTENT", "loaded_content"),
            _data("DATA_READ_STYLE", "loaded_style"),
            _function("FUNCTION_READ_CONTENT", "read_content", input_refs=["DATA_CONTENT_DOCUMENT"], output_refs=["DATA_READ_CONTENT"]),
            _function("FUNCTION_READ_STYLE", "read_style", input_refs=["DATA_STYLE_STYLESHEET"], output_refs=["DATA_READ_STYLE"]),
            _function("FUNCTION_RENDER_PAGE", "render_page", input_refs=["DATA_PAGE_REQUEST"], output_refs=["DATA_INDEX_DOCUMENT"]),
            _effect("EFFECT_RENDER_PAGE", "render_page"),
            _link("LINK_ABS_RENDERER", "RULESET_LINK_CONTAINMENT", "containment", "#ABS:UltralightCMS", "#FILE:renderer.js"),
            _link("LINK_CONTENT_RENDERER_DEPENDENCY", "RULESET_LINK_DEPENDENCY", "dependency", "#FILE:content.json", "#FILE:renderer.js"),
            _link("LINK_STYLE_RENDERER_DEPENDENCY", "RULESET_LINK_DEPENDENCY", "dependency", "#FILE:style.css", "#FILE:renderer.js"),
            _function_call(
                "LINK_RENDER_PAGE_CALLS_READ_CONTENT",
                "FUNCTION_RENDER_PAGE",
                "FUNCTION_READ_CONTENT",
                input_refs=["DATA_CONTENT_DOCUMENT"],
                output_refs=["DATA_READ_CONTENT"],
            ),
            _function_call(
                "LINK_RENDER_PAGE_CALLS_READ_STYLE",
                "FUNCTION_RENDER_PAGE",
                "FUNCTION_READ_STYLE",
                input_refs=["DATA_STYLE_STYLESHEET"],
                output_refs=["DATA_READ_STYLE"],
            ),
            _link("LINK_RENDER_EFFECT_TO_INDEX_DOCUMENT", "RULESET_LINK_EFFECT_TARGET", "effect_target", "EFFECT_RENDER_PAGE", "DATA_INDEX_DOCUMENT"),
        ],
    ),
    _entity(
        "#FILE:index.html",
        "index.html",
        "code",
        [0.0, -5.0, 0.0],
        [
            _data("DATA_PAGE_REQUEST", "page_request"),
            _data("DATA_INDEX_DOCUMENT", "html_document"),
            _event("EVENT_OPEN_PAGE", "open_page"),
            _function("FUNCTION_OPEN_PAGE", "open_page", input_refs=["DATA_PAGE_REQUEST"], output_refs=["DATA_INDEX_DOCUMENT"]),
            _link("LINK_ABS_INDEX", "RULESET_LINK_CONTAINMENT", "containment", "#ABS:UltralightCMS", "#FILE:index.html"),
            _link("LINK_INDEX_RENDERER_DEPENDENCY", "RULESET_LINK_DEPENDENCY", "dependency", "#FILE:renderer.js", "#FILE:index.html"),
            _link("LINK_PAGE_REQUEST_INPUT", "RULESET_LINK_EVENT_INPUT", "event_input", "DATA_PAGE_REQUEST", "EVENT_OPEN_PAGE"),
            _link("LINK_OPEN_PAGE_HANDLER", "RULESET_LINK_EVENT_HANDLER", "event_handler", "EVENT_OPEN_PAGE", "FUNCTION_OPEN_PAGE"),
            _function_call(
                "LINK_OPEN_PAGE_CALLS_RENDER_PAGE",
                "FUNCTION_OPEN_PAGE",
                "FUNCTION_RENDER_PAGE",
                input_refs=["DATA_PAGE_REQUEST"],
                output_refs=["DATA_INDEX_DOCUMENT"],
            ),
            _link("LINK_OPEN_PAGE_TO_RENDER_EFFECT", "RULESET_LINK_EVENT_EFFECT", "event_effect", "EVENT_OPEN_PAGE", "EFFECT_RENDER_PAGE"),
        ],
    ),
]


def starting_entities() -> list[dict[str, Any]]:
    return copy.deepcopy(STARTING_ENTITIES)
