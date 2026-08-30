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
    {"id": "binding", "name": "Binding", "required_property_types": [], "owned_property_types": []},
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


def _validate_inheritance(index: dict[str, dict[str, Any]]) -> None:
    for node_type_id, node_type in index.items():
        parent = node_type.get("extends")
        if parent is not None:
            if not isinstance(parent, str) or not parent:
                raise ValueError(f"NodeType {node_type_id}.extends must be a non-empty NodeType ref")
            if parent not in index:
                raise ValueError(f"NodeType {node_type_id}.extends does not resolve: {parent}")

    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(node_type_id: str) -> None:
        if node_type_id in visited:
            return
        if node_type_id in visiting:
            raise ValueError(f"NodeType inheritance cycle includes: {node_type_id}")
        visiting.add(node_type_id)
        parent = index[node_type_id].get("extends")
        if parent is not None:
            visit(parent)
        visiting.remove(node_type_id)
        visited.add(node_type_id)

    for node_type_id in index:
        visit(node_type_id)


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
        description = node_type.get("description")
        if description is not None and not isinstance(description, str):
            raise ValueError(f"NodeType {node_type_id}.description must be a string")
        index[node_type_id] = node_type
    _validate_inheritance(index)
    return index


def node_type_lineage(node_type_id: str, index: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    if node_type_id not in index:
        raise ValueError(f"NodeType does not resolve: {node_type_id}")
    lineage: list[dict[str, Any]] = []
    current: str | None = node_type_id
    while current is not None:
        node_type = index[current]
        lineage.append(node_type)
        current = node_type.get("extends")
    lineage.reverse()
    return lineage


def effective_required_property_types(node_type_id: str, index: dict[str, dict[str, Any]]) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for node_type in node_type_lineage(node_type_id, index):
        for property_type in node_type["required_property_types"]:
            if property_type not in seen:
                seen.add(property_type)
                result.append(property_type)
    return result


def effective_required_links(node_type_id: str, index: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    by_id: dict[str, dict[str, Any]] = {}
    order: list[str] = []
    for node_type in node_type_lineage(node_type_id, index):
        for required_link in node_type.get("required_links", []):
            required_link_id = required_link["id"]
            if required_link_id not in by_id:
                order.append(required_link_id)
            by_id[required_link_id] = required_link
    return [by_id[required_link_id] for required_link_id in order]
