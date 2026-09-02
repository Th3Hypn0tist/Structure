from __future__ import annotations

import copy
import hashlib
import json
import re
from pathlib import PurePosixPath
from typing import Any

from server.structure_tree import StructureTreeError, canonical_contract_to_structure_tree


class RepositoryProjectionError(ValueError):
    pass


SUPPORTED_SUFFIXES = {".json", ".md"}
MAX_FILES = 1000
MAX_FILE_CHARS = 5_000_000


def _safe_relative_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("repository file path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise RepositoryProjectionError(f"repository file path must be relative and normalized: {value!r}")
    return str(path)


def _tree_node_id(prefix: str, pointer: str) -> str:
    return f"{prefix}:{pointer or '/'}"


def _json_pointer(parent: str, token: str) -> str:
    escaped = token.replace("~", "~0").replace("/", "~1")
    return f"{parent}/{escaped}" if parent else f"/{escaped}"


def _scalar_preview(value: Any) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        rendered = value
    else:
        rendered = json.dumps(value, ensure_ascii=False)
    return rendered if len(rendered) <= 80 else f"{rendered[:77]}..."


def generic_json_to_structure_tree(document: Any, *, source_path: str) -> dict[str, Any]:
    nodes: list[dict[str, Any]] = []

    def emit(value: Any, pointer: str, parent_tree_id: str | None, label: str, depth: int) -> None:
        tree_id = _tree_node_id("json", pointer)
        if isinstance(value, dict):
            kind = "object"
            preview = f"{{{len(value)}}}"
        elif isinstance(value, list):
            kind = "array"
            preview = f"[{len(value)}]"
        else:
            kind = "value"
            preview = _scalar_preview(value)
        nodes.append({
            "tree_id": tree_id,
            "parent_tree_id": parent_tree_id,
            "depth": depth,
            "label": label,
            "structural_kind": kind,
            "preview": preview,
            "semantic_status": "unresolved",
        })
        if isinstance(value, dict):
            for key, child in value.items():
                child_pointer = _json_pointer(pointer, str(key))
                emit(child, child_pointer, tree_id, str(key), depth + 1)
        elif isinstance(value, list):
            for index, child in enumerate(value):
                child_pointer = _json_pointer(pointer, str(index))
                emit(child, child_pointer, tree_id, f"[{index}]", depth + 1)

    emit(document, "", None, PurePosixPath(source_path).name, 0)
    return {
        "kind": "structure_tree",
        "source_kind": "unresolved_json",
        "source_path": source_path,
        "nodes": nodes,
        "unresolved": [{
            "tree_id": nodes[0]["tree_id"],
            "reason": "semantic_mapping_unresolved",
        }],
        "source_snapshot": copy.deepcopy(document),
    }


def invalid_json_to_structure_tree(text: str, *, source_path: str, error: json.JSONDecodeError) -> dict[str, Any]:
    tree_id = "json-text:/"
    return {
        "kind": "structure_tree",
        "source_kind": "unresolved_json_text",
        "source_path": source_path,
        "nodes": [{
            "tree_id": tree_id,
            "parent_tree_id": None,
            "depth": 0,
            "label": PurePosixPath(source_path).name,
            "structural_kind": "invalid_json_text",
            "preview": f"parse error at {error.lineno}:{error.colno}",
            "semantic_status": "unresolved",
        }],
        "unresolved": [{
            "tree_id": tree_id,
            "reason": "json_parse_error",
            "message": error.msg,
            "line": error.lineno,
            "column": error.colno,
        }],
        "source_text": text,
    }


def markdown_to_structure_tree(text: str, *, source_path: str) -> dict[str, Any]:
    lines = text.splitlines()
    nodes: list[dict[str, Any]] = [{
        "tree_id": "md:/",
        "parent_tree_id": None,
        "depth": 0,
        "label": PurePosixPath(source_path).name,
        "structural_kind": "document",
        "preview": f"{len(lines)} lines",
        "semantic_status": "unresolved",
        "line_start": 1,
        "line_end": max(1, len(lines)),
    }]
    heading_stack: list[tuple[int, str]] = []
    paragraph: list[tuple[int, str]] = []
    block_index = 0
    code_block: dict[str, Any] | None = None

    def current_parent() -> tuple[str, int]:
        if heading_stack:
            level, tree_id = heading_stack[-1]
            return tree_id, level
        return "md:/", 0

    def emit_block(kind: str, content: str, start: int, end: int, *, label: str | None = None) -> str:
        nonlocal block_index
        block_index += 1
        parent_id, parent_level = current_parent()
        tree_id = f"md:block:{block_index}"
        preview = content.strip().replace("\n", " ")
        if len(preview) > 100:
            preview = f"{preview[:97]}..."
        nodes.append({
            "tree_id": tree_id,
            "parent_tree_id": parent_id,
            "depth": parent_level + 1,
            "label": label or kind,
            "structural_kind": kind,
            "preview": preview,
            "semantic_status": "unresolved",
            "line_start": start,
            "line_end": end,
        })
        return tree_id

    def flush_paragraph() -> None:
        nonlocal paragraph
        if not paragraph:
            return
        emit_block(
            "paragraph",
            "\n".join(value for _, value in paragraph),
            paragraph[0][0],
            paragraph[-1][0],
        )
        paragraph = []

    for line_number, line in enumerate(lines, start=1):
        if code_block is not None:
            if line.startswith(code_block["fence"]):
                code_block["lines"].append(line)
                emit_block(
                    "code_block",
                    "\n".join(code_block["lines"]),
                    code_block["start"],
                    line_number,
                    label=code_block["language"] or "code",
                )
                code_block = None
            else:
                code_block["lines"].append(line)
            continue

        fence_match = re.match(r"^(```+|~~~+)\s*([^\s]*)?.*$", line)
        if fence_match:
            flush_paragraph()
            code_block = {
                "fence": fence_match.group(1),
                "language": fence_match.group(2) or "",
                "start": line_number,
                "lines": [line],
            }
            continue

        heading_match = re.match(r"^(#{1,6})\s+(.+?)\s*#*\s*$", line)
        if heading_match:
            flush_paragraph()
            level = len(heading_match.group(1))
            title = heading_match.group(2)
            while heading_stack and heading_stack[-1][0] >= level:
                heading_stack.pop()
            parent_id = heading_stack[-1][1] if heading_stack else "md:/"
            tree_id = f"md:heading:{line_number}"
            nodes.append({
                "tree_id": tree_id,
                "parent_tree_id": parent_id,
                "depth": level,
                "label": title,
                "structural_kind": "heading",
                "heading_level": level,
                "preview": title,
                "semantic_status": "unresolved",
                "line_start": line_number,
                "line_end": line_number,
            })
            heading_stack.append((level, tree_id))
            continue

        if not line.strip():
            flush_paragraph()
            continue

        list_match = re.match(r"^\s*(?:[-+*]|\d+\.)\s+(.+)$", line)
        if list_match:
            flush_paragraph()
            emit_block("list_item", list_match.group(1), line_number, line_number)
            continue

        paragraph.append((line_number, line))

    flush_paragraph()
    if code_block is not None:
        emit_block(
            "code_block",
            "\n".join(code_block["lines"]),
            code_block["start"],
            max(code_block["start"], len(lines)),
            label=code_block["language"] or "code",
        )

    return {
        "kind": "structure_tree",
        "source_kind": "markdown",
        "source_path": source_path,
        "nodes": nodes,
        "unresolved": [{
            "tree_id": "md:/",
            "reason": "semantic_mapping_unresolved",
        }],
        "source_text": text,
    }


def adapt_repository_source(path: str, content: str) -> dict[str, Any]:
    source_path = _safe_relative_path(path)
    if not isinstance(content, str):
        raise RepositoryProjectionError(f"repository file {source_path} content must be text")
    if len(content) > MAX_FILE_CHARS:
        raise RepositoryProjectionError(
            f"repository file exceeds {MAX_FILE_CHARS} characters: {source_path}"
        )
    suffix = PurePosixPath(source_path).suffix.lower()
    if suffix not in SUPPORTED_SUFFIXES:
        raise RepositoryProjectionError(f"unsupported repository file type: {source_path}")

    if suffix == ".md":
        return markdown_to_structure_tree(content, source_path=source_path)

    try:
        document = json.loads(content)
    except json.JSONDecodeError as exc:
        return invalid_json_to_structure_tree(content, source_path=source_path, error=exc)

    is_canonical_candidate = (
        isinstance(document, dict)
        and isinstance(document.get("format"), dict)
        and document["format"].get("contract_format") == "CANONICAL_CONTRACT"
    )
    if is_canonical_candidate:
        try:
            tree = canonical_contract_to_structure_tree(document)
            tree["source_path"] = source_path
            return tree
        except StructureTreeError as exc:
            tree = generic_json_to_structure_tree(document, source_path=source_path)
            tree["source_kind"] = "unresolved_canonical_candidate"
            tree["unresolved"].append({
                "tree_id": tree["nodes"][0]["tree_id"],
                "reason": "canonical_structure_unresolved",
                "message": str(exc),
            })
            return tree

    return generic_json_to_structure_tree(document, source_path=source_path)


def _file_key(path: str) -> str:
    return hashlib.sha256(path.encode("utf-8")).hexdigest()[:12]


def _projection_node_id(path: str, tree_id: str) -> str:
    return f"repo:{_file_key(path)}:{tree_id}"


def _canonical_projection(
    tree: dict[str, Any],
    *,
    file_index: int,
    file_node_id: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    document = tree["source_snapshot"]
    path = tree["source_path"]
    nodes: list[dict[str, Any]] = []
    links: list[dict[str, Any]] = []
    entity_node_ids: dict[str, str] = {}
    property_node_ids: dict[str, str] = {}
    order = 1

    for entity in document.get("entities", []):
        entity_id = entity["id"]
        projection_id = _projection_node_id(path, f"entity:{entity_id}")
        entity_node_ids[entity_id] = projection_id
        nodes.append({
            "projection_id": projection_id,
            "source_path": path,
            "source_kind": "canonical_contract",
            "canonical_ref": entity_id,
            "label": entity.get("name") or entity_id,
            "structural_kind": "entity",
            "semantic_status": "canonical",
            "layout_slot": {"group": file_index, "depth": 1, "order": order},
        })
        order += 1
        links.append({
            "projection_id": f"{projection_id}:contained",
            "source_projection_id": file_node_id,
            "target_projection_id": projection_id,
            "link_kind": "contains",
            "semantic_status": "derived",
        })

        for prop in entity.get("properties", []):
            prop_id = prop.get("id")
            if not isinstance(prop_id, str) or not prop_id:
                continue
            if prop.get("property_type_ref") == "link":
                continue
            prop_projection_id = _projection_node_id(path, f"property:{prop_id}")
            property_node_ids[prop_id] = prop_projection_id
            nodes.append({
                "projection_id": prop_projection_id,
                "source_path": path,
                "source_kind": "canonical_contract",
                "canonical_ref": prop_id,
                "label": prop_id,
                "structural_kind": prop.get("property_type_ref") or "property",
                "semantic_status": "canonical",
                "layout_slot": {"group": file_index, "depth": 2, "order": order},
            })
            order += 1
            links.append({
                "projection_id": f"{prop_projection_id}:owned",
                "source_projection_id": projection_id,
                "target_projection_id": prop_projection_id,
                "link_kind": "owns_property",
                "semantic_status": "derived",
            })

    canonical_targets = {**entity_node_ids, **property_node_ids}
    for entity in document.get("entities", []):
        owner_projection_id = entity_node_ids.get(entity.get("id"))
        for prop in entity.get("properties", []):
            if prop.get("property_type_ref") != "link":
                continue
            value = prop.get("value")
            if not isinstance(value, dict):
                continue
            source = canonical_targets.get(value.get("parent_ref"))
            target = canonical_targets.get(value.get("child_ref"))
            if source and target:
                links.append({
                    "projection_id": _projection_node_id(path, f"link:{prop.get('id')}"),
                    "source_projection_id": source,
                    "target_projection_id": target,
                    "link_kind": value.get("link_type_ref") or "link",
                    "semantic_status": "canonical",
                    "canonical_ref": prop.get("id"),
                })
            elif owner_projection_id:
                unresolved_id = _projection_node_id(path, f"link-unresolved:{prop.get('id')}")
                nodes.append({
                    "projection_id": unresolved_id,
                    "source_path": path,
                    "source_kind": "canonical_contract",
                    "canonical_ref": prop.get("id"),
                    "label": prop.get("id") or "Link",
                    "structural_kind": "link",
                    "semantic_status": "unresolved",
                    "layout_slot": {"group": file_index, "depth": 2, "order": order},
                })
                order += 1
                links.append({
                    "projection_id": f"{unresolved_id}:owned",
                    "source_projection_id": owner_projection_id,
                    "target_projection_id": unresolved_id,
                    "link_kind": "owns_property",
                    "semantic_status": "derived",
                })

    return nodes, links


def _structural_projection(
    tree: dict[str, Any],
    *,
    file_index: int,
    file_node_id: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    path = tree["source_path"]
    nodes: list[dict[str, Any]] = []
    links: list[dict[str, Any]] = []
    by_tree_id: dict[str, str] = {}

    for order, node in enumerate(tree.get("nodes", []), start=1):
        if node.get("parent_tree_id") is None:
            by_tree_id[node["tree_id"]] = file_node_id
            continue
        projection_id = _projection_node_id(path, node["tree_id"])
        by_tree_id[node["tree_id"]] = projection_id
        nodes.append({
            "projection_id": projection_id,
            "source_path": path,
            "source_kind": tree["source_kind"],
            "canonical_ref": None,
            "label": node.get("label") or node["tree_id"],
            "preview": node.get("preview"),
            "structural_kind": node.get("structural_kind") or "structure",
            "semantic_status": node.get("semantic_status", "unresolved"),
            "layout_slot": {
                "group": file_index,
                "depth": int(node.get("depth", 0)) + 1,
                "order": order,
            },
        })

    for node in tree.get("nodes", []):
        parent_tree_id = node.get("parent_tree_id")
        if parent_tree_id is None:
            continue
        target = by_tree_id.get(node["tree_id"])
        source = by_tree_id.get(parent_tree_id, file_node_id)
        if source and target:
            links.append({
                "projection_id": f"{target}:contained",
                "source_projection_id": source,
                "target_projection_id": target,
                "link_kind": "contains",
                "semantic_status": "derived",
            })
    return nodes, links


def build_repository_projection(files: Any) -> dict[str, Any]:
    if not isinstance(files, list):
        raise RepositoryProjectionError("repository projection requires files array")
    if len(files) > MAX_FILES:
        raise RepositoryProjectionError(f"repository projection supports at most {MAX_FILES} files per load")

    normalized: list[tuple[str, str]] = []
    seen: set[str] = set()
    skipped: list[dict[str, str]] = []
    for item in files:
        if not isinstance(item, dict):
            raise RepositoryProjectionError("repository file entry must be an object")
        path = _safe_relative_path(item.get("path"))
        if path in seen:
            raise RepositoryProjectionError(f"duplicate repository file path: {path}")
        seen.add(path)
        suffix = PurePosixPath(path).suffix.lower()
        if suffix not in SUPPORTED_SUFFIXES:
            skipped.append({"path": path, "reason": "unsupported_file_type"})
            continue
        content = item.get("content")
        if not isinstance(content, str):
            raise RepositoryProjectionError(f"repository file {path} content must be text")
        normalized.append((path, content))

    normalized.sort(key=lambda item: item[0].lower())
    trees = [adapt_repository_source(path, content) for path, content in normalized]

    projection_nodes: list[dict[str, Any]] = []
    projection_links: list[dict[str, Any]] = []
    file_records: list[dict[str, Any]] = []

    for file_index, tree in enumerate(trees):
        path = tree["source_path"]
        file_node_id = _projection_node_id(path, "file")
        canonical = tree["source_kind"] == "canonical_contract"
        file_records.append({
            "path": path,
            "source_kind": tree["source_kind"],
            "canonical": canonical,
            "unresolved_count": len(tree.get("unresolved", [])),
        })
        projection_nodes.append({
            "projection_id": file_node_id,
            "source_path": path,
            "source_kind": tree["source_kind"],
            "canonical_ref": tree.get("source_identity", {}).get("id") if canonical else None,
            "label": path,
            "structural_kind": "file",
            "semantic_status": "canonical" if canonical else "unresolved",
            "layout_slot": {"group": file_index, "depth": 0, "order": 0},
        })

        if canonical:
            nodes, links = _canonical_projection(
                tree,
                file_index=file_index,
                file_node_id=file_node_id,
            )
        else:
            nodes, links = _structural_projection(
                tree,
                file_index=file_index,
                file_node_id=file_node_id,
            )
        projection_nodes.extend(nodes)
        projection_links.extend(links)

    source_kinds: dict[str, int] = {}
    for record in file_records:
        source_kinds[record["source_kind"]] = source_kinds.get(record["source_kind"], 0) + 1

    return {
        "kind": "repository_projection_model",
        "read_only": True,
        "files": file_records,
        "nodes": projection_nodes,
        "links": projection_links,
        "skipped": skipped,
        "summary": {
            "selected_files": len(files),
            "loaded_files": len(file_records),
            "skipped_files": len(skipped),
            "projected_nodes": len(projection_nodes),
            "projected_links": len(projection_links),
            "source_kinds": source_kinds,
        },
    }
