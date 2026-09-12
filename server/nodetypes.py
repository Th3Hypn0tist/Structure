from __future__ import annotations

import copy
from typing import Any


# Transitional implementation catalog. Canonical NodeType authority is the
# CW_NODETYPES registry selected by the model's pinned specification closure.
DEFAULT_NODE_TYPES: list[dict[str, Any]] = [
    {"id": "generic", "name": "Generic", "required_property_types": [], "owned_property_types": []},
    {"id": "abs", "name": "Abstraction", "required_property_types": [], "owned_property_types": ["event", "effect", "data", "function"]},
    {"id": "code", "name": "Code", "required_property_types": [], "owned_property_types": ["event", "effect", "data", "function"]},
    {"id": "system", "name": "System", "required_property_types": [], "owned_property_types": ["event", "effect", "data", "function"]},
    {"id": "component", "name": "Component", "required_property_types": [], "owned_property_types": ["event", "effect", "data", "function"]},
    {"id": "static_file", "name": "Static File", "required_property_types": ["data"], "owned_property_types": ["data"]},
    {"id": "database", "name": "Database", "required_property_types": ["data"], "owned_property_types": ["data", "function", "event"]},
    {"id": "api", "name": "API", "required_property_types": ["function"], "owned_property_types": ["function", "data", "event"]},
    {"id": "stream_source", "name": "Stream Source", "required_property_types": ["data"], "owned_property_types": ["data", "event"]},
    {"id": "derived_output", "name": "Derived Output", "required_property_types": ["data"], "owned_property_types": ["data"]},
]

_NODETYPE_REQUIRED_FIELDS = {
    "id",
    "name",
    "required_property_types",
    "owned_property_types",
}
_NODETYPE_OPTIONAL_FIELDS = {
    "extends",
    "property_cardinality",
    "required_links",
    "description",
    "constraints",
}
_REQUIRED_LINK_FIELDS = {"id", "link_type_ref", "self_role", "min"}
_REQUIRED_LINK_OPTIONAL_FIELDS = {"max", "other_endpoint", "description"}
_OTHER_ENDPOINT_FIELDS = {"entity_nodetype_ref", "property_type_ref"}
_CARDINALITY_FIELDS = {"min", "max"}


def _require_string_list(node_type_id: str, field: str, value: Any) -> list[str]:
    if not isinstance(value, list):
        raise ValueError(f"NodeType {node_type_id}.{field} must be an array")
    if any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"NodeType {node_type_id}.{field} must contain non-empty strings")
    if len(set(value)) != len(value):
        raise ValueError(f"NodeType {node_type_id}.{field} must not contain duplicate refs")
    return value


