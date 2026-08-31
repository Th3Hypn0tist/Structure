from __future__ import annotations

from typing import Any

from server.nodetypes import validate_node_types


class SpecificationIntegrityError(ValueError):
    pass


def _index_rulesets(rulesets: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for ruleset in rulesets:
        if not isinstance(ruleset, dict):
            raise SpecificationIntegrityError("each Ruleset must be an object")
        ruleset_id = ruleset.get("id")
        if not isinstance(ruleset_id, str) or not ruleset_id:
            raise SpecificationIntegrityError("each Ruleset requires non-empty id")
        if ruleset_id in index:
            raise SpecificationIntegrityError(f"duplicate Ruleset id: {ruleset_id}")
        index[ruleset_id] = ruleset
    return index


def _link_rulesets_by_type(rulesets: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    result: dict[str, list[dict[str, Any]]] = {}
    for ruleset in rulesets:
        if ruleset.get("property_type_ref") != "link":
            continue
        link_type_ref = ruleset.get("link_type_ref")
        if not isinstance(link_type_ref, str) or not link_type_ref:
            raise SpecificationIntegrityError(
                f"Link Ruleset {ruleset.get('id')} requires non-empty link_type_ref"
            )
        result.setdefault(link_type_ref, []).append(ruleset)
    return result


def _property_types(rulesets: list[dict[str, Any]]) -> set[str]:
    result: set[str] = set()
    for ruleset in rulesets:
        property_type_ref = ruleset.get("property_type_ref")
        if not isinstance(property_type_ref, str) or not property_type_ref:
            raise SpecificationIntegrityError(
                f"Ruleset {ruleset.get('id')} requires non-empty property_type_ref"
            )
        result.add(property_type_ref)
    return result


def _validate_endpoint_constraint(
    constraint: str,
    *,
    node_type_index: dict[str, dict[str, Any]],
    property_types: set[str],
    context: str,
) -> None:
    if constraint.startswith("entity_nodetype:"):
        node_type_ref = constraint.split(":", 1)[1]
        if node_type_ref not in node_type_index:
            raise SpecificationIntegrityError(
                f"{context} endpoint NodeType does not resolve: {node_type_ref}"
            )
        return
    if constraint.startswith("property:"):
        property_type_ref = constraint.split(":", 1)[1]
        if property_type_ref not in property_types:
            raise SpecificationIntegrityError(
                f"{context} endpoint Property type does not resolve: {property_type_ref}"
            )
        return
    raise SpecificationIntegrityError(
        f"{context} has unsupported endpoint constraint: {constraint}"
    )


def validate_specification_integrity(
    node_types: list[dict[str, Any]],
    rulesets: list[dict[str, Any]],
) -> dict[str, Any]:
    """Validate cross-registry integrity before canonical model evaluation.

    This validates only structured mechanisms already represented in the
    registries. It does not infer semantics from prose and it does not replace
    version-scoped validation-contract dispatch.
    """
    try:
        node_type_index = validate_node_types(node_types)
    except ValueError as exc:
        raise SpecificationIntegrityError(str(exc)) from exc
    ruleset_index = _index_rulesets(rulesets)
    del ruleset_index  # identity uniqueness is the required result here
    property_types = _property_types(rulesets)
    link_by_type = _link_rulesets_by_type(rulesets)

    for node_type in node_types:
        node_type_id = node_type["id"]
        for field in ("required_property_types", "owned_property_types"):
            for property_type_ref in node_type[field]:
                if property_type_ref not in property_types:
                    raise SpecificationIntegrityError(
                        f"NodeType {node_type_id}.{field} Property type does not resolve: {property_type_ref}"
                    )

        for requirement in node_type.get("required_links", []):
            requirement_id = requirement["id"]
            matches = link_by_type.get(requirement["link_type_ref"], [])
            if len(matches) != 1:
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} link_type_ref must resolve exactly one Link Ruleset"
                )
            ruleset = matches[0]
            semantic_roles = ruleset.get("semantic_roles")
            if not isinstance(semantic_roles, dict):
                raise SpecificationIntegrityError(
                    f"Link Ruleset {ruleset['id']} requires semantic_roles"
                )
            if requirement["self_role"] not in semantic_roles.values():
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} self_role does not resolve in {ruleset['id']}"
                )
            other_endpoint = requirement.get("other_endpoint", {})
            entity_ref = other_endpoint.get("entity_nodetype_ref")
            if entity_ref is not None and entity_ref not in node_type_index:
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} endpoint NodeType does not resolve: {entity_ref}"
                )
            property_ref = other_endpoint.get("property_type_ref")
            if property_ref is not None and property_ref not in property_types:
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} endpoint Property type does not resolve: {property_ref}"
                )

    for ruleset in rulesets:
        if ruleset.get("property_type_ref") != "link":
            continue
        ruleset_id = ruleset["id"]
        semantic_roles = ruleset.get("semantic_roles")
        if not isinstance(semantic_roles, dict) or not semantic_roles:
            raise SpecificationIntegrityError(
                f"Link Ruleset {ruleset_id} requires semantic_roles"
            )
        role_names = set(semantic_roles.values())
        if any(not isinstance(role, str) or not role for role in role_names):
            raise SpecificationIntegrityError(
                f"Link Ruleset {ruleset_id} semantic_roles must be non-empty strings"
            )

        property_owner = ruleset.get("property_owner")
        if property_owner is not None and property_owner not in role_names:
            raise SpecificationIntegrityError(
                f"Link Ruleset {ruleset_id} property_owner does not resolve one of its semantic roles"
            )

        unresolved_impact = ruleset.get("unresolved_impact")
        if unresolved_impact is not None:
            if not isinstance(unresolved_impact, dict):
                raise SpecificationIntegrityError(
                    f"Link Ruleset {ruleset_id}.unresolved_impact must be an object"
                )
            for field in ("from_role", "to_role"):
                role = unresolved_impact.get(field)
                if role not in role_names:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.unresolved_impact.{field} does not resolve a semantic role"
                    )

        derivation = ruleset.get("dependency_derivation")
        if derivation is not None:
            if not isinstance(derivation, dict):
                raise SpecificationIntegrityError(
                    f"Link Ruleset {ruleset_id}.dependency_derivation must be an object"
                )
            for field in ("used_role", "consumer_role"):
                role = derivation.get(field)
                if role is not None and role not in role_names:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.dependency_derivation.{field} does not resolve a semantic role"
                    )

        endpoint_constraints = ruleset.get("endpoint_constraints")
        if endpoint_constraints is not None:
            if not isinstance(endpoint_constraints, dict):
                raise SpecificationIntegrityError(
                    f"Link Ruleset {ruleset_id}.endpoint_constraints must be an object"
                )
            for endpoint_field, constraints in endpoint_constraints.items():
                if endpoint_field not in semantic_roles:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.endpoint_constraints field is not an endpoint role field: {endpoint_field}"
                    )
                if not isinstance(constraints, list) or not constraints:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.endpoint_constraints.{endpoint_field} must be a non-empty array"
                    )
                for constraint in constraints:
                    if not isinstance(constraint, str) or not constraint:
                        raise SpecificationIntegrityError(
                            f"Link Ruleset {ruleset_id}.endpoint_constraints.{endpoint_field} must contain strings"
                        )
                    _validate_endpoint_constraint(
                        constraint,
                        node_type_index=node_type_index,
                        property_types=property_types,
                        context=f"Link Ruleset {ruleset_id}.{endpoint_field}",
                    )

    return {
        "node_types": node_type_index,
        "link_rulesets_by_type": link_by_type,
        "property_types": property_types,
    }
