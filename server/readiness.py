from __future__ import annotations

from collections import Counter
from typing import Any

from server.nodetypes import (
    effective_property_cardinality,
    effective_required_links,
    effective_required_property_types,
    node_type_is_a,
    validate_node_types,
)
from server.provenance import validate_snapshot_specification_ref
from server.semantics import validate_color_spaces, validate_properties, validate_rulesets
from server.specification_provider import (
    ImmutableArtifactProvider,
    SpecificationResolutionError,
    resolve_current_pinned_closure,
)


RESULT_INVALID_SPECIFICATION = "INVALID_SPECIFICATION"
RESULT_INVALID_MODEL = "INVALID_MODEL"
RESULT_UNREADY = "UNREADY"
RESULT_READY = "READY"
RESULT_IMPLEMENTATION_FAILURE = "IMPLEMENTATION_FAILURE"


def _canonical_index(entities: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for entity in entities:
        result[entity["id"]] = {"kind": "entity", "object": entity, "owner": entity}
        for prop in entity["properties"]:
            result[prop["id"]] = {"kind": "property", "object": prop, "owner": entity}
    return result


def _link_rulesets_by_type(ruleset_index: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for ruleset in ruleset_index.values():
        if ruleset.get("property_type_ref") != "link":
            continue
        link_type_ref = ruleset.get("link_type_ref")
        if not isinstance(link_type_ref, str) or not link_type_ref:
            raise ValueError(f"Ruleset {ruleset.get('id')} has no link_type_ref")
        if link_type_ref in result:
            raise ValueError(f"link_type_ref resolves multiple Rulesets: {link_type_ref}")
        result[link_type_ref] = ruleset
    return result


def _role_field(ruleset: dict[str, Any], role: str) -> str:
    matches = [field for field, declared in ruleset["semantic_roles"].items() if declared == role]
    if len(matches) != 1:
        raise ValueError(
            f"Ruleset {ruleset['id']} semantic role {role} must resolve exactly one endpoint field"
        )
    return matches[0]


def _opposite_field(field: str) -> str:
    if field == "parent_ref":
        return "child_ref"
    if field == "child_ref":
        return "parent_ref"
    raise ValueError(f"unsupported Link endpoint field: {field}")


def _other_endpoint_matches(
    endpoint: dict[str, Any],
    constraint: dict[str, Any] | None,
    node_type_index: dict[str, dict[str, Any]],
) -> bool | None:
    if not constraint:
        return True
    entity_nodetype_ref = constraint.get("entity_nodetype_ref")
    if entity_nodetype_ref is not None:
        if endpoint["kind"] != "entity":
            return False
        actual = endpoint["object"].get("entity_type_ref")
        if not isinstance(actual, str) or not actual or actual not in node_type_index:
            return None
        if not node_type_is_a(actual, entity_nodetype_ref, node_type_index):
            return False
    property_type_ref = constraint.get("property_type_ref")
    if property_type_ref is not None:
        if endpoint["kind"] != "property":
            return False
        actual_property_type = endpoint["object"].get("property_type_ref")
        if not isinstance(actual_property_type, str) or not actual_property_type:
            return None
        if actual_property_type != property_type_ref:
            return False
    return True


def _all_links(
    entities: list[dict[str, Any]],
    ruleset_index: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for owner in entities:
        for prop in owner["properties"]:
            if prop.get("property_type_ref") != "link":
                continue
            result.append({
                "owner": owner,
                "property": prop,
                "value": prop["value"],
                "ruleset": ruleset_index[prop["ruleset_ref"]],
            })
    return result


def _binding_shape_finding(link: dict[str, Any], entity_ids: set[str]) -> dict[str, Any] | None:
    required_link_ref = link["value"].get("required_link_ref")
    if required_link_ref is None:
        return None
    link_ref = link["property"]["id"]
    if not isinstance(required_link_ref, dict):
        return {
            "kind": "required_link_binding",
            "link_ref": link_ref,
            "status": RESULT_INVALID_MODEL,
            "reason": "required_link_ref_not_object",
        }
    if set(required_link_ref) != {"entity_ref", "required_link_id"}:
        return {
            "kind": "required_link_binding",
            "link_ref": link_ref,
            "status": RESULT_INVALID_MODEL,
            "reason": "required_link_ref_wrong_shape",
        }
    entity_ref = required_link_ref.get("entity_ref")
    requirement_id = required_link_ref.get("required_link_id")
    if not isinstance(entity_ref, str) or not entity_ref or entity_ref not in entity_ids:
        return {
            "kind": "required_link_binding",
            "link_ref": link_ref,
            "status": RESULT_INVALID_MODEL,
            "reason": "required_link_entity_ref_unresolved",
            "entity_ref": entity_ref,
        }
    if not isinstance(requirement_id, str) or not requirement_id:
        return {
            "kind": "required_link_binding",
            "link_ref": link_ref,
            "entity_ref": entity_ref,
            "status": RESULT_INVALID_MODEL,
            "reason": "required_link_id_invalid",
        }
    return None


def _property_findings(
    entity: dict[str, Any],
    node_type_ref: str,
    node_type_index: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    counts = Counter(prop["property_type_ref"] for prop in entity["properties"])

    for property_type_ref in effective_required_property_types(node_type_ref, node_type_index):
        if counts[property_type_ref] == 0:
            findings.append({
                "kind": "required_property",
                "entity_ref": entity["id"],
                "property_type_ref": property_type_ref,
                "status": RESULT_UNREADY,
                "reason": "missing_required_property",
            })

    for property_type_ref, cardinality in effective_property_cardinality(node_type_ref, node_type_index).items():
        count = counts[property_type_ref]
        minimum = cardinality.get("min", 0)
        maximum = cardinality.get("max")
        if count < minimum:
            findings.append({
                "kind": "property_cardinality",
                "entity_ref": entity["id"],
                "property_type_ref": property_type_ref,
                "status": RESULT_UNREADY,
                "reason": "cardinality_not_satisfied",
                "violation": "below_minimum",
                "count": count,
                "min": minimum,
                "max": maximum,
            })
        elif maximum is not None and count > maximum:
            findings.append({
                "kind": "property_cardinality",
                "entity_ref": entity["id"],
                "property_type_ref": property_type_ref,
                "status": RESULT_UNREADY,
                "reason": "cardinality_not_satisfied",
                "violation": "above_maximum",
                "count": count,
                "min": minimum,
                "max": maximum,
            })
    return findings


def _required_link_findings(
    entity: dict[str, Any],
    node_type_ref: str,
    node_type_index: dict[str, dict[str, Any]],
    links: list[dict[str, Any]],
    canonical_index: dict[str, dict[str, Any]],
    rulesets_by_type: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    effective = {
        requirement["id"]: requirement
        for requirement in effective_required_links(node_type_ref, node_type_index)
    }
    matches_by_requirement: dict[str, list[str]] = {
        requirement_id: [] for requirement_id in effective
    }

    for link in links:
        required_link_ref = link["value"].get("required_link_ref")
        if not isinstance(required_link_ref, dict):
            continue
        if required_link_ref.get("entity_ref") != entity["id"]:
            continue
        requirement_id = required_link_ref.get("required_link_id")
        if not isinstance(requirement_id, str) or not requirement_id:
            continue

        requirement = effective.get(requirement_id)
        if requirement is None:
            # A binding valid only in an earlier pinned NodeType context remains
            # historical canonical evidence and contributes zero to current readiness.
            continue

        ruleset = rulesets_by_type.get(requirement["link_type_ref"])
        if ruleset is None:
            raise ValueError(
                f"Required Link {requirement_id} link_type_ref does not resolve exactly one Link Ruleset"
            )
        if (
            link["ruleset"]["id"] != ruleset["id"]
            or link["value"].get("link_type_ref") != requirement["link_type_ref"]
        ):
            findings.append({
                "kind": "required_link_binding",
                "link_ref": link["property"]["id"],
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_INVALID_MODEL,
                "reason": "link_type_mismatch",
            })
            continue

        self_field = _role_field(ruleset, requirement["self_role"])
        if link["value"].get(self_field) != entity["id"]:
            findings.append({
                "kind": "required_link_binding",
                "link_ref": link["property"]["id"],
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_INVALID_MODEL,
                "reason": "self_role_mismatch",
            })
            continue

        other_ref = link["value"].get(_opposite_field(self_field))
        endpoint = canonical_index.get(other_ref)
        if endpoint is None:
            findings.append({
                "kind": "required_link_binding",
                "link_ref": link["property"]["id"],
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_INVALID_MODEL,
                "reason": "opposite_endpoint_unresolved",
            })
            continue
        endpoint_match = _other_endpoint_matches(
            endpoint,
            requirement.get("other_endpoint"),
            node_type_index,
        )
        if endpoint_match is None:
            findings.append({
                "kind": "required_link_binding",
                "link_ref": link["property"]["id"],
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_UNREADY,
                "reason": "unresolved_nodetype",
                "opposite_endpoint_ref": other_ref,
            })
            continue
        if endpoint_match is False:
            findings.append({
                "kind": "required_link_binding",
                "link_ref": link["property"]["id"],
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_INVALID_MODEL,
                "reason": "opposite_endpoint_incompatible",
            })
            continue
        matches_by_requirement[requirement_id].append(link["property"]["id"])

    for requirement_id, requirement in effective.items():
        matched = matches_by_requirement[requirement_id]
        count = len(matched)
        minimum = requirement["min"]
        maximum = requirement.get("max")
        if count < minimum:
            findings.append({
                "kind": "required_link",
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_UNREADY,
                "reason": "missing_required_link",
                "violation": "below_minimum",
                "count": count,
                "min": minimum,
                "max": maximum,
                "matching_link_refs": matched,
            })
        elif maximum is not None and count > maximum:
            findings.append({
                "kind": "required_link",
                "entity_ref": entity["id"],
                "requirement_id": requirement_id,
                "status": RESULT_UNREADY,
                "reason": "cardinality_not_satisfied",
                "violation": "above_maximum",
                "count": count,
                "min": minimum,
                "max": maximum,
                "matching_link_refs": matched,
            })
    return findings


def evaluate_readiness_against_resolved_registry(workspace: dict[str, Any]) -> dict[str, Any]:
    """Evaluate a model only after the caller has selected its registry context.

    This low-level function intentionally trusts the supplied workspace registry
    arrays as the already-resolved evaluation context. It is useful for focused
    implementation tests and adapters, but is not by itself a reconstructable
    canonical snapshot evaluation claim.
    """
    try:
        node_type_index = validate_node_types(workspace["node_types"])
        color_index = validate_color_spaces(workspace["color_spaces"])
        ruleset_index = validate_rulesets(workspace["rulesets"], color_index)
        rulesets_by_type = _link_rulesets_by_type(ruleset_index)
    except Exception as exc:
        return {
            "status": RESULT_INVALID_SPECIFICATION,
            "findings": [{"kind": "specification", "reason": str(exc)}],
        }

    entities = workspace["entities"]
    try:
        validate_properties(entities, ruleset_index)
    except Exception as exc:
        return {
            "status": RESULT_INVALID_MODEL,
            "findings": [{"kind": "model", "reason": str(exc)}],
        }

    canonical_index = _canonical_index(entities)
    links = _all_links(entities, ruleset_index)
    entity_ids = {entity["id"] for entity in entities}
    findings = [
        finding
        for link in links
        if (finding := _binding_shape_finding(link, entity_ids)) is not None
    ]

    for entity in entities:
        node_type_ref = entity.get("entity_type_ref")
        if not isinstance(node_type_ref, str) or not node_type_ref:
            findings.append({
                "kind": "entity_type",
                "entity_ref": entity["id"],
                "status": RESULT_UNREADY,
                "reason": "unresolved_nodetype",
                "entity_type_ref": node_type_ref,
            })
            continue
        if node_type_ref not in node_type_index:
            findings.append({
                "kind": "entity_type",
                "entity_ref": entity["id"],
                "status": RESULT_UNREADY,
                "reason": "unresolved_nodetype",
                "entity_type_ref": node_type_ref,
            })
            continue
        findings.extend(_property_findings(entity, node_type_ref, node_type_index))
        findings.extend(
            _required_link_findings(
                entity,
                node_type_ref,
                node_type_index,
                links,
                canonical_index,
                rulesets_by_type,
            )
        )

    if any(finding.get("status") == RESULT_INVALID_MODEL for finding in findings):
        status = RESULT_INVALID_MODEL
    elif any(finding.get("status") == RESULT_UNREADY for finding in findings):
        status = RESULT_UNREADY
    else:
        status = RESULT_READY
    return {"status": status, "findings": findings}


# Backward-compatible implementation-test entry point. It intentionally names
# no canonical provenance claim; new canonical callers should use
# evaluate_current_canonical_readiness instead.
evaluate_readiness = evaluate_readiness_against_resolved_registry


def evaluate_current_canonical_readiness(
    snapshot: dict[str, Any],
    provider: ImmutableArtifactProvider,
) -> dict[str, Any]:
    """Resolve the current Structure closure before any canonical READY claim.

    At this stage the host proves immutable closure availability and provenance
    coherence. Full 1.15.1/3.7.1 registry adaptation is implemented separately;
    therefore this function deliberately returns IMPLEMENTATION_FAILURE after a
    successful closure resolution rather than pretending the transitional
    workspace registries are equivalent to the pinned CW registries.
    """
    try:
        snapshot_ref = validate_snapshot_specification_ref(snapshot.get("specification_ref"))
    except Exception as exc:
        return {
            "status": RESULT_INVALID_MODEL,
            "findings": [{"kind": "provenance", "reason": str(exc)}],
        }

    try:
        closure = resolve_current_pinned_closure(provider)
    except SpecificationResolutionError as exc:
        return {
            "status": RESULT_IMPLEMENTATION_FAILURE,
            "findings": [{"kind": "specification_resolution", "reason": str(exc)}],
        }
    except Exception as exc:
        return {
            "status": RESULT_INVALID_SPECIFICATION,
            "findings": [{"kind": "specification", "reason": str(exc)}],
        }

    if snapshot_ref != closure["specification_ref"]:
        return {
            "status": RESULT_IMPLEMENTATION_FAILURE,
            "findings": [{
                "kind": "specification_resolution",
                "reason": "snapshot specification_ref does not match the current evaluator closure",
                "snapshot_specification_ref": snapshot_ref,
                "resolved_specification_ref": closure["specification_ref"],
            }],
        }

    return {
        "status": RESULT_IMPLEMENTATION_FAILURE,
        "findings": [{
            "kind": "implementation_conformance",
            "reason": "full CW_NODETYPES@1.15.1 / CW_RULESETS@3.7.1 registry adapter is not yet active; canonical READY is withheld",
        }],
        "resolved_specification_ref": closure["specification_ref"],
        "resolved_member_digests": closure["digests"],
    }
