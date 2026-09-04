from __future__ import annotations

import hashlib
import json
from pathlib import PurePosixPath
from typing import Any, Iterable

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
        elif isinstance(document, dict) and document.get("source_role") in {
            "reconciliation", "reconciliation_rule", "coverage_audit"
        }:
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
    # The specialized AIGMos reader consumes the explicit legacy projection helper.
    # Identity alone is not enough to select this reader: newer/reconciled Main Map
    # artifacts may intentionally omit structure_projection and must remain ordinary
    # specification evidence instead of aborting the enclosing Repo StructureTree.
    matches = [
        (record["path"], record["document"])
        for record in parsed
        if _identity_id(record["document"]) == MAIN_ABSTRACTION_MAP_ID
        and isinstance(record["document"], dict)
        and isinstance(record["document"].get("structure_projection"), dict)
    ]
    return matches[0] if len(matches) == 1 else None


def _walk(value: Any) -> Iterable[dict[str, Any]]:
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from _walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from _walk(child)


def _coverage_records(parsed: list[dict[str, Any]]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for source in parsed:
        document = source["document"]
        if not isinstance(document, dict):
            continue
        for item in _walk(document):
            if (
                isinstance(item.get("entity_id"), str)
                and item.get("entity_id")
                and isinstance(item.get("label"), str)
                and item.get("label")
                and isinstance(item.get("coverage"), dict)
            ):
                records.append({**item, "_source_path": source["path"]})
    return records


def _identity_candidates_by_label(parsed: list[dict[str, Any]], coverage_records: list[dict[str, Any]]) -> dict[str, set[str]]:
    candidates: dict[str, set[str]] = {}

    def add(label: Any, identity: Any) -> None:
        if isinstance(label, str) and label and isinstance(identity, str) and identity:
            candidates.setdefault(label, set()).add(identity)

    for record in coverage_records:
        add(record.get("label"), record.get("entity_id"))

    # Reconciliation audits often provide exact identity + display label pairs
    # before a full surface coverage record exists. These are explicit evidence,
    # not filename/path inference.
    for source in parsed:
        document = source["document"]
        if not isinstance(document, dict):
            continue
        for item in _walk(document):
            if "identity" in item and "label" in item and isinstance(item.get("identity"), str):
                add(item.get("label"), item.get("identity"))
            if "basis_identity" in item and "head" in item:
                add(item.get("head"), item.get("basis_identity"))
    return candidates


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


def _terminal_projection_label(path_or_label: str, labels: set[str]) -> str | None:
    if path_or_label in labels:
        return path_or_label
    parts = [part for part in path_or_label.split("/") if part]
    for part in reversed(parts):
        if part in labels:
            return part
    return None


def _event_surface(label: str, *, coverage: str, provenance: str, materialized: bool) -> dict[str, Any]:
    return {
        "label": label,
        "coverage": coverage,
        "provenance": provenance,
        "materialized": materialized,
    }


def _attach_surface_evidence(
    nodes: list[dict[str, Any]],
    coverage_records: list[dict[str, Any]],
    parsed: list[dict[str, Any]],
) -> tuple[dict[str, str], int]:
    node_by_identity = {
        node["canonical_ref"]: node
        for node in nodes
        if isinstance(node.get("canonical_ref"), str) and node.get("canonical_ref")
    }
    event_count = 0

    for record in coverage_records:
        node = node_by_identity.get(record["entity_id"])
        if node is None:
            continue
        coverage = record.get("coverage") if isinstance(record.get("coverage"), dict) else {}
        node["surface_coverage"] = dict(coverage)
        node["coverage_source"] = record.get("_source_path")
        evidence = record.get("evidence") if isinstance(record.get("evidence"), dict) else {}
        event_coverage = coverage.get("events", "UNRESOLVED")
        node["event_coverage"] = event_coverage
        node.setdefault("event_surfaces", [])
        explicit = evidence.get("event_semantics")
        if isinstance(explicit, list):
            for item in explicit:
                if isinstance(item, str) and item:
                    node["event_surfaces"].append(_event_surface(
                        item,
                        coverage=event_coverage,
                        provenance=record.get("_source_path", "coverage audit"),
                        materialized=False,
                    ))
                    event_count += 1

    # Structured behavior.events are authoritative materialization when present.
    for source in parsed:
        document = source["document"]
        identity = _identity_id(document)
        node = node_by_identity.get(identity)
        if node is None or not isinstance(document, dict):
            continue
        behavior = document.get("behavior")
        events = behavior.get("events") if isinstance(behavior, dict) else None
        if not isinstance(events, list) or not events:
            continue
        node.setdefault("event_surfaces", [])
        for index, event in enumerate(events):
            if isinstance(event, dict):
                label = next((event.get(key) for key in ("name", "id", "event_type_ref", "type") if isinstance(event.get(key), str) and event.get(key)), None)
                label = label or f"Event {index + 1}"
            elif isinstance(event, str) and event:
                label = event
            else:
                continue
            node["event_surfaces"].append(_event_surface(
                label,
                coverage="MATERIALIZED",
                provenance=source["path"],
                materialized=True,
            ))
            event_count += 1

    return node_by_identity, event_count


def _append_dependency_links(
    *,
    source_id: str,
    links: list[dict[str, Any]],
    parsed: list[dict[str, Any]],
    coverage_records: list[dict[str, Any]],
    node_by_identity: dict[str, dict[str, Any]],
) -> tuple[int, int]:
    seen: set[tuple[str, str, str]] = {
        (link["source_projection_id"], link["target_projection_id"], str(link.get("dependency_type") or link.get("relation_type") or link.get("link_kind")))
        for link in links
    }
    projected = 0
    unresolved = 0

    def add(source_ref: str, target_ref: str, dependency_type: str, provenance: str, *, required: Any = None, scope: Any = None, semantic_status: str = "canonical") -> None:
        nonlocal projected, unresolved
        source_node = node_by_identity.get(source_ref)
        target_node = node_by_identity.get(target_ref)
        if source_node is None or target_node is None:
            unresolved += 1
            return
        key = (source_node["projection_id"], target_node["projection_id"], dependency_type)
        if key in seen:
            return
        seen.add(key)
        link = {
            "projection_id": _id(source_id, "dependency", f"{source_ref}->{target_ref}:{dependency_type}:{provenance}"),
            "source_id": source_id,
            "source_projection_id": source_node["projection_id"],
            "target_projection_id": target_node["projection_id"],
            "link_kind": "dependency",
            "dependency_type": dependency_type,
            "semantic_status": semantic_status,
            "provenance": provenance,
        }
        if isinstance(required, bool):
            link["required"] = required
        if isinstance(scope, str) and scope:
            link["scope"] = scope
        links.append(link)
        projected += 1

    # Fully structured dependency records.
    for source in parsed:
        document = source["document"]
        if not isinstance(document, dict):
            continue
        structure = document.get("structure")
        dependencies = structure.get("dependencies") if isinstance(structure, dict) else None
        if not isinstance(dependencies, list):
            continue
        for dependency in dependencies:
            if not isinstance(dependency, dict):
                continue
            source_ref = dependency.get("source_ref")
            target_ref = dependency.get("target_ref")
            dependency_type = dependency.get("dependency_type")
            if not all(isinstance(value, str) and value for value in (source_ref, target_ref, dependency_type)):
                unresolved += 1
                continue
            add(
                source_ref,
                target_ref,
                dependency_type,
                source["path"],
                required=dependency.get("required"),
                scope=dependency.get("scope"),
            )

    # Coverage audits may contain exact identity dependency targets even when the
    # pre-CCF definition has not yet materialized structure.dependencies.
    for record in coverage_records:
        source_ref = record["entity_id"]
        evidence = record.get("evidence") if isinstance(record.get("evidence"), dict) else {}
        targets = evidence.get("dependencies")
        if not isinstance(targets, list):
            continue
        for target_ref in targets:
            if not isinstance(target_ref, str) or not target_ref:
                continue
            add(
                source_ref,
                target_ref,
                "dependency_evidence",
                record.get("_source_path", "coverage audit"),
                semantic_status="projection_evidence",
            )

    return projected, unresolved


def _append_cross_boundary_relations(
    *,
    source_id: str,
    main_map: dict[str, Any],
    labels: set[str],
    projection_ids: dict[str, str],
    links: list[dict[str, Any]],
) -> tuple[int, int]:
    projected = 0
    unresolved = 0
    for index, relation in enumerate(main_map.get("cross_boundary_relations", [])):
        if not isinstance(relation, dict):
            continue
        source_value = relation.get("source")
        target_value = relation.get("target")
        relation_type = relation.get("relation")
        if not all(isinstance(value, str) and value for value in (source_value, target_value, relation_type)):
            unresolved += 1
            continue
        source_label = _terminal_projection_label(source_value, labels)
        target_label = _terminal_projection_label(target_value, labels)
        if source_label is None or target_label is None:
            unresolved += 1
            continue
        links.append({
            "projection_id": _id(source_id, "relation", f"{index}:{source_value}->{target_value}:{relation_type}"),
            "source_id": source_id,
            "source_projection_id": projection_ids[source_label],
            "target_projection_id": projection_ids[target_label],
            "link_kind": "relation",
            "relation_type": relation_type,
            "semantic_status": "projection_evidence",
            "provenance": "Main Abstraction Map cross_boundary_relations",
        })
        projected += 1
    return projected, unresolved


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

    coverage_records = _coverage_records(parsed)
    identity_candidates = _identity_candidates_by_label(parsed, coverage_records)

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
    coverage_by_identity = {record["entity_id"]: record for record in coverage_records}
    for index, label in enumerate(order):
        if label not in labels:
            continue
        candidates = identity_candidates.get(label, set())
        canonical_ref = next(iter(candidates)) if len(candidates) == 1 else None
        unresolved = label in cross_cutting or len(candidates) > 1
        coverage_record = coverage_by_identity.get(canonical_ref) if canonical_ref else None
        node = {
            "projection_id": projection_ids[label],
            "source_id": source_id,
            "source_path": main_map_path,
            "source_kind": "aigmos_abstraction_projection",
            "canonical_ref": canonical_ref,
            "label": label,
            "structural_kind": "abstraction" if label in abstraction_heads else ("ecosystem_root" if label == root else "semantic_entity"),
            "semantic_status": "unresolved" if unresolved else ("canonical" if canonical_ref else "projection"),
            "abstraction_head": label in abstraction_heads,
            "layout_slot": {"group": 0, "depth": depth.get(label, 1), "order": index},
            "event_surfaces": [],
        }
        if coverage_record:
            node["surface_coverage"] = dict(coverage_record["coverage"])
            node["coverage_source"] = coverage_record.get("_source_path")
        nodes.append(node)

    links: list[dict[str, Any]] = []
    for parent, children in tree.items():
        for child in children:
            links.append({
                "projection_id": _id(source_id, "containment", f"{parent}->{child}"),
                "source_id": source_id,
                "source_projection_id": projection_ids[parent],
                "target_projection_id": projection_ids[child],
                "link_kind": "containment",
                "semantic_status": "projection",
            })

    node_by_identity, event_surface_count = _attach_surface_evidence(nodes, coverage_records, parsed)
    dependency_count, unresolved_dependencies = _append_dependency_links(
        source_id=source_id,
        links=links,
        parsed=parsed,
        coverage_records=coverage_records,
        node_by_identity=node_by_identity,
    )
    relation_count, unresolved_relations = _append_cross_boundary_relations(
        source_id=source_id,
        main_map=main_map,
        labels=labels,
        projection_ids=projection_ids,
        links=links,
    )

    files, source_kinds = _file_records(parsed)
    projection = main_map["structure_projection"]
    default_visible_child_count = projection.get("default_visible_child_count", 0)
    if not isinstance(default_visible_child_count, int) or default_visible_child_count < 0:
        raise ValueError("AIGMos default_visible_child_count must be a non-negative integer")

    # The abstraction-coverage-sweep explicitly keeps final node/abstraction
    # recount open. This count is the current projection-head count only.
    semantic_node_count: int | str = "UNRESOLVED"
    abstraction_count_status = "UNRESOLVED"

    return {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "aigmos-abstraction-coverage-sweep",
        "files": files,
        "nodes": nodes,
        "links": links,
        "skipped": skipped,
        "projection_policy": {
            "default_visible_child_count": default_visible_child_count,
            "default_visible": projection.get("default_visible", []),
            "entity_node_alignment": "one resolved canonical Entity identity = one semantic Node",
            "internal_surfaces_do_not_inflate_node_count": True,
        },
        "summary": {
            "selected_files": selected_files,
            "loaded_files": len(files),
            "skipped_files": len(skipped),
            "projected_nodes": len(nodes),
            "projected_links": len(links),
            "declared_abstractions": len(abstraction_heads),
            "abstraction_count_status": abstraction_count_status,
            "semantic_node_count": semantic_node_count,
            "projected_dependencies": dependency_count,
            "unresolved_dependencies": unresolved_dependencies,
            "projected_relations": relation_count,
            "unresolved_relations": unresolved_relations,
            "event_surfaces": event_surface_count,
            "source_kinds": source_kinds,
        },
    }
