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
]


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
            value = node_type.get(field)
            if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
                raise ValueError(f"NodeType {node_type_id}.{field} must be an array of strings")
        index[node_type_id] = node_type
    return index
