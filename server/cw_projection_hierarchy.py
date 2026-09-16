from __future__ import annotations

import copy
from pathlib import PurePosixPath
from typing import Any

from server.cw_projection_nodes import (
    entity_label,
    family_definitions,
    family_for_entity,
    family_path,
    projection_id,
    structural_node,
)


def _tree_ref_for_directory(family_ref: str, path: str) -> str:
    return f"ST_DIR::{family_ref}::{path}"


def _append_membership(
    model: dict[str, Any],
    memberships: list[dict[str, Any]],
    *,
    parent_ref: str | None,
    child_ref: str,
    parent_projection_id: str | None,
    child_projection_id: str,
    depth: int,
    order: int,
) -> None:
    memberships.append({
        "member_ref": child_ref,
        "parent_ref": parent_ref,
        "depth": depth,
        "order": order,
    })
    if parent_projection_id is not None:
        model["links"].append({
            "projection_id": projection_id(
                model["source_id"],
                "structure-tree-link",
                f"{parent_ref}->{child_ref}",
            ),
            "source_projection_id": parent_projection_id,
            "target_projection_id": child_projection_id,
            "link_kind": "structure_tree",
            "semantic_status": "structural",
            "structure_tree": True,
            "ruleset_ref": None,
            "parent_ref": parent_ref,
            "child_ref": child_ref,
        })


