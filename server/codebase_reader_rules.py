from __future__ import annotations

import re
from pathlib import PurePosixPath
from typing import Any

from server.codebase_projection import _import_specs, _resolve_import

CODE_STRUCTURE_HIERARCHY = "code_structure"


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


def _dir_ref(path: str) -> str:
    return f"DIR::{path}"


def _content_by_path(files: Any) -> dict[str, str]:
    result: dict[str, str] = {}
    if not isinstance(files, list):
        return result
    for item in files:
        if not isinstance(item, dict):
            continue
        path = item.get("path")
        content = item.get("content")
        if isinstance(path, str) and isinstance(content, str):
            result[path.replace("\\", "/")] = content
    return result


def _python_qualified_events(text: str) -> dict[int, str]:
    result: dict[int, str] = {}
    classes: list[tuple[int, str]] = []
    class_re = re.compile(r"^(\s*)class\s+([A-Za-z_]\w*)\b")
    def_re = re.compile(r"^(\s*)(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(")
    for line_number, line in enumerate(text.splitlines(), start=1):
        class_match = class_re.match(line)
        if class_match:
            indent = len(class_match.group(1).expandtabs(4))
            while classes and classes[-1][0] >= indent:
                classes.pop()
            classes.append((indent, class_match.group(2)))
            continue
        match = def_re.match(line)
        if not match:
            continue
        indent = len(match.group(1).expandtabs(4))
        while classes and classes[-1][0] >= indent:
            classes.pop()
        name = match.group(2)
        qualified = ".".join([item[1] for item in classes] + [name]) if classes else name
        result[line_number] = f"{qualified}()"
    return result


def _brace_spans(text: str) -> list[tuple[int, int, str]]:
    spans: list[tuple[int, int, str]] = []
    pattern = re.compile(r"\b(?:class|struct|interface|impl)\s+([A-Za-z_]\w*)[^{;]*\{")
    for match in pattern.finditer(text):
        start = text.find("{", match.start(), match.end())
        if start < 0:
            continue
        depth = 0
        for index in range(start, len(text)):
            if text[index] == "{":
                depth += 1
            elif text[index] == "}":
                depth -= 1
                if depth == 0:
                    spans.append((start, index, match.group(1)))
                    break
    return spans


def _line_start_offsets(text: str) -> list[int]:
    offsets = [0]
    for match in re.finditer("\n", text):
        offsets.append(match.end())
    return offsets


def _qualified_event_label(path: str, text: str, surface: dict[str, Any]) -> str:
    label = str(surface.get("label") or "Behavior").removesuffix("()")
    line = surface.get("line")
    if not isinstance(line, int) or line < 1:
        return f"{label}()"
    suffix = PurePosixPath(path).suffix.lower()
    if suffix == ".py":
        return _python_qualified_events(text).get(line, f"{label}()")

    lines = text.splitlines()
    source_line = lines[line - 1] if line <= len(lines) else ""
    if suffix == ".go":
        match = re.search(r"\bfunc\s+\([^)]*\*?([A-Za-z_]\w*)\)\s+([A-Za-z_]\w*)\s*\(", source_line)
        if match:
            return f"{match.group(1)}.{match.group(2)}()"
    qualified = re.search(r"([A-Za-z_]\w*(?:::[A-Za-z_]\w*)+)\s*\(", source_line)
    if qualified:
        return f"{qualified.group(1)}()"

    offsets = _line_start_offsets(text)
    position = offsets[line - 1] if line <= len(offsets) else 0
    candidates = [span for span in _brace_spans(text) if span[0] < position < span[1]]
    if candidates:
        owner = min(candidates, key=lambda item: item[1] - item[0])[2]
        if not label.startswith(f"{owner}."):
            return f"{owner}.{label}()"
    return f"{label}()"


def _hierarchy_memberships(file_paths: list[str], directory_paths: list[str]) -> list[dict[str, Any]]:
    memberships: list[dict[str, Any]] = []
    order = 0
    for path in directory_paths:
        parent = str(PurePosixPath(path).parent)
        memberships.append({
            "membership_id": f"{CODE_STRUCTURE_HIERARCHY}::{_dir_ref(path)}",
            "member_ref": _dir_ref(path),
            "member_kind": "directory",
            "parent_ref": None if parent in {"", "."} else _dir_ref(parent),
            "order": order,
        })
        order += 1
    for path in file_paths:
        parent = str(PurePosixPath(path).parent)
        memberships.append({
            "membership_id": f"{CODE_STRUCTURE_HIERARCHY}::{_file_ref(path)}",
            "member_ref": _file_ref(path),
            "member_kind": "entity",
            "parent_ref": None if parent in {"", "."} else _dir_ref(parent),
            "order": order,
        })
        order += 1
    return memberships


