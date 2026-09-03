from __future__ import annotations

import hashlib
from pathlib import PurePosixPath
from typing import Any

from server.structure_tree_identity import file_identity, normalize_repo_path


def _norm(path: str) -> str:
    return normalize_repo_path(path)


def _dir_ref(path: str) -> str:
    return f"DIR::{path}"


def _projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(value.encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:{kind}:{digest}"


def _directory_paths(paths: list[str]) -> list[str]:
    directories: set[str] = set()
    for path in paths:
        parent = PurePosixPath(path).parent
        while str(parent) not in {"", "."}:
            directories.add(str(parent))
            parent = parent.parent
    return sorted(directories, key=lambda value: (len(PurePosixPath(value).parts), value.lower()))


def _file_projection_nodes(model: dict[str, Any], paths: set[str]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for node in model.get("nodes", []):
        if not isinstance(node, dict):
            continue
        path = node.get("source_path")
        if not isinstance(path, str):
            continue
        normalized = _norm(path)
        if normalized not in paths:
            continue
        if node.get("source_kind") == "code_file" or node.get("structural_kind") == "file":
            result.setdefault(normalized, node)
    return result


def apply_directory_hierarchy_authority(model: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(model, dict) or model.get("kind") != "repository_projection_model":
        return model

    source_id = str(model.get("source_id") or "source")
    file_paths = {
        _norm(record["path"])
        for record in model.get("files", [])
        if isinstance(record, dict) and isinstance(record.get("path"), str)
    }
    if not file_paths:
        return model

    directory_paths = _directory_paths(sorted(file_paths))
    nodes = model.setdefault("nodes", [])
    links = model.setdefault("links", [])
    file_nodes = _file_projection_nodes(model, file_paths)

    directory_nodes: dict[str, dict[str, Any]] = {}
    for node in nodes:
        if not isinstance(node, dict):
            continue
        path = node.get("source_path")
        if node.get("source_kind") == "code_directory" and isinstance(path, str):
            normalized = _norm(path)
            directory_nodes[normalized] = node

    for order, directory in enumerate(directory_paths):
        node = directory_nodes.get(directory)
        if node is None:
            node = {
                "projection_id": _projection_id(source_id, "directory-abstraction", directory),
                "source_id": source_id,
                "source_path": directory,
                "source_kind": "directory_abstraction",
                "canonical_ref": None,
                "label": PurePosixPath(directory).name,
                "structural_kind": "abstraction",
                "semantic_status": "structural",
                "semantic_node": False,
                "layout_slot": {
                    "group": 0,
                    "depth": len(PurePosixPath(directory).parts) - 1,
                    "order": order,
                },
            }
            nodes.append(node)
            directory_nodes[directory] = node
        node["abstraction_id"] = _dir_ref(directory)
        node["structural_ref"] = _dir_ref(directory)
        node["is_abstraction"] = True
        node["abstraction_kind"] = "directory"
        node["semantic_node"] = False
        node["structural_kind"] = "abstraction"
        node["semantic_status"] = "structural"

    hierarchy_id = "code_structure" if model.get("adapter") == "pure-codebase" else "repository_structure"
    memberships: list[dict[str, Any]] = []
    order = 0

    for directory in directory_paths:
        parent = str(PurePosixPath(directory).parent)
        memberships.append({
            "membership_id": f"{hierarchy_id}::{_dir_ref(directory)}",
            "member_ref": _dir_ref(directory),
            "member_kind": "abstraction",
            "parent_ref": None if parent in {"", "."} else _dir_ref(parent),
            "order": order,
        })
        order += 1

    for path in sorted(file_paths):
        node = file_nodes.get(path)
        if not node:
            continue
        member_ref = file_identity(path)
        parent = str(PurePosixPath(path).parent)
        node["structural_ref"] = member_ref
        node["identity_ref"] = member_ref
        node["observed_entity_ref"] = member_ref
        node["file_identity_authority"] = "file_entity_inventory"
        memberships.append({
            "membership_id": f"{hierarchy_id}::{member_ref}",
            "member_ref": member_ref,
            "member_kind": "entity" if node.get("semantic_node") else "node",
            "parent_ref": None if parent in {"", "."} else _dir_ref(parent),
            "order": order,
        })
        order += 1
        node["directory_abstraction_ref"] = None if parent in {"", "."} else _dir_ref(parent)

    for record in model.get("files", []):
        if not isinstance(record, dict) or not isinstance(record.get("path"), str):
            continue
        path = _norm(record["path"])
        if path not in file_paths:
            continue
        identity = file_identity(path)
        record["structural_ref"] = identity
        record["identity_ref"] = identity
        record["observed_entity_ref"] = identity
        record["file_identity_authority"] = "file_entity_inventory"

    links[:] = [
        link for link in links
        if not (
            isinstance(link, dict)
            and link.get("link_kind") == "hierarchy"
            and link.get("hierarchy_id") in {"code_structure", "repository_structure"}
        )
    ]
    projection_by_ref = {
        node.get("structural_ref") or node.get("canonical_ref") or node.get("projection_id"): node.get("projection_id")
        for node in nodes
        if isinstance(node, dict) and node.get("projection_id")
    }
    for membership in memberships:
        parent_ref = membership.get("parent_ref")
        if not parent_ref:
            continue
        source_projection_id = projection_by_ref.get(parent_ref)
        target_projection_id = projection_by_ref.get(membership["member_ref"])
        if not source_projection_id or not target_projection_id:
            continue
        links.append({
            "projection_id": _projection_id(source_id, "directory-membership", f"{parent_ref}->{membership['member_ref']}"),
            "source_id": source_id,
            "source_projection_id": source_projection_id,
            "target_projection_id": target_projection_id,
            "link_kind": "hierarchy",
            "hierarchy_id": hierarchy_id,
            "relation_type": "abstraction_contains",
            "semantic_status": "structural",
        })

    previous = [
        item for item in model.get("hierarchies", [])
        if isinstance(item, dict) and item.get("hierarchy_id") not in {"code_structure", "repository_structure"}
    ]
    authoritative = {
        "hierarchy_id": hierarchy_id,
        "label": "Directory Structure",
        "kind": "directory",
        "default": True,
        "authority": "highest_structural_truth_within_structure_tree",
        "memberships": memberships,
    }
    model["hierarchies"] = [authoritative, *previous]
    model["active_hierarchy_id"] = hierarchy_id
    model["directory_hierarchy_id"] = hierarchy_id
    model["directory_hierarchy_authority"] = "highest_structural_truth_within_structure_tree"

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "directory_is_abstraction": True,
        "directory_identity_format": "DIR::<normalized relative path>",
        "file_identity_format": "FILE::<normalized relative path>",
        "file_identity_authority": "file_entity_inventory",
        "directory_is_file_identity_namespace_parent": False,
        "directory_participates_in_implementation_ref_resolution": False,
        "directory_hierarchy_is_structural_authority": True,
        "derived_hierarchies_map_to_directory_hierarchy": True,
        "derived_hierarchies_must_not_override_directory_membership": True,
    })

    summary = model.setdefault("summary", {})
    summary["directory_abstractions"] = len(directory_paths)
    summary["directory_hierarchy_memberships"] = len(memberships)
    summary["hierarchies"] = len(model["hierarchies"])
    return model
