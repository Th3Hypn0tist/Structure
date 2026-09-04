from __future__ import annotations

import copy
from typing import Any


IMPLEMENTATION_FUNCTION_HIERARCHY_ID = "implementation_function_calls"


def _file_nodes(model: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        ref = node.get("identity_ref") or node.get("structural_ref") or node.get("observed_entity_ref")
        if isinstance(ref, str) and ref.startswith("FILE::"):
            result[ref] = node
    return result


def _function_surface_index(file_nodes: dict[str, dict[str, Any]]) -> dict[str, tuple[str, dict[str, Any]]]:
    result: dict[str, tuple[str, dict[str, Any]]] = {}
    for file_ref, node in file_nodes.items():
        surfaces = node.get("function_surfaces")
        if not isinstance(surfaces, list):
            continue
        for surface in surfaces:
            if not isinstance(surface, dict):
                continue
            function_ref = surface.get("implementation_function_ref")
            if isinstance(function_ref, str) and function_ref:
                result[function_ref] = (file_ref, surface)
    return result


def apply_codebase_function_property_normalization(model: dict[str, Any]) -> dict[str, Any]:
    """Keep Functions as FILE-node Properties, never StructureTree Nodes.

    Reader passes may use implementation-function references internally while
    resolving source evidence and call sites. This importer boundary collapses
    those temporary analysis objects back onto their owning FILE Nodes before
    the StructureTree is exposed to hierarchy projection or rendering.
    """
    if not isinstance(model, dict) or model.get("kind") != "repository_projection_model":
        return model

    nodes = model.setdefault("nodes", [])
    removed_function_nodes = [
        node for node in nodes
        if isinstance(node, dict) and node.get("source_kind") == "implementation_function"
    ]
    model["nodes"] = [
        node for node in nodes
        if not (isinstance(node, dict) and node.get("source_kind") == "implementation_function")
    ]

    file_nodes = _file_nodes(model)
    surface_by_ref = _function_surface_index(file_nodes)

    for node in file_nodes.values():
        node.pop("implementation_functions", None)
        node.setdefault("function_surfaces", [])

    evidence = model.get("implementation_function_call_evidence")
    if not isinstance(evidence, list):
        evidence = []
        model["implementation_function_call_evidence"] = evidence

    for item in evidence:
        if not isinstance(item, dict):
            continue
        source_function_ref = item.get("source_function_ref")
        target_function_ref = item.get("target_function_ref")
        source_binding = surface_by_ref.get(source_function_ref) if isinstance(source_function_ref, str) else None
        target_binding = surface_by_ref.get(target_function_ref) if isinstance(target_function_ref, str) else None

        source_file_ref = source_binding[0] if source_binding else None
        target_file_ref = target_binding[0] if target_binding else None
        item["source_file_ref"] = source_file_ref
        item["target_file_ref"] = target_file_ref
        item["function_property_scope"] = "FILE"
        item["function_refs_are_property_refs"] = True

        if source_binding:
            surface = source_binding[1]
            calls = surface.setdefault("implementation_call_evidence", [])
            if isinstance(calls, list):
                evidence_id = item.get("evidence_id")
                if not evidence_id or not any(
                    isinstance(existing, dict) and existing.get("evidence_id") == evidence_id
                    for existing in calls
                ):
                    calls.append(copy.deepcopy(item))

    model["hierarchies"] = [
        hierarchy for hierarchy in model.get("hierarchies", [])
        if not (
            isinstance(hierarchy, dict)
            and hierarchy.get("hierarchy_id") == IMPLEMENTATION_FUNCTION_HIERARCHY_ID
        )
    ]
    if isinstance(model.get("available_hierarchies"), list):
        model["available_hierarchies"] = [
            hierarchy for hierarchy in model["available_hierarchies"]
            if not (
                isinstance(hierarchy, dict)
                and hierarchy.get("hierarchy_id") == IMPLEMENTATION_FUNCTION_HIERARCHY_ID
            )
        ]

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "function_is_structure_tree_node": False,
        "function_is_file_property": True,
        "implementation_function_ref_is_property_identity": True,
        "implementation_function_call_is_property_evidence": True,
        "implementation_function_calls_are_separate_hierarchy": False,
        "hierarchy_navigation_targets_structure_tree_nodes_only": True,
    })

    summary = model.setdefault("summary", {})
    summary["implementation_function_nodes_removed"] = len(removed_function_nodes)
    summary["implementation_function_nodes"] = 0
    summary["projected_nodes"] = len(model["nodes"])
    summary["rendered_objects"] = len(model["nodes"])
    return model
