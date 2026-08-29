from __future__ import annotations

from typing import Any


DEFAULT_NODE_TYPES: list[dict[str, Any]] = [
    {"id": "generic", "name": "Generic", "required_property_types": [], "owned_property_types": []},
    {"id": "system", "name": "System", "required_property_types": [], "owned_property_types": ["event", "effect", "data", "function"]},
    {"id": "component", "name": "Component", "required_property_types": [], "owned_property_types": ["event", "effect", "data", "function"]},
    {"id": "static_file", "name": "Static File", "required_property_types": ["data"], "owned_property_types": ["data"]},
    {"id": "database", "name": "Database", "required_property_types": ["data"], "owned_property_types": ["data", "function", "event"]},
    {"id": "api", "name": "API", "required_property_types": ["function"], "owned_property_types": ["function", "data", "event"]},
    {"id": "stream_source", "name": "Stream Source", "required_property_types": ["data"], "owned_property_types": ["data", "event"]},
    {"id": "derived_output", "name": "Derived Output", "required_property_types": ["data"], "owned_property_types": ["data"]},
    {"id": "input", "name": "Input", "required_property_types": [], "owned_property_types": []},
    {"id": "output", "name": "Output", "required_property_types": [], "owned_property_types": []},
]


def _validate_string_list(node_type_id: str, field: str, value: Any) -> None:
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"NodeType {node_type_id}.{field} must be an array of strings")


def _validate_required_links(node_type_id: str, required_links: Any) -> None:
    if required_links is None:
        return
    if not isinstance(required_links, list):
        raise ValueError(f"NodeType {node_type_id}.required_links must be an array")

    seen_ids: set[str] = set()
    for required_link in required_links:
        if not isinstance(required_link, dict):
            raise ValueError(f"NodeType {node_type_id}.required_links entries must be objects")

        allowed = {"id", "link_type_ref", "self_role", "min", "max", "other_endpoint", "description"}
        extra = set(required_link) - allowed
        if extra:
            raise ValueError(
                f"NodeType {node_type_id}.required_links has unsupported fields: {sorted(extra)}"
            )

        required_link_id = required_link.get("id")
        if not isinstance(required_link_id, str) or not required_link_id:
            raise ValueError(f"NodeType {node_type_id}.required_links entry requires non-empty id")
        if required_link_id in seen_ids:
            raise ValueError(f"NodeType {node_type_id} has duplicate required_link id: {required_link_id}")
        seen_ids.add(required_link_id)

        for field in ("link_type_ref", "self_role"):
            value = required_link.get(field)
            if not isinstance(value, str) or not value:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {required_link_id}.{field} must be non-empty string"
                )

        minimum = required_link.get("min")
        if not isinstance(minimum, int) or isinstance(minimum, bool) or minimum < 0:
            raise ValueError(
                f"NodeType {node_type_id}.required_links {required_link_id}.min must be a non-negative integer"
            )

        maximum = required_link.get("max")
        if maximum is not None:
            if not isinstance(maximum, int) or isinstance(maximum, bool) or maximum < minimum:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {required_link_id}.max must be an integer >= min"
                )

        other_endpoint = required_link.get("other_endpoint")
        if other_endpoint is not None:
            if not isinstance(other_endpoint, dict):
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {required_link_id}.other_endpoint must be an object"
                )
            allowed_endpoint = {"entity_nodetype_ref", "property_type_ref"}
            extra_endpoint = set(other_endpoint) - allowed_endpoint
            if extra_endpoint:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {required_link_id}.other_endpoint has unsupported fields: {sorted(extra_endpoint)}"
                )
            if not other_endpoint:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {required_link_id}.other_endpoint must constrain at least one endpoint field"
                )
            for field, value in other_endpoint.items():
                if not isinstance(value, str) or not value:
                    raise ValueError(
                        f"NodeType {node_type_id}.required_links {required_link_id}.other_endpoint.{field} must be non-empty string"
                    )

        description = required_link.get("description")
        if description is not None and (not isinstance(description, str) or not description.strip()):
            raise ValueError(
                f"NodeType {node_type_id}.required_links {required_link_id}.description must be non-empty string when present"
            )


def validate_node_types(node_types: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for node_type in node_types:
        if not isinstance(node_type, dict):
            raise ValueError("each NodeType must be an object")
        node_type_id = node_type.get("id")
        name = node_type.get("name")
        if not isinstance(node_type_id, str) or not node_type_id:
            raise ValueError("each NodeType requires non-empty id")
        if node_type_id in index:
            raise ValueError(f"duplicate NodeType id: {node_type_id}")
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"NodeType {node_type_id} requires non-empty name")
        for field in ("required_property_types", "owned_property_types"):
            _validate_string_list(node_type_id, field, node_type.get(field))
        _validate_required_links(node_type_id, node_type.get("required_links"))
        index[node_type_id] = node_type
    return index
