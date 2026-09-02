from __future__ import annotations

import hashlib
import json
from pathlib import PurePosixPath
from typing import Any

AIGMOS_FORMAT = "AIGMOS_CANONICAL_CONTRACT"
MAIN_ABSTRACTION_MAP_ID = "AIGMos_2.0_Main_Abstraction_Map"


def _id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:16]
    return f"source:{source_id}:aigmos:{kind}:{digest}"


def _identity_id(document: Any) -> str | None:
    if not isinstance(document, dict):
        return None
    identity = document.get("identity")
    if not isinstance(identity, dict):
        return None
    value = identity.get("id")
    return value if isinstance(value, str) and value else None


def _contract_format(document: Any) -> str | None:
    if not isinstance(document, dict):
        return None
    block = document.get("format")
    if not isinstance(block, dict):
        return None
    value = block.get("contract_format")
    return value if isinstance(value, str) and value else None


def _parse(normalized: list[tuple[str, str]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for path, content in normalized:
        if PurePosixPath(path).suffix.lower() != ".json":
            result.append({"path": path, "document": None, "parse_error": None})
            continue
        try:
            result.append({"path": path, "document": json.loads(content), "parse_error": None})
        except json.JSONDecodeError as exc:
            result.append({"path": path, "document": None, "parse_error": exc})
    return result


def _file_records(parsed: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], dict[str, int]]:
    files: list[dict[str, Any]] = []
    source_kinds: dict[str, int] = {}
    for record in parsed:
        path = record["path"]
        document = record["document"]
        if PurePosixPath(path).suffix.lower() == ".md":
            kind, canonical, unresolved, contract_format = "markdown", False, 1, None
        elif record["parse_error"] is not None:
            kind, canonical, unresolved, contract_format = "unresolved_json_text", False, 1, None
        elif _contract_format(document) == AIGMOS_FORMAT:
            kind, canonical, unresolved, contract_format = "aigmos_canonical_contract", True, 0, AIGMOS_FORMAT
        elif isinstance(document, dict) and document.get("source_role") == "reconciliation":
            kind, canonical, unresolved, contract_format = "aigmos_reconciliation", False, 0, _contract_format(document)
        else:
            kind, canonical, unresolved, contract_format = "unresolved_json", False, 1, _contract_format(document)
        source_kinds[kind] = source_kinds.get(kind, 0) + 1
        files.append({
            "path": path,
            "source_kind": kind,
            "canonical": canonical,
            "contract_format": contract_format,
            "unresolved_count": unresolved,
        })
    return files, source_kinds


def _find_main_map(parsed: list[dict[str, Any]]) -> tuple[str, dict[str, Any]] | None:
    matches = [
        (record["path"], record["document"])
        for record in parsed
        if _identity_id(record["document"]) == MAIN_ABSTRACTION_MAP_ID
    ]
    return matches[0] if len(matches) == 1 else None


def _projection_tree(main_map: dict[str, Any]) -> tuple[str, dict[str, list[str]], list[str], set[str]]:
    projection = main_map.get("structure_projection")
    if not isinstance(projection, dict):
        raise ValueError("AIGMos Main Abstraction Map requires structure_projection")
    raw_tree = projection.get("tree_projection")
    if not isinstance(raw_tree, dict) or not raw_tree:
        raise ValueError("AIGMos Main Abstraction Map requires non-empty tree_projection")
    tree: dict[str, list[str]] = {}
    for parent, children in raw_tree.items():
        if not isinstance(parent, str) or not parent:
            raise ValueError("AIGMos tree parent must be a non-empty string")
        if not isinstance(children, list) or not all(isinstance(child, str) and child for child in children):
            raise ValueError(f"AIGMos tree children must be string arrays: {parent}")
        tree[parent] = list(children)

    # Mirrors tools/semantic_graph_linter.py: Universal family heads and the
    # Composition MetaModules grouping are explicit abstraction heads even
    # though their member/detail data is stored outside tree_projection.
    explicit_abstraction_heads: set[str] = set()
    meta = main_map.get("AIGMos", {}).get("Meta", {})
    for entry in meta.get("children", []) if isinstance(meta, dict) else []:
        if not isinstance(entry, dict):
            continue
        entry_id = entry.get("id")
        if entry_id == "Composition MetaModules":
            explicit_abstraction_heads.add("Composition MetaModules")
            continue
        if entry_id != "Universal MetaModules":
            continue
        nested = entry.get("children")
        if not isinstance(nested, dict):
            continue
        for family, members in nested.items():
            if not isinstance(family, str) or not family:
                continue
            if not isinstance(members, list) or not all(isinstance(member, str) and member for member in members):
                raise ValueError(f"AIGMos Universal family members must be string arrays: {family}")
            tree[family] = list(members)
            explicit_abstraction_heads.add(family)

    root = main_map.get("ecosystem_projection", {}).get("root")
    if not isinstance(root, str) or not root or root not in tree:
        raise ValueError("AIGMos Main Abstraction Map requires explicit ecosystem root")
    cross = projection.get("cross_cutting_outside_tree", [])
    if not isinstance(cross, list) or not all(isinstance(item, str) and item for item in cross):
        raise ValueError("AIGMos cross_cutting_outside_tree must be a string array")
    return root, tree, list(cross), explicit_abstraction_heads


def _depths(root: str, tree: dict[str, list[str]]) -> dict[str, int]:
    depths = {root: 0}
    queue = [root]
    while queue:
        parent = queue.pop(0)
        for child in tree.get(parent, []):
            depth = depths[parent] + 1
            if child not in depths or depth < depths[child]:
                depths[child] = depth
                queue.append(child)
    return depths


def build_aigmos_repository_projection(
    normalized: list[tuple[str, str]],
    *,
    source_id: str,
    selected_files: int,
    skipped: list[dict[str, str]],
) -> dict[str, Any] | None:
    parsed = _parse(normalized)
    main_map_match = _find_main_map(parsed)
    if main_map_match is None:
        return None
    main_map_path, main_map = main_map_match
    root, tree, cross_cutting, explicit_abstraction_heads = _projection_tree(main_map)

    labels: set[str] = set(tree)
    for children in tree.values():
        labels.update(children)
    labels.update(cross_cutting)

    abstraction_heads = set(tree) | explicit_abstraction_heads
    abstraction_heads.discard(root)

    order: list[str] = []
    for parent, children in tree.items():
        if parent not in order:
            order.append(parent)
        for child in children:
            if child not in order:
                order.append(child)
    for item in cross_cutting:
        if item not in order:
            order.append(item)

    depth = _depths(root, tree)
    projection_ids = {label: _id(source_id, "node", label) for label in labels}
    nodes: list[dict[str, Any]] = []
    for index, label in enumerate(order):
        if label not in labels:
            continue
        unresolved = label in cross_cutting
        nodes.append({
            "projection_id": projection_ids[label],
            "source_id": source_id,
            "source_path": main_map_path,
            "source_kind": "aigmos_abstraction_projection",
            "canonical_ref": None,
            "label": label,
            "structural_kind": "abstraction" if label in abstraction_heads else ("ecosystem_root" if label == root else "semantic_entity"),
            "semantic_status": "unresolved" if unresolved else "projection",
            "abstraction_head": label in abstraction_heads,
            "layout_slot": {"group": 0, "depth": depth.get(label, 1), "order": index},
        })

    links: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for parent, children in tree.items():
        for child in children:
            key = (parent, child)
            if key in seen:
                continue
            seen.add(key)
            links.append({
                "projection_id": _id(source_id, "containment", f"{parent}->{child}"),
                "source_id": source_id,
                "source_projection_id": projection_ids[parent],
                "target_projection_id": projection_ids[child],
                "link_kind": "containment",
                "semantic_status": "projection",
            })

    files, source_kinds = _file_records(parsed)
    projection = main_map["structure_projection"]
    default_visible_child_count = projection.get("default_visible_child_count", 0)
    if not isinstance(default_visible_child_count, int) or default_visible_child_count < 0:
        raise ValueError("AIGMos default_visible_child_count must be a non-negative integer")

    semantic_node_count: int | str = len(nodes)
    if any(
        isinstance(gap, dict)
        and gap.get("id") == "GAP_STRUCTURE_NODE_RECOUNT"
        and gap.get("status") == "open"
        for gap in main_map.get("gaps", [])
    ):
        semantic_node_count = "UNRESOLVED"

    return {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "aigmos-main-abstraction-map",
        "files": files,
        "nodes": nodes,
        "links": links,
        "skipped": skipped,
        "projection_policy": {
            "default_visible_child_count": default_visible_child_count,
            "default_visible": projection.get("default_visible", []),
        },
        "summary": {
            "selected_files": selected_files,
            "loaded_files": len(files),
            "skipped_files": len(skipped),
            "projected_nodes": len(nodes),
            "projected_links": len(links),
            "declared_abstractions": len(abstraction_heads),
            "abstractions_including_ecosystem_root": len(abstraction_heads) + 1,
            "semantic_node_count": semantic_node_count,
            "source_kinds": source_kinds,
        },
    }
