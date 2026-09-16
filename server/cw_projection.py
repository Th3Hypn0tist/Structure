from __future__ import annotations

from typing import Any

from server.cw_package_reader import read_cw_input
from server.cw_projection_hierarchy import apply_structure_tree
from server.cw_projection_nodes import canonical_entity_node, safe_source_id
from server.cw_relation_projection import canonical_relation_records


def build_cw_projection(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    """Build the structural CW projection IR from one validated package input.

    This module intentionally owns orchestration only. Canonical Entity nodes,
    Property surfaces, relations and derived hierarchies each live in their own
    projection modules. No projection module becomes canonical semantic authority.
    """
    source_id = safe_source_id(source_id)
    resolved = read_cw_input(files)
    cw = resolved["document"]
    package = resolved["package"]
    entities = [
        entity
        for entity in cw.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    ]
    nodes = [
        canonical_entity_node(source_id, entity, index, package)
        for index, entity in enumerate(entities)
    ]
    relations = canonical_relation_records(cw)

    model: dict[str, Any] = {
        "kind": "cw_projection",
        "projection_ir_version": "1.1.0",
        "source_id": source_id,
        "source_label": (
            cw.get("identity", {}).get("name")
            if isinstance(cw.get("identity"), dict)
            else source_id
        ),
        "nodes": nodes,
        "links": [],
        "canonical_relation_records": relations,
        "summary": {
            "entities": len(nodes),
            "canonical_relations": len(relations),
            "functions": sum(len(node["function_surfaces"]) for node in nodes),
            "events": sum(len(node["event_surfaces"]) for node in nodes),
        },
        "projection_policy": {
            "canonical_truth_is_never_replaced": True,
            "structure_reads_only_cw": True,
            "source_code_ingress": False,
            "hierarchies_are_derived_views": True,
            "structure_tree_is_hierarchical_navigation": True,
            "agreed_members_property_id_defines_selectable_hierarchies": True,
            "canonical_links_are_not_hierarchies": True,
            "canonical_entity_identity_is_structure_identity": True,
            "property_ids_are_owner_scoped": True,
            "relation_property_endpoints_are_owner_scoped": True,
            "nodetype_reads_are_projection_not_property_whitelist": True,
        },
        "adapter": "cw-package",
        "format_context": {
            "package": True,
            "cw_package_version": package["cw_format"].get("version"),
            "ccf_version": package["ccf"].get("version"),
            "dr_version": package["dr"].get("version"),
            "primary_family_ref": package["primary_family_ref"],
            "family_refs": [item["family_ref"] for item in package["families"]],
            "nodetype_refs": sorted(package["nodetypes"]),
        },
    }
    apply_structure_tree(model, entities, package)
    return model