def apply_codebase_cw_reader_rules(model: dict[str, Any], files: Any) -> dict[str, Any]:
    if not isinstance(model, dict) or model.get("adapter") != "pure-codebase":
        return model

    content_by_path = _content_by_path(files)
    code_nodes = [node for node in model.get("nodes", []) if isinstance(node, dict) and node.get("source_kind") == "code_file"]
    directory_nodes = [node for node in model.get("nodes", []) if isinstance(node, dict) and node.get("source_kind") == "code_directory"]
    file_paths = [node["source_path"] for node in code_nodes]
    directory_paths = [node["source_path"] for node in directory_nodes]
    available = set(file_paths)

    projection_to_entity: dict[str, str] = {}
    for node in code_nodes:
        path = node["source_path"]
        entity_ref = _file_ref(path)
        node["canonical_ref"] = entity_ref
        node["entity_id"] = entity_ref
        projection_to_entity[node["projection_id"]] = entity_ref
        text = content_by_path.get(path, "")
        for surface in node.get("event_surfaces", []):
            if not isinstance(surface, dict):
                continue
            label = _qualified_event_label(path, text, surface)
            surface["label"] = label
            surface["owner_entity_ref"] = entity_ref
            surface["behavior_id"] = f"BEHAVIOR::{entity_ref}::{label}"
            surface.pop("event_id", None)

    for node in directory_nodes:
        node["canonical_ref"] = None
        node["structural_ref"] = _dir_ref(node["source_path"])
        node["semantic_node"] = False
        node["hierarchy_id"] = CODE_STRUCTURE_HIERARCHY

    for record in model.get("files", []):
        if isinstance(record, dict) and record.get("path") in available:
            record["entity_id"] = _file_ref(record["path"])
            record["canonical"] = True

    for link in model.get("links", []):
        if not isinstance(link, dict):
            continue
        if link.get("link_kind") == "contains":
            link["link_kind"] = "hierarchy"
            link["hierarchy_id"] = CODE_STRUCTURE_HIERARCHY
            link["relation_type"] = "membership"
            link["semantic_status"] = "structural"
        elif link.get("link_kind") == "dependency":
            source_ref = projection_to_entity.get(link.get("source_projection_id"))
            target_ref = projection_to_entity.get(link.get("target_projection_id"))
            if source_ref and target_ref:
                link["source_entity_ref"] = source_ref
                link["target_entity_ref"] = target_ref

    unresolved: list[dict[str, Any]] = []
    source_id = str(model.get("source_id") or "code")
    for path in file_paths:
        text = content_by_path.get(path, "")
        for import_kind, spec, line in _import_specs(path, text):
            if _resolve_import(path, spec, available) is not None:
                continue
            token = f"{_file_ref(path)}->{spec}:{import_kind}:{line}"
            unresolved.append({
                "dependency_id": f"UNRESOLVED_DEP::{source_id}::{token}",
                "source_entity_ref": _file_ref(path),
                "target_reference": spec,
                "dependency_type": "import",
                "import_kind": import_kind,
                "line": line,
                "resolution_status": "UNRESOLVED",
                "provenance": path,
            })

    memberships = _hierarchy_memberships(file_paths, directory_paths)
    model["active_hierarchy_id"] = CODE_STRUCTURE_HIERARCHY
    model["hierarchies"] = [{
        "hierarchy_id": CODE_STRUCTURE_HIERARCHY,
        "label": "Code Structure",
        "kind": "structural",
        "default": True,
        "memberships": memberships,
    }]
    model["unresolved_dependencies"] = unresolved
    model.setdefault("semantic_conflicts", [])

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "canonical_identity_rule": "one canonical Entity identity = one semantic Structure Node",
        "file_identity_format": "FILE::<normalized relative path>",
        "directory_is_semantic_node": False,
        "hierarchy_membership_does_not_duplicate_nodes": True,
        "dependency_topology_independent_of_hierarchy": True,
        "unresolved_imports_do_not_invent_entities": True,
        "default_hierarchy": CODE_STRUCTURE_HIERARCHY,
        "conflicts_attach_to_same_canonical_identity": True,
        "function_candidates_are_not_events": True,
    })

    summary = model.setdefault("summary", {})
    semantic_count = len({_file_ref(path) for path in file_paths})
    summary["projected_nodes"] = semantic_count
    summary["semantic_nodes"] = semantic_count
    summary["semantic_node_count"] = semantic_count
    summary["rendered_objects"] = len(model.get("nodes", []))
    summary["structural_directory_nodes"] = len(directory_paths)
    summary["hierarchies"] = 1
    summary["hierarchy_memberships"] = len(memberships)
    summary["unresolved_imports"] = len(unresolved)
    return model
