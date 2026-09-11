from __future__ import annotations

import copy
import hashlib
from typing import Any


def _stable_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:{kind}:{digest}"


def _node_ref(node: dict[str, Any]) -> str | None:
    for field in ("structural_ref", "identity_ref", "canonical_binding_ref", "canonical_ref", "observed_entity_ref", "entity_id"):
        value = node.get(field)
        if isinstance(value, str) and value:
            return value
    return None


def _relation_label(link_type_ref: str) -> str:
    return link_type_ref.replace("_", " ").strip().title()


def _projection_orientation(link_type_ref: str, parent_ref: str, child_ref: str) -> tuple[str, str]:
    """Return projection traversal direction without changing canonical endpoints.

    Canonical dependency semantics are parent_ref=dependency and
    child_ref=dependent. Structure reads dependency graphs from the dependent
    toward what it depends on, so the visual hierarchy and flow travel
    child -> parent. Other open-ended relation types preserve canonical
    parent -> child orientation unless their own projection semantics say
    otherwise in the future.
    """
    if link_type_ref == "dependency":
        return child_ref, parent_ref
    return parent_ref, child_ref


def _canonical_relation_hierarchies(model: dict[str, Any]) -> list[dict[str, Any]]:
    grouped: dict[str, list[dict[str, Any]]] = {}
    seen_edge_ids: set[str] = set()
    source_id = str(model.get("source_id") or "source")

    records = model.get("canonical_relation_records")
    if isinstance(records, list):
        for order, record in enumerate(records):
            if not isinstance(record, dict) or record.get("endpoint_resolution_state") != "RESOLVED":
                continue
            link_type_ref = record.get("link_type_ref")
            parent_ref = record.get("parent_ref")
            child_ref = record.get("child_ref")
            if not all(isinstance(value, str) and value for value in (link_type_ref, parent_ref, child_ref)):
                continue
            property_id = record.get("property_id")
            edge_id = property_id if isinstance(property_id, str) and property_id else _stable_id(
                source_id, "canonical-relation-edge", f"{link_type_ref}:{parent_ref}->{child_ref}:{order}"
            )
            if edge_id in seen_edge_ids:
                continue
            seen_edge_ids.add(edge_id)
            source_ref, target_ref = _projection_orientation(link_type_ref, parent_ref, child_ref)
            grouped.setdefault(link_type_ref, []).append({
                "edge_id": edge_id,
                "source_ref": source_ref,
                "target_ref": target_ref,
                "parent_ref": parent_ref,
                "child_ref": child_ref,
                "order": order,
                "relation_type_ref": link_type_ref,
                "link_type_ref": link_type_ref,
                "ruleset_ref": record.get("ruleset_ref"),
                "property_id": property_id,
                "property_owner_entity_ref": record.get("property_owner_entity_ref"),
                "properties": copy.deepcopy(record.get("properties")) if isinstance(record.get("properties"), dict) else {},
                "value": copy.deepcopy(record.get("value")) if isinstance(record.get("value"), dict) else {},
                "required_link_ref": copy.deepcopy(record.get("required_link_ref")),
                "source_path": record.get("source_path"),
                "evidence_kind": "canonical_link_property",
                "authority": "canonical",
            })

    by_projection = {
        node.get("projection_id"): node
        for node in model.get("nodes", [])
        if isinstance(node, dict) and isinstance(node.get("projection_id"), str)
    }
    for order, link in enumerate(model.get("links", [])):
        if not isinstance(link, dict):
            continue
        link_type_ref = link.get("link_kind")
        if not isinstance(link_type_ref, str) or not link_type_ref or link_type_ref == "hierarchy":
            continue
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
        edge_id = link.get("projection_id") or _stable_id(
            source_id, "relation-hierarchy-edge", f"{link_type_ref}:{source_ref}->{target_ref}:{order}"
        )
        if edge_id in seen_edge_ids:
            continue
        seen_edge_ids.add(edge_id)
        grouped.setdefault(link_type_ref, []).append({
            "edge_id": edge_id,
            "source_ref": source_ref,
            "target_ref": target_ref,
            "order": order,
            "relation_type_ref": link_type_ref,
            "ruleset_ref": link.get("ruleset_ref"),
            "source_link_projection_id": link.get("projection_id"),
            "evidence_kind": link.get("evidence_kind") or "canonical_link_property",
            "authority": "canonical" if link.get("semantic_status") not in {"unresolved", "UNRESOLVED"} else "unresolved",
        })

    return [
        {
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
        }
        for link_type_ref, edges in sorted(grouped.items())
        if edges
    ]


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
    """Register available relationship topologies over shared StructureTree identities."""
    if not isinstance(model, dict) or model.get("kind") != "repository_projection_model":
        return model

    existing = [
        item for item in model.get("hierarchies", [])
        if isinstance(item, dict)
        and not str(item.get("hierarchy_id") or "").startswith("cw:")
        and item.get("hierarchy_id") != "implementation_imports"
    ]
    additions: list[dict[str, Any]] = []

    import_hierarchy = _implementation_import_hierarchy(model)
    if import_hierarchy:
        additions.append(import_hierarchy)
    additions.extend(_canonical_relation_hierarchies(model))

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
        "canonical_relation_edge_preserves_link_property_identity": True,
        "canonical_relation_edge_preserves_parent_child_orientation": True,
        "dependency_projection_flows_dependent_to_dependency": True,
        "relation_hierarchy_registry_is_open_ended": True,
        "relation_graph_hierarchies_support_multiple_parents": True,
        "implementation_imports_are_separate_evidence_hierarchy": True,
    })
    summary = model.setdefault("summary", {})
    summary["relation_hierarchies"] = len(additions)
    summary["canonical_relation_hierarchies"] = sum(1 for item in additions if str(item.get("hierarchy_id") or "").startswith("cw:"))
    return model
