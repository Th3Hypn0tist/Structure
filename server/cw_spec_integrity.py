from __future__ import annotations

from typing import Any

from server.cw_registry_adapter import (
    AdaptedNodeTypesRegistry,
    AdaptedRulesetsRegistry,
)
from server.nodetypes import validate_node_types
from server.spec_integrity import SpecificationIntegrityError


def _index_by_id(items: tuple[dict[str, Any], ...], context: str) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for item in items:
        item_id = item.get("id")
        if not isinstance(item_id, str) or not item_id:
            raise SpecificationIntegrityError(f"{context} entry requires non-empty id")
        if item_id in result:
            raise SpecificationIntegrityError(f"duplicate {context} id: {item_id}")
        result[item_id] = item
    return result


def _reference_fields(ruleset: dict[str, Any]) -> set[str]:
    schema = ruleset.get("value_schema")
    if not isinstance(schema, dict):
        return set()
    fields = schema.get("fields")
    if not isinstance(fields, dict):
        return set()
    return {
        field
        for field, field_type in fields.items()
        if isinstance(field_type, str)
        and ("canonical_ref" in field_type or "external_ref" in field_type)
    }


def _validate_reference_policies(
    property_rulesets: tuple[dict[str, Any], ...],
    node_type_index: dict[str, dict[str, Any]],
) -> None:
    for ruleset in property_rulesets:
        ruleset_id = ruleset["id"]
        reference_fields = _reference_fields(ruleset)
        if not reference_fields:
            continue
        constraints = ruleset.get("reference_constraints")
        if not isinstance(constraints, dict):
            raise SpecificationIntegrityError(
                f"Property Ruleset {ruleset_id} has reference-bearing fields without reference_constraints"
            )
        for field in reference_fields:
            constraint = constraints.get(field)
            if not isinstance(constraint, dict):
                raise SpecificationIntegrityError(
                    f"Property Ruleset {ruleset_id}.{field} lacks explicit reference compatibility policy"
                )
            policy = constraint.get("policy")
            if policy not in {"constrained", "broad_by_design"}:
                raise SpecificationIntegrityError(
                    f"Property Ruleset {ruleset_id}.{field} has unsupported reference policy: {policy!r}"
                )
            allowed = constraint.get("allowed_nodetype_refs")
            if allowed is not None:
                if not isinstance(allowed, list):
                    raise SpecificationIntegrityError(
                        f"Property Ruleset {ruleset_id}.{field}.allowed_nodetype_refs must be an array"
                    )
                for node_type_ref in allowed:
                    if node_type_ref not in node_type_index:
                        raise SpecificationIntegrityError(
                            f"Property Ruleset {ruleset_id}.{field} allowed NodeType does not resolve: {node_type_ref}"
                        )


