from __future__ import annotations

from collections import deque
from typing import Any

from server.nodetypes import effective_required_links, effective_required_property_types, validate_node_types
from server.semantics import validate_color_spaces, validate_rulesets


def _canonical_index(entities: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for entity in entities:
        index[entity["id"]] = {"kind": "entity", "entity": entity, "owner": entity}
        for prop in entity["properties"]:
            index[prop["id"]] = {"kind": "property", "property": prop, "owner": entity}
    return index


def _link_records(entities: list[dict[str, Any]], ruleset_index: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for owner in entities:
        for prop in owner["properties"]:
            if prop.get("property_type_ref") != "link":
                continue
            ruleset = ruleset_index[prop["ruleset_ref"]]
            value = prop["value"]
            records.append({"owner": owner, "property": prop, "value": value, "ruleset": ruleset})
    return records


def _ruleset_by_link_type(ruleset_index: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for ruleset in ruleset_index.values():
        if ruleset.get("property_type_ref") != "link":
            continue
        link_type_ref = ruleset["link_type_ref"]
        if link_type_ref in result:
            raise ValueError(f"link_type_ref resolves multiple Rulesets: {link_type_ref}")
        result[link_type_ref] = ruleset
    return result


def _role_field(ruleset: dict[str, Any], role: str) -> str | None:
    for field, declared_role in ruleset["semantic_roles"].items():
        if declared_role == role:
            return field
    return None


def _matches_other_endpoint(item: dict[str, Any], constraint: dict[str, Any] | None) -> bool:
    if not constraint:
        return True
    if "entity_nodetype_ref" in constraint:
        if item["kind"] != "entity" or item["entity"].get("entity_type_ref") != constraint["entity_nodetype_ref"]:
            return False
    if "property_type_ref" in constraint:
        if item["kind"] != "property" or item["property"].get("property_type_ref") != constraint["property_type_ref"]:
            return False
    return True


def _is_input_boundary(item: dict[str, Any]) -> bool:
    return item["kind"] == "entity" and item["entity"].get("entity_type_ref") == "input"


def _required_link_findings(
    entity: dict[str, Any],
    required_links: list[dict[str, Any]],
    links: list[dict[str, Any]],
    canonical_index: dict[str, dict[str, Any]],
    rulesets_by_link_type: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    for required in required_links:
        matches: list[str] = []
        boundary_exposure_link_ids: list[str] = []
        boundary_exposure_refs: list[str] = []
        ruleset = rulesets_by_link_type.get(required["link_type_ref"])
        if ruleset is None:
            raise ValueError(
                f"required_link {required['id']} link_type_ref does not resolve a Link Ruleset: {required['link_type_ref']}"
            )
        self_field = _role_field(ruleset, required["self_role"])
        if self_field is None:
            raise ValueError(
                f"required_link {required['id']} self_role does not resolve Ruleset {ruleset['id']} semantic_roles"
            )
        other_field = "child_ref" if self_field == "parent_ref" else "parent_ref"
        for record in links:
            if record["ruleset"]["id"] != ruleset["id"]:
                continue
            value = record["value"]
            if value[self_field] != entity["id"]:
                continue
            other = canonical_index[value[other_field]]
            if _is_input_boundary(other):
                boundary_exposure_link_ids.append(record["property"]["id"])
                boundary_exposure_refs.append(value[other_field])
                continue
            if not _matches_other_endpoint(other, required.get("other_endpoint")):
                continue
            matches.append(record["property"]["id"])
        count = len(matches)
        maximum = required.get("max")
        resolved = count >= required["min"] and (maximum is None or count <= maximum)
        findings.append({
            "kind": "required_link",
            "entity_id": entity["id"],
            "requirement_id": required["id"],
            "status": "resolved" if resolved else "unresolved",
            "reason": None if resolved else ("below_minimum" if count < required["min"] else "above_maximum"),
            "count": count,
            "min": required["min"],
            "max": maximum,
            "matching_link_ids": matches,
            "boundary_exposure_link_ids": boundary_exposure_link_ids,
            "boundary_exposure_refs": boundary_exposure_refs,
            "ruleset_id": ruleset["id"],
        })
    return findings


def _required_property_findings(
    entity: dict[str, Any], required_property_types: list[str]
) -> list[dict[str, Any]]:
    actual = {prop.get("property_type_ref") for prop in entity["properties"]}
    return [
        {
            "kind": "required_property",
            "entity_id": entity["id"],
            "requirement_id": property_type,
            "status": "resolved" if property_type in actual else "unresolved",
            "reason": None if property_type in actual else "missing_required_property",
        }
        for property_type in required_property_types
    ]


def _impact_edges(
    links: list[dict[str, Any]], canonical_index: dict[str, dict[str, Any]]
) -> dict[str, list[dict[str, str]]]:
    edges: dict[str, list[dict[str, str]]] = {}
    for record in links:
        ruleset = record["ruleset"]
        impact = ruleset.get("unresolved_impact")
        if impact is None:
            continue
        source_field = _role_field(ruleset, impact["from_role"])
        target_field = _role_field(ruleset, impact["to_role"])
        if source_field is None or target_field is None:
            raise ValueError(f"Ruleset {ruleset['id']} unresolved_impact does not resolve semantic_roles")
        source_ref = record["value"][source_field]
        target_ref = record["value"][target_field]
        if source_ref not in canonical_index or target_ref not in canonical_index:
            continue
        edges.setdefault(source_ref, []).append({
            "to_ref": target_ref,
            "link_id": record["property"]["id"],
            "ruleset_id": ruleset["id"],
        })
    return edges


def _propagate_unresolved(
    root_refs: set[str], impact_edges: dict[str, list[dict[str, str]]]
) -> tuple[set[str], set[str]]:
    affected_refs = set(root_refs)
    affected_link_ids: set[str] = set()
    queue = deque(root_refs)
    while queue:
        source_ref = queue.popleft()
        for edge in impact_edges.get(source_ref, []):
            affected_link_ids.add(edge["link_id"])
            target_ref = edge["to_ref"]
            if target_ref not in affected_refs:
                affected_refs.add(target_ref)
                queue.append(target_ref)
    return affected_refs, affected_link_ids


def evaluate_readiness(workspace: dict[str, Any]) -> dict[str, Any]:
    entities = workspace["entities"]
    node_type_index = validate_node_types(workspace["node_types"])
    color_index = validate_color_spaces(workspace["color_spaces"])
    ruleset_index = validate_rulesets(workspace["rulesets"], color_index)
    rulesets_by_link_type = _ruleset_by_link_type(ruleset_index)
    canonical_index = _canonical_index(entities)
    links = _link_records(entities, ruleset_index)

    findings: list[dict[str, Any]] = []
    unresolved_roots: set[str] = set()
    boundary_affected_refs: set[str] = set()
    for entity in entities:
        node_type_ref = entity.get("entity_type_ref")
        if node_type_ref is None:
            continue
        if node_type_ref not in node_type_index:
            raise ValueError(f"Entity {entity['id']} entity_type_ref does not resolve: {node_type_ref}")
        property_findings = _required_property_findings(
            entity, effective_required_property_types(node_type_ref, node_type_index)
        )
        link_findings = _required_link_findings(
            entity,
            effective_required_links(node_type_ref, node_type_index),
            links,
            canonical_index,
            rulesets_by_link_type,
        )
        findings.extend(property_findings)
        findings.extend(link_findings)
        unresolved = [finding for finding in property_findings + link_findings if finding["status"] == "unresolved"]
        if unresolved:
            unresolved_roots.add(entity["id"])
            for finding in unresolved:
                boundary_affected_refs.update(finding.get("boundary_exposure_link_ids", []))
                boundary_affected_refs.update(finding.get("boundary_exposure_refs", []))

    impact_edges = _impact_edges(links, canonical_index)
    affected_refs, affected_link_ids = _propagate_unresolved(unresolved_roots, impact_edges)
    affected_refs |= affected_link_ids
    affected_refs |= boundary_affected_refs

    return {
        "status": "unresolved" if unresolved_roots else "resolved",
        "findings": findings,
        "unresolved_root_refs": sorted(unresolved_roots),
        "affected_refs": sorted(affected_refs),
    }