def _require_non_negative_int(value: Any, context: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise ValueError(f"{context} must be a non-negative integer")
    return value


def _validate_property_cardinality(node_type_id: str, value: Any) -> None:
    if value is None:
        return
    if not isinstance(value, dict):
        raise ValueError(f"NodeType {node_type_id}.property_cardinality must be an object")
    for property_type_ref, constraint in value.items():
        if not isinstance(property_type_ref, str) or not property_type_ref:
            raise ValueError(f"NodeType {node_type_id}.property_cardinality keys must be non-empty strings")
        if not isinstance(constraint, dict) or not constraint:
            raise ValueError(
                f"NodeType {node_type_id}.property_cardinality.{property_type_ref} must be a non-empty object"
            )
        extra = set(constraint) - _CARDINALITY_FIELDS
        if extra:
            raise ValueError(
                f"NodeType {node_type_id}.property_cardinality.{property_type_ref} has unsupported fields: {sorted(extra)}"
            )
        minimum = _require_non_negative_int(
            constraint.get("min", 0),
            f"NodeType {node_type_id}.property_cardinality.{property_type_ref}.min",
        )
        maximum = constraint.get("max")
        if maximum is not None:
            maximum = _require_non_negative_int(
                maximum,
                f"NodeType {node_type_id}.property_cardinality.{property_type_ref}.max",
            )
            if maximum < minimum:
                raise ValueError(
                    f"NodeType {node_type_id}.property_cardinality.{property_type_ref}.max must be >= min"
                )


def _validate_required_links(node_type_id: str, value: Any) -> None:
    if value is None:
        return
    if not isinstance(value, list):
        raise ValueError(f"NodeType {node_type_id}.required_links must be an array")
    seen_ids: set[str] = set()
    for requirement in value:
        if not isinstance(requirement, dict):
            raise ValueError(f"NodeType {node_type_id}.required_links entries must be objects")
        missing = _REQUIRED_LINK_FIELDS - set(requirement)
        if missing:
            raise ValueError(
                f"NodeType {node_type_id}.required_links entry missing fields: {sorted(missing)}"
            )
        extra = set(requirement) - _REQUIRED_LINK_FIELDS - _REQUIRED_LINK_OPTIONAL_FIELDS
        if extra:
            raise ValueError(
                f"NodeType {node_type_id}.required_links has unsupported fields: {sorted(extra)}"
            )

        requirement_id = requirement["id"]
        if not isinstance(requirement_id, str) or not requirement_id:
            raise ValueError(f"NodeType {node_type_id}.required_links id must be a non-empty string")
        if requirement_id in seen_ids:
            raise ValueError(
                f"NodeType {node_type_id} has duplicate required_link id: {requirement_id}"
            )
        seen_ids.add(requirement_id)

        for field in ("link_type_ref", "self_role"):
            field_value = requirement[field]
            if not isinstance(field_value, str) or not field_value:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {requirement_id}.{field} must be a non-empty string"
                )

        minimum = _require_non_negative_int(
            requirement["min"],
            f"NodeType {node_type_id}.required_links {requirement_id}.min",
        )
        maximum = requirement.get("max")
        if maximum is not None:
            maximum = _require_non_negative_int(
                maximum,
                f"NodeType {node_type_id}.required_links {requirement_id}.max",
            )
            if maximum < minimum:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {requirement_id}.max must be >= min"
                )

        other_endpoint = requirement.get("other_endpoint")
        if other_endpoint is not None:
            if not isinstance(other_endpoint, dict) or not other_endpoint:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {requirement_id}.other_endpoint must be a non-empty object"
                )
            extra_endpoint = set(other_endpoint) - _OTHER_ENDPOINT_FIELDS
            if extra_endpoint:
                raise ValueError(
                    f"NodeType {node_type_id}.required_links {requirement_id}.other_endpoint has unsupported fields: {sorted(extra_endpoint)}"
                )
            for field, field_value in other_endpoint.items():
                if not isinstance(field_value, str) or not field_value:
                    raise ValueError(
                        f"NodeType {node_type_id}.required_links {requirement_id}.other_endpoint.{field} must be a non-empty string"
                    )

        description = requirement.get("description")
        if description is not None and (not isinstance(description, str) or not description.strip()):
            raise ValueError(
                f"NodeType {node_type_id}.required_links {requirement_id}.description must be a non-empty string"
            )


def _validate_inheritance(index: dict[str, dict[str, Any]]) -> None:
    for node_type_id, node_type in index.items():
        parents = node_type.get("extends", [])
        for parent_ref in parents:
            if parent_ref not in index:
                raise ValueError(f"NodeType {node_type_id}.extends does not resolve: {parent_ref}")

    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(node_type_id: str) -> None:
        if node_type_id in visited:
            return
        if node_type_id in visiting:
            raise ValueError(f"NodeType inheritance cycle includes: {node_type_id}")
        visiting.add(node_type_id)
        for parent_ref in index[node_type_id].get("extends", []):
            visit(parent_ref)
        visiting.remove(node_type_id)
        visited.add(node_type_id)

    for node_type_id in index:
        visit(node_type_id)