def members_hierarchies(entities: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Project agreed MEMBERS Properties into selectable derived hierarchies.

    This is a derived topology only. It does not alter Link ownership, dependency
    direction or any other canonical relation semantics.
    """
    result: list[dict[str, Any]] = []
    for entity in entities:
        owner_ref = entity["id"]
        member_props = [
            prop
            for prop in entity.get("properties", [])
            if isinstance(prop, dict)
            and prop.get("id") == "MEMBERS"
            and prop.get("property_type_ref") == "members"
        ]
        for prop in member_props:
            value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
            refs = value.get("member_refs") if isinstance(value.get("member_refs"), list) else []
            memberships = [
                {"member_ref": owner_ref, "parent_ref": None, "depth": 0, "order": 0}
            ]
            memberships.extend(
                {
                    "member_ref": ref,
                    "parent_ref": owner_ref,
                    "depth": 1,
                    "order": index,
                }
                for index, ref in enumerate(refs)
                if isinstance(ref, str) and ref
            )
            result.append({
                "hierarchy_id": owner_ref,
                "label": entity_label(entity),
                "kind": "members",
                "members_property_id": "MEMBERS",
                "owner_entity_ref": owner_ref,
                "default": False,
                "authority": "derived_from_agreed_members_property",
                "memberships": memberships,
            })
    return result


def apply_structure_tree(
    model: dict[str, Any],
    entities: list[dict[str, Any]],
    package: dict[str, Any],
) -> None:
    source_id = model["source_id"]
    root_ref = f"ST_ROOT::{source_id}"
    root_id = projection_id(source_id, "structure-tree-root", root_ref)
    root = structural_node(
        source_id,
        kind="structure_tree_root",
        structural_ref=root_ref,
        label=model.get("source_label") or source_id,
        depth=0,
        order=0,
    )
    root["is_projection_root"] = True

    semantic_nodes = [node for node in model["nodes"] if node.get("semantic_node")]
    node_by_ref = {
        node["canonical_ref"]: node
        for node in semantic_nodes
        if isinstance(node.get("canonical_ref"), str)
    }
    entity_by_ref = {entity["id"]: entity for entity in entities}
    model["nodes"] = [root, *semantic_nodes]

    memberships: list[dict[str, Any]] = []
    _append_membership(
        model,
        memberships,
        parent_ref=None,
        child_ref=root_ref,
        parent_projection_id=None,
        child_projection_id=root_id,
        depth=0,
        order=0,
    )

    family_roots: dict[str, str] = {}
    for family_index, (family_ref, family_label, _kind) in enumerate(family_definitions(package)):
        structural_ref = f"ST_FAMILY::{family_ref}"
        family_node = structural_node(
            source_id,
            kind="structure_tree_family",
            structural_ref=structural_ref,
            label=family_label,
            depth=1,
            order=family_index,
            family_ref=family_ref,
        )
        family_roots[family_ref] = family_node["projection_id"]
        model["nodes"].append(family_node)
        _append_membership(
            model,
            memberships,
            parent_ref=root_ref,
            child_ref=structural_ref,
            parent_projection_id=root_id,
            child_projection_id=family_node["projection_id"],
            depth=1,
            order=family_index,
        )

    directory_nodes: dict[tuple[str, str], dict[str, Any]] = {}
    for order, entity in enumerate(entities):
        ref = entity["id"]
        node = node_by_ref[ref]
        family = family_for_entity(entity, package)
        if family is None or family[0] not in family_roots:
            _append_membership(
                model,
                memberships,
                parent_ref=root_ref,
                child_ref=ref,
                parent_projection_id=root_id,
                child_projection_id=node["projection_id"],
                depth=1,
                order=order,
            )
            node["tree_depth"] = 1
            node["tree_parent_ref"] = root_ref
            continue

        family_ref, _family_label, _kind = family
        family_root_projection_id = family_roots[family_ref]
        resolved_family_path = family_path(entity, family_ref)
        if not resolved_family_path:
            family_root_ref = f"ST_FAMILY::{family_ref}"
            _append_membership(
                model,
                memberships,
                parent_ref=family_root_ref,
                child_ref=ref,
                parent_projection_id=family_root_projection_id,
                child_projection_id=node["projection_id"],
                depth=2,
                order=order,
            )
            node["tree_depth"] = 2
            node["tree_parent_ref"] = family_root_ref
            continue

        parts = list(PurePosixPath(resolved_family_path).parts)
        parent_ref = f"ST_FAMILY::{family_ref}"
        parent_projection_id = family_root_projection_id
        for depth_index in range(max(0, len(parts) - 1)):
            directory_path = "/".join(parts[: depth_index + 1])
            key = (family_ref, directory_path)
            if key not in directory_nodes:
                structural_ref = _tree_ref_for_directory(family_ref, directory_path)
                directory = structural_node(
                    source_id,
                    kind="structure_tree_directory",
                    structural_ref=structural_ref,
                    label=parts[depth_index],
                    depth=depth_index + 2,
                    order=depth_index,
                    family_ref=family_ref,
                    path=directory_path,
                )
                directory_nodes[key] = directory
                model["nodes"].append(directory)
                _append_membership(
                    model,
                    memberships,
                    parent_ref=parent_ref,
                    child_ref=structural_ref,
                    parent_projection_id=parent_projection_id,
                    child_projection_id=directory["projection_id"],
                    depth=depth_index + 2,
                    order=depth_index,
                )
            parent_ref = directory_nodes[key]["structural_ref"]
            parent_projection_id = directory_nodes[key]["projection_id"]

        depth = len(parts) + 1
        _append_membership(
            model,
            memberships,
            parent_ref=parent_ref,
            child_ref=ref,
            parent_projection_id=parent_projection_id,
            child_projection_id=node["projection_id"],
            depth=depth,
            order=len(parts),
        )
        node["tree_depth"] = depth
        node["tree_parent_ref"] = parent_ref

    structure_tree = {
        "hierarchy_id": "structure_tree",
        "label": "StructureTree",
        "kind": "structure_tree",
        "default": True,
        "authority": "derived_navigation_only",
        "memberships": memberships,
    }
    hierarchies = [structure_tree, *members_hierarchies(entities)]
    model["hierarchies"] = hierarchies
    model["available_hierarchies"] = copy.deepcopy(hierarchies)
    model["active_hierarchy_id"] = "structure_tree"
    model["structure_tree"] = {
        "root_ref": root_ref,
        "root_projection_id": root_id,
        "identity_family_roots": family_roots,
        "entity_refs": sorted(entity_by_ref),
        "file_refs": sorted(
            ref
            for ref, entity in entity_by_ref.items()
            if (family_for_entity(entity, package) or (None, None, None))[0] == "#FILE"
        ),
    }
    model.setdefault("summary", {})["hierarchies"] = len(hierarchies)
    model.setdefault("summary", {})["members_hierarchies"] = len(hierarchies) - 1
