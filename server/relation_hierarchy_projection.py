from __future__ import annotations

import hashlib
from typing import Any


def _stable_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:{kind}:{digest}"


def _node_ref(node: dict[str, Any]) -> str | None:
    # StructureTree identity has priority for observed FILE/DIR members. Canonical
    # semantic Entities use canonical_ref when they are not observed FILE members.
    for field in ("structural_ref", "identity_ref", "canonical_ref", "observed_entity_ref", "entity_id"):
        value = node.get(field)
        if isinstance(value, str) and value:
            return value
    return None


def _relation_label(link_type_ref: str) -> str:
    return link_type_ref.replace("_", " ").strip().title()


def _canonical_relation_hierarchies(model: dict[str, Any]) -> list[dict[str, Any]]:
    by_projection = {
        node.get("projection_id"): node
        for node in model.get("nodes", [])
        if isinstance(node, dict) and isinstance(node.get("projection_id"), str)
    }
    grouped: dict[str, list[dict[str, Any]]] = {}
    source_id = str(model.get("source_id") or "source")

    for order, link in enumerate(model.get("links", [])):
        if not isinstance(link, dict):
            continue
        link_type_ref = link.get("link_kind")
        if not isinstance(link_type_ref, str) or not link_type_ref or link_type_ref == "hierarchy":
            continue
        # Structural/reader-derived links are not canonical semantic relation
        # hierarchies. Explicit code-authored canonical-shaped Links may pass as
        # code_declared evidence but retain their exact CW link_type_ref.
        if link.get("semantic_status") in {"derived", "structural"}:
            continue
        source_node = by_projection.get(link.get("source_projection_id"))
        target_node = by_projection.get(link.get("target_projection_id"))
        if not source_node or not target_node:
            continue
        source_ref = _node_ref(source_node)
        target_ref = _node_ref(target_node)
        if not source_ref or not target_ref:
            continue
        grouped.setdefault(link_type_ref, []).append({
            "edge_id": link.get("projection_id")
            or _stable_id(source_id, "relation-hierarchy-edge", f"{link_type_ref}:{source_ref}->{target_ref}:{order}"),
            "source_ref": source_ref,
            "target_ref": target_ref,
            "order": order,
            "relation_type_ref": link_type_ref,
            "ruleset_ref": link.get("ruleset_ref"),
            "source_link_projection_id": link.get("projection_id"),
            "evidence_kind": link.get("evidence_kind") or "canonical_link_property",
            "authority": "canonical" if link.get("semantic_status") not in {"unresolved", "UNRESOLVED"} else "unresolved",
        })

    result: list[dict[str, Any]] = []
    for link_type_ref, edges in sorted(grouped.items()):
        result.append({
            "hierarchy_id": f"cw:{link_type_ref}",
            "label": _relation_label(link_type_ref),
            "kind": "relation_graph",
            "relation_type_ref": link_type_ref,
            "default": False,
            "derived": True,
            "maps_to_structure_tree": True,
            "authority": "canonical_relation",
            "directed": True,
            "multi_parent": True,
            "edges": edges,
        })
    return result


def _implementation_import_hierarchy(model: dict[str, Any]) -> dict[str, Any] | None:
    source_id = str(model.get("source_id") or "source")
    edges: list[dict[str, Any]] = []
    for order, evidence in enumerate(model.get("implementation_dependency_evidence", [])):
        if not isinstance(evidence, dict) or evidence.get("resolution_status") != "RESOLVED":
            continue
        source_ref = evidence.get("source_entity_ref")
        target_ref = evidence.get("target_entity_ref")
        if not isinstance(source_ref, str) or not source_ref or not isinstance(target_ref, str) or not target_ref:
            continue
        edges.append({
            "edge_id": evidence.get("evidence_id")
            or _stable_id(source_id, "implementation-import-edge", f"{source_ref}->{target_ref}:{order}"),
            "source_ref": source_ref,
            "target_ref": target_ref,
            "order": order,
            "relation_type_ref": "implementation_import",
            "evidence_kind": "implementation_import",
            "authority": "implementation_evidence",
            "canonical_dependency_status": evidence.get("canonical_dependency_status") or "UNRESOLVED",
        })
    if not edges:
        return None
    return {
        "hierarchy_id": "implementation_imports",
        "label": "Implementation Imports",
        "kind": "relation_graph",
        "relation_type_ref": "implementation_import",
        "default": False,
        "derived": True,
        "maps_to_structure_tree": True,
        "authority": "implementation_evidence",
        "directed": True,
        "multi_parent": True,
        "edges": edges,
    }


def apply_relation_hierarchy_projection(model: dict[str, Any]) -> dict[str, Any]:
    """Register every available relation topology as its own hierarchy.

    Hierarchy selects topology. Projection View and dimensionality only select
    representation. Canonical relation hierarchy ids derive from CW link_type_ref;
    implementation imports remain a distinct evidence hierarchy and never become
    canonical dependency truth.
    """
    if not isinstance(model, dict) or model.get("kind") != "repository_projection_model":
        return model

    existing = [item for item in model.get("hierarchies", []) if isinstance(item, dict)]
    reserved = {item.get("hierarchy_id") for item in existing}
    additions: list[dict[str, Any]] = []

    import_hierarchy = _implementation_import_hierarchy(model)
    if import_hierarchy and import_hierarchy["hierarchy_id"] not in reserved:
        additions.append(import_hierarchy)
        reserved.add(import_hierarchy["hierarchy_id"])

    for hierarchy in _canonical_relation_hierarchies(model):
        if hierarchy["hierarchy_id"] in reserved:
            continue
        additions.append(hierarchy)
        reserved.add(hierarchy["hierarchy_id"])

    model["hierarchies"] = [*existing, *additions]
    model["available_hierarchies"] = [
        {
            "hierarchy_id": hierarchy.get("hierarchy_id"),
            "label": hierarchy.get("label") or hierarchy.get("hierarchy_id"),
            "kind": hierarchy.get("kind"),
            "relation_type_ref": hierarchy.get("relation_type_ref"),
            "authority": hierarchy.get("authority"),
            "default": bool(hierarchy.get("default")),
        }
        for hierarchy in model["hierarchies"]
        if hierarchy.get("hierarchy_id")
    ]

    model.setdefault("projection_policy", {}).update({
        "hierarchy_selects_topology": True,
        "view_does_not_select_topology": True,
        "dimensionality_does_not_select_topology": True,
        "canonical_relation_hierarchy_id_comes_from_link_type_ref": True,
        "relation_hierarchy_registry_is_open_ended": True,
        "relation_graph_hierarchies_support_multiple_parents": True,
        "implementation_imports_are_separate_evidence_hierarchy": True,
    })
    model.setdefault("summary", {})["relation_hierarchies"] = len(additions)
    return model