def validate_node_types(node_types: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    if not isinstance(node_types, list):
        raise ValueError("NodeTypes registry must be an array")
    index: dict[str, dict[str, Any]] = {}
    for node_type in node_types:
        if not isinstance(node_type, dict):
            raise ValueError("each NodeType must be an object")
        missing = _NODETYPE_REQUIRED_FIELDS - set(node_type)
        if missing:
            raise ValueError(f"NodeType missing required fields: {sorted(missing)}")
        extra = set(node_type) - _NODETYPE_REQUIRED_FIELDS - _NODETYPE_OPTIONAL_FIELDS
        if extra:
            raise ValueError(f"NodeType {node_type.get('id')} has unsupported fields: {sorted(extra)}")
        node_type_id = node_type["id"]
        if not isinstance(node_type_id, str) or not node_type_id:
            raise ValueError("each NodeType requires non-empty id")
        if node_type_id in index:
            raise ValueError(f"duplicate NodeType id: {node_type_id}")
        if not isinstance(node_type["name"], str) or not node_type["name"].strip():
            raise ValueError(f"NodeType {node_type_id} requires non-empty name")
        _require_string_list(node_type_id, "required_property_types", node_type["required_property_types"])
        _require_string_list(node_type_id, "owned_property_types", node_type["owned_property_types"])
        parents = node_type.get("extends", [])
        _require_string_list(node_type_id, "extends", parents)
        _validate_property_cardinality(node_type_id, node_type.get("property_cardinality"))
        _validate_required_links(node_type_id, node_type.get("required_links"))
        constraints = node_type.get("constraints")
        if constraints is not None and not isinstance(constraints, dict):
            raise ValueError(f"NodeType {node_type_id}.constraints must be an object")
        description = node_type.get("description")
        if description is not None and not isinstance(description, str):
            raise ValueError(f"NodeType {node_type_id}.description must be a string")
        index[node_type_id] = copy.deepcopy(node_type)
    _validate_inheritance(index)
    return index


def node_type_lineage(
    node_type_id: str,
    index: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    if node_type_id not in index:
        raise ValueError(f"NodeType does not resolve: {node_type_id}")
    result: list[dict[str, Any]] = []
    emitted: set[str] = set()

    def emit(current: str) -> None:
        for parent_ref in index[current].get("extends", []):
            emit(parent_ref)
        if current not in emitted:
            emitted.add(current)
            result.append(index[current])

    emit(node_type_id)
    return result


def node_type_is_a(
    actual_ref: str,
    expected_ref: str,
    index: dict[str, dict[str, Any]],
) -> bool:
    return any(item["id"] == expected_ref for item in node_type_lineage(actual_ref, index))


def _effective_unique_strings(
    node_type_id: str,
    index: dict[str, dict[str, Any]],
    field: str,
) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for node_type in node_type_lineage(node_type_id, index):
        for item in node_type[field]:
            if item not in seen:
                seen.add(item)
                result.append(item)
    return result


def effective_required_property_types(
    node_type_id: str,
    index: dict[str, dict[str, Any]],
) -> list[str]:
    return _effective_unique_strings(node_type_id, index, "required_property_types")


def effective_owned_property_types(
    node_type_id: str,
    index: dict[str, dict[str, Any]],
) -> list[str]:
    return _effective_unique_strings(node_type_id, index, "owned_property_types")


def effective_property_cardinality(
    node_type_id: str,
    index: dict[str, dict[str, Any]],
) -> dict[str, dict[str, int]]:
    result: dict[str, dict[str, int]] = {}
    for node_type in node_type_lineage(node_type_id, index):
        for property_type_ref, declared in node_type.get("property_cardinality", {}).items():
            effective = result.setdefault(property_type_ref, {"min": 0})
            effective["min"] = max(effective.get("min", 0), declared.get("min", 0))
            if "max" in declared:
                if "max" not in effective:
                    effective["max"] = declared["max"]
                else:
                    effective["max"] = min(effective["max"], declared["max"])
            if "max" in effective and effective["max"] < effective["min"]:
                raise ValueError(
                    f"NodeType {node_type_id} has conflicting inherited property_cardinality for {property_type_ref}"
                )
    return result


def effective_required_links(
    node_type_id: str,
    index: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    by_id: dict[str, dict[str, Any]] = {}
    order: list[str] = []
    for node_type in node_type_lineage(node_type_id, index):
        for requirement in node_type.get("required_links", []):
            requirement_id = requirement["id"]
            existing = by_id.get(requirement_id)
            if existing is None:
                by_id[requirement_id] = copy.deepcopy(requirement)
                order.append(requirement_id)
            elif existing != requirement:
                raise ValueError(
                    f"NodeType {node_type_id} has conflicting inherited required_link id: {requirement_id}"
                )
    return [by_id[requirement_id] for requirement_id in order]
