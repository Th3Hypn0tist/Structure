from __future__ import annotations

from typing import Any

from server.nodetypes import node_type_is_a

INVALID_MODEL = "INVALID_MODEL"
UNREADY = "UNREADY"
READY = "READY"


def _canonical_index(entities: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for entity in entities:
        result[entity["id"]] = {"kind": "entity", "object": entity, "owner": entity}
        for prop in entity.get("properties", []):
            result[prop["id"]] = {"kind": "property", "object": prop, "owner": entity}
    return result


def _links(entities: list[dict[str, Any]], ruleset_index: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for owner in entities:
        for prop in owner.get("properties", []):
            if prop.get("property_type_ref") != "link":
                continue
            ruleset = ruleset_index.get(prop.get("ruleset_ref"))
            if not isinstance(ruleset, dict):
                continue
            result.append({"owner": owner, "property": prop, "value": prop.get("value", {}), "ruleset": ruleset})
    return result


def _is_type(entity: dict[str, Any], expected: str, node_type_index: dict[str, dict[str, Any]]) -> bool:
    actual = entity.get("entity_type_ref")
    return isinstance(actual, str) and actual in node_type_index and node_type_is_a(actual, expected, node_type_index)


def _constraint_allows_binding_child(ruleset: dict[str, Any], node_type_index: dict[str, dict[str, Any]]) -> bool:
    constraints = ruleset.get("endpoint_constraints")
    if constraints is None:
        return True
    if not isinstance(constraints, dict):
        return False
    child = constraints.get("child_ref")
    if child is None:
        return True
    if not isinstance(child, list):
        return False
    for constraint in child:
        if constraint == "entity_nodetype:binding":
            return True
        if isinstance(constraint, str) and constraint.startswith("entity_nodetype:"):
            expected = constraint.split(":", 1)[1]
            if "binding" in node_type_index and expected in node_type_index and node_type_is_a("binding", expected, node_type_index):
                return True
    return False


def evaluate_abstraction_boundaries(
    entities: list[dict[str, Any]],
    node_type_index: dict[str, dict[str, Any]],
    ruleset_index: dict[str, dict[str, Any]],
    *,
    semantic_source_kind: str,
) -> dict[str, Any]:
    """Evaluate only Binding/Output boundary invariants for one semantic source.

    The caller must already have validated the canonical model and resolved the
    exact pinned NodeTypes/Rulesets closure. Membership is supplied by the
    semantic source being evaluated; geometry is never consulted.
    """
    findings: list[dict[str, Any]] = []
    canonical = _canonical_index(entities)
    links = _links(entities, ruleset_index)

    bindings = [entity for entity in entities if _is_type(entity, "binding", node_type_index)]
    outputs = [entity for entity in entities if _is_type(entity, "output", node_type_index)]

    if semantic_source_kind != "abstraction":
        for entity in bindings:
            findings.append({
                "kind": "binding_scope",
                "entity_ref": entity["id"],
                "status": INVALID_MODEL,
                "reason": "binding_top_level_forbidden",
            })
        for entity in outputs:
            findings.append({
                "kind": "output_scope",
                "entity_ref": entity["id"],
                "status": INVALID_MODEL,
                "reason": "output_top_level_forbidden",
            })
        return {"status": INVALID_MODEL if findings else READY, "findings": findings}

    binding_status: dict[str, str] = {}
    for binding in bindings:
        candidates: list[str] = []
        for link in links:
            if link["value"].get("child_ref") != binding["id"]:
                continue
            if link["value"].get("link_type_ref") == "binding_consume":
                continue
            if not _constraint_allows_binding_child(link["ruleset"], node_type_index):
                continue
            candidates.append(link["property"]["id"])
        if len(candidates) == 0:
            binding_status[binding["id"]] = UNREADY
            findings.append({
                "kind": "binding_source",
                "entity_ref": binding["id"],
                "status": UNREADY,
                "reason": "binding_source_unresolved",
                "source_link_refs": [],
            })
        elif len(candidates) > 1:
            binding_status[binding["id"]] = INVALID_MODEL
            findings.append({
                "kind": "binding_source",
                "entity_ref": binding["id"],
                "status": INVALID_MODEL,
                "reason": "binding_multiple_sources",
                "source_link_refs": candidates,
            })
        else:
            binding_status[binding["id"]] = READY

    allowed_output_sources = {"boundary_output", "binding_consume"}
    for output in outputs:
        sources = [
            link
            for link in links
            if link["value"].get("child_ref") == output["id"]
            and link["value"].get("link_type_ref") in allowed_output_sources
        ]
        if len(sources) == 0:
            findings.append({
                "kind": "output_source",
                "entity_ref": output["id"],
                "status": UNREADY,
                "reason": "output_source_unresolved",
                "source_link_refs": [],
            })
            continue
        if len(sources) > 1:
            findings.append({
                "kind": "output_source",
                "entity_ref": output["id"],
                "status": INVALID_MODEL,
                "reason": "output_multiple_sources",
                "source_link_refs": [item["property"]["id"] for item in sources],
            })
            continue

        source = sources[0]
        if source["value"].get("link_type_ref") != "binding_consume":
            continue
        binding_ref = source["value"].get("parent_ref")
        binding_item = canonical.get(binding_ref)
        if binding_item is None or binding_item["kind"] != "entity" or not _is_type(binding_item["object"], "binding", node_type_index):
            findings.append({
                "kind": "output_source",
                "entity_ref": output["id"],
                "status": INVALID_MODEL,
                "reason": "binding_consume_source_not_binding",
                "source_link_ref": source["property"]["id"],
            })
            continue
        state = binding_status.get(binding_ref, UNREADY)
        if state == INVALID_MODEL:
            findings.append({
                "kind": "output_source",
                "entity_ref": output["id"],
                "status": INVALID_MODEL,
                "reason": "consumed_binding_invalid",
                "binding_ref": binding_ref,
            })
        elif state == UNREADY:
            findings.append({
                "kind": "output_source",
                "entity_ref": output["id"],
                "status": UNREADY,
                "reason": "consumed_binding_unresolved",
                "binding_ref": binding_ref,
            })

    if any(item["status"] == INVALID_MODEL for item in findings):
        status = INVALID_MODEL
    elif any(item["status"] == UNREADY for item in findings):
        status = UNREADY
    else:
        status = READY
    return {"status": status, "findings": findings}