def validate_cw_registry_integrity(
    nodetypes: AdaptedNodeTypesRegistry,
    rulesets: AdaptedRulesetsRegistry,
) -> dict[str, Any]:
    """Validate structured cross-references in the pinned 1.15.1/3.7.1 pair.

    The function operates on lossless adapter views. It does not reinterpret
    prose and does not downgrade final CW registries into Structure's older
    transitional runtime mapping.
    """
    try:
        node_type_index = validate_node_types(list(nodetypes.nodetypes))
    except ValueError as exc:
        raise SpecificationIntegrityError(str(exc)) from exc

    property_by_id = _index_by_id(rulesets.property_rulesets, "Property Ruleset")
    link_by_id = _index_by_id(rulesets.link_rulesets, "Link Ruleset")
    if set(property_by_id) & set(link_by_id):
        duplicate = sorted(set(property_by_id) & set(link_by_id))[0]
        raise SpecificationIntegrityError(f"Ruleset identity collision: {duplicate}")

    property_types: dict[str, list[dict[str, Any]]] = {}
    for ruleset in rulesets.property_rulesets:
        property_type_ref = ruleset.get("property_type_ref")
        if not isinstance(property_type_ref, str) or not property_type_ref:
            raise SpecificationIntegrityError(
                f"Property Ruleset {ruleset['id']} requires property_type_ref"
            )
        property_types.setdefault(property_type_ref, []).append(ruleset)
    for property_type_ref, matches in property_types.items():
        if len(matches) != 1:
            raise SpecificationIntegrityError(
                f"Property type {property_type_ref} must resolve exactly one Property Ruleset"
            )

    link_types: dict[str, list[dict[str, Any]]] = {}
    for ruleset in rulesets.link_rulesets:
        link_type_ref = ruleset.get("link_type_ref")
        if not isinstance(link_type_ref, str) or not link_type_ref:
            raise SpecificationIntegrityError(
                f"Link Ruleset {ruleset['id']} requires link_type_ref"
            )
        link_types.setdefault(link_type_ref, []).append(ruleset)
    for link_type_ref, matches in link_types.items():
        if len(matches) != 1:
            raise SpecificationIntegrityError(
                f"Link type {link_type_ref} must resolve exactly one Link Ruleset"
            )

    known_property_types = set(property_types) | {"link"}
    for node_type in nodetypes.nodetypes:
        node_type_id = node_type["id"]
        for field in ("required_property_types", "owned_property_types"):
            for property_type_ref in node_type[field]:
                if property_type_ref not in known_property_types:
                    raise SpecificationIntegrityError(
                        f"NodeType {node_type_id}.{field} Property type does not resolve: {property_type_ref}"
                    )
        for requirement in node_type.get("required_links", []):
            requirement_id = requirement["id"]
            matches = link_types.get(requirement["link_type_ref"], [])
            if len(matches) != 1:
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} link_type_ref must resolve exactly one Link Ruleset"
                )
            roles = matches[0].get("semantic_roles")
            if not isinstance(roles, dict) or requirement["self_role"] not in roles.values():
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} self_role does not resolve"
                )
            endpoint = requirement.get("other_endpoint", {})
            entity_ref = endpoint.get("entity_nodetype_ref")
            if entity_ref is not None and entity_ref not in node_type_index:
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} endpoint NodeType does not resolve: {entity_ref}"
                )
            property_ref = endpoint.get("property_type_ref")
            if property_ref is not None and property_ref not in known_property_types:
                raise SpecificationIntegrityError(
                    f"NodeType {node_type_id} Required Link {requirement_id} endpoint Property type does not resolve: {property_ref}"
                )

    for ruleset in rulesets.link_rulesets:
        ruleset_id = ruleset["id"]
        roles = ruleset.get("semantic_roles")
        if not isinstance(roles, dict) or not roles:
            raise SpecificationIntegrityError(f"Link Ruleset {ruleset_id} requires semantic_roles")
        role_names = set(roles.values())
        owner = ruleset.get("property_owner")
        if owner is not None and owner not in role_names:
            raise SpecificationIntegrityError(
                f"Link Ruleset {ruleset_id} property_owner does not resolve a semantic role"
            )
        unresolved = ruleset.get("unresolved_impact")
        if unresolved is not None:
            if not isinstance(unresolved, dict):
                raise SpecificationIntegrityError(
                    f"Link Ruleset {ruleset_id}.unresolved_impact must be an object"
                )
            for field in ("from_role", "to_role"):
                if unresolved.get(field) not in role_names:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.unresolved_impact.{field} does not resolve a semantic role"
                    )
        constraints = ruleset.get("endpoint_constraints")
        if constraints is not None:
            if not isinstance(constraints, dict):
                raise SpecificationIntegrityError(
                    f"Link Ruleset {ruleset_id}.endpoint_constraints must be an object"
                )
            for endpoint_field, allowed in constraints.items():
                if endpoint_field not in roles:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.endpoint_constraints uses unknown endpoint field: {endpoint_field}"
                    )
                if not isinstance(allowed, list) or not allowed:
                    raise SpecificationIntegrityError(
                        f"Link Ruleset {ruleset_id}.{endpoint_field} constraints must be a non-empty array"
                    )
                for constraint in allowed:
                    if not isinstance(constraint, str) or ":" not in constraint:
                        raise SpecificationIntegrityError(
                            f"Link Ruleset {ruleset_id}.{endpoint_field} has malformed endpoint constraint"
                        )
                    kind, target = constraint.split(":", 1)
                    if kind == "entity_nodetype":
                        if target not in node_type_index:
                            raise SpecificationIntegrityError(
                                f"Link Ruleset {ruleset_id}.{endpoint_field} endpoint NodeType does not resolve: {target}"
                            )
                    elif kind == "property":
                        if target not in known_property_types:
                            raise SpecificationIntegrityError(
                                f"Link Ruleset {ruleset_id}.{endpoint_field} endpoint Property type does not resolve: {target}"
                            )
                    else:
                        raise SpecificationIntegrityError(
                            f"Link Ruleset {ruleset_id}.{endpoint_field} has unsupported endpoint constraint class: {kind}"
                        )

    _validate_reference_policies(rulesets.property_rulesets, node_type_index)

    return {
        "node_types": node_type_index,
        "property_rulesets_by_type": {key: value[0] for key, value in property_types.items()},
        "link_rulesets_by_type": {key: value[0] for key, value in link_types.items()},
    }
