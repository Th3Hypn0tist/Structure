from __future__ import annotations

from typing import Any

from server.nodetypes import node_type_is_a


class ReferenceResolutionError(ValueError):
    pass


class ReferenceCompatibilityError(ValueError):
    pass


def canonical_reference_index(entities: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for entity in entities:
        entity_id = entity.get("id")
        if not isinstance(entity_id, str) or not entity_id:
            raise ReferenceResolutionError("Entity requires canonical id before reference indexing")
        if entity_id in index:
            raise ReferenceResolutionError(f"duplicate canonical identity: {entity_id}")
        index[entity_id] = {"kind": "Entity", "object": entity, "owner": entity}
        for prop in entity.get("properties", []):
            prop_id = prop.get("id")
            if not isinstance(prop_id, str) or not prop_id:
                raise ReferenceResolutionError(f"Entity {entity_id} Property requires canonical id")
            if prop_id in index:
                raise ReferenceResolutionError(f"duplicate canonical identity: {prop_id}")
            index[prop_id] = {"kind": "Property", "object": prop, "owner": entity}
    return index


def resolve_reference(ref: Any, index: dict[str, dict[str, Any]], *, context: str) -> dict[str, Any]:
    if not isinstance(ref, str) or not ref:
        raise ReferenceResolutionError(f"{context} must be a non-empty canonical reference")
    resolved = index.get(ref)
    if resolved is None:
        raise ReferenceResolutionError(f"{context} does not resolve: {ref}")
    return resolved


def _matches_nodetype(
    entity: dict[str, Any],
    allowed: list[str],
    node_type_index: dict[str, dict[str, Any]],
    matching: str,
) -> bool:
    actual = entity.get("entity_type_ref")
    if not isinstance(actual, str) or actual not in node_type_index:
        return False
    if matching == "exact":
        return actual in allowed
    if matching == "exact_or_inherits_from":
        return any(
            expected in node_type_index and node_type_is_a(actual, expected, node_type_index)
            for expected in allowed
        )
    raise ReferenceCompatibilityError(f"unsupported nodetype_matching policy: {matching}")


def validate_resolved_reference_target(
    resolved: dict[str, Any],
    constraint: dict[str, Any],
    node_type_index: dict[str, dict[str, Any]],
    *,
    context: str,
) -> None:
    if not isinstance(constraint, dict):
        raise ReferenceCompatibilityError(f"{context} reference constraint must be an object")
    policy = constraint.get("policy")
    if policy == "broad_by_design":
        allowed_kinds = constraint.get("allowed_canonical_kinds")
        if allowed_kinds is not None:
            if not isinstance(allowed_kinds, list) or resolved["kind"] not in allowed_kinds:
                raise ReferenceCompatibilityError(
                    f"{context} resolves but canonical kind {resolved['kind']} is incompatible"
                )
        return
    if policy != "constrained":
        raise ReferenceCompatibilityError(
            f"{context} has no supported explicit compatibility policy: {policy!r}"
        )

    allowed_kinds = constraint.get("allowed_canonical_kinds")
    if not isinstance(allowed_kinds, list) or not allowed_kinds:
        raise ReferenceCompatibilityError(f"{context} constrained policy requires allowed_canonical_kinds")
    if resolved["kind"] not in allowed_kinds:
        raise ReferenceCompatibilityError(
            f"{context} resolves but canonical kind {resolved['kind']} is incompatible"
        )

    allowed_nodetypes = constraint.get("allowed_nodetype_refs")
    if allowed_nodetypes is not None:
        if resolved["kind"] != "Entity":
            raise ReferenceCompatibilityError(
                f"{context} NodeType constraints require an Entity target"
            )
        if not isinstance(allowed_nodetypes, list) or any(
            not isinstance(item, str) or not item for item in allowed_nodetypes
        ):
            raise ReferenceCompatibilityError(
                f"{context}.allowed_nodetype_refs must be an array of non-empty strings"
            )
        for node_type_ref in allowed_nodetypes:
            if node_type_ref not in node_type_index:
                raise ReferenceCompatibilityError(
                    f"{context} allowed NodeType does not resolve in pinned registry: {node_type_ref}"
                )
        matching = constraint.get("nodetype_matching", "exact")
        if not _matches_nodetype(
            resolved["object"],
            allowed_nodetypes,
            node_type_index,
            matching,
        ):
            raise ReferenceCompatibilityError(
                f"{context} resolves but target NodeType is incompatible"
            )

    property_refs_allowed = constraint.get("property_refs_allowed")
    if property_refs_allowed is False and resolved["kind"] == "Property":
        raise ReferenceCompatibilityError(f"{context} does not permit Property references")


def validate_property_reference_field(
    prop: dict[str, Any],
    ruleset: dict[str, Any],
    field: str,
    canonical_index: dict[str, dict[str, Any]],
    node_type_index: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    constraints = ruleset.get("reference_constraints")
    if not isinstance(constraints, dict) or field not in constraints:
        raise ReferenceCompatibilityError(
            f"Ruleset {ruleset.get('id')} reference-bearing field {field} lacks explicit compatibility policy"
        )
    value = prop.get("value")
    if not isinstance(value, dict):
        raise ReferenceResolutionError(f"Property {prop.get('id')} value must be an object")
    refs = value.get(field)
    if refs is None:
        return []
    if not isinstance(refs, list):
        raise ReferenceResolutionError(
            f"Property {prop.get('id')}.{field} must be an array of canonical references"
        )

    resolved: list[dict[str, Any]] = []
    for index, ref in enumerate(refs):
        context = f"Property {prop.get('id')}.{field}[{index}]"
        target = resolve_reference(ref, canonical_index, context=context)
        # Compatibility is intentionally a separate stage after successful resolution.
        validate_resolved_reference_target(
            target,
            constraints[field],
            node_type_index,
            context=context,
        )
        resolved.append(target)
    return resolved
