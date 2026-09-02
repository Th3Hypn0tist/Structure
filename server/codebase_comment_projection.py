from __future__ import annotations

import re
from pathlib import PurePosixPath
from typing import Any


def _clean_comment(lines: list[str]) -> str:
    cleaned: list[str] = []
    for line in lines:
        value = line.strip()
        value = re.sub(r"^(?://+|#+|/\*+|\*+|<!--)\s?", "", value)
        value = re.sub(r"\s?(?:\*/|-->)$", "", value)
        if value:
            cleaned.append(value)
    return "\n".join(cleaned).strip()


def _leading_comment(text: str, suffix: str) -> str | None:
    lines = text.splitlines()
    captured: list[str] = []
    in_block = False
    for line in lines[:80]:
        stripped = line.strip()
        if not stripped and not captured:
            continue
        if suffix == ".py" and stripped.startswith("#!"):
            continue
        if stripped.startswith(("//", "#")):
            captured.append(stripped)
            continue
        if stripped.startswith("/*"):
            in_block = True
            captured.append(stripped)
            if "*/" in stripped:
                in_block = False
            continue
        if in_block:
            captured.append(stripped)
            if "*/" in stripped:
                in_block = False
            continue
        if suffix == ".py" and stripped.startswith(('"""', "'''")):
            quote = stripped[:3]
            captured.append(stripped[3:])
            if stripped.count(quote) >= 2:
                captured[-1] = captured[-1].rsplit(quote, 1)[0]
                break
            for following in lines[len(captured):80]:
                if quote in following:
                    captured.append(following.split(quote, 1)[0])
                    break
                captured.append(following)
            break
        break
    value = _clean_comment(captured)
    return value or None


def _preceding_comment(text: str, line_number: int, suffix: str) -> str | None:
    lines = text.splitlines()
    index = max(0, line_number - 2)
    captured: list[str] = []
    while index >= 0 and len(captured) < 20:
        stripped = lines[index].strip()
        if not stripped:
            if captured:
                break
            index -= 1
            continue
        if stripped.startswith(("//", "#", "*", "/*")) or stripped.endswith("*/"):
            captured.append(stripped)
            index -= 1
            continue
        break
    captured.reverse()
    value = _clean_comment(captured)
    if value:
        return value

    # Python function docstring immediately inside the function body.
    if suffix == ".py" and 0 <= line_number < len(lines):
        for candidate in lines[line_number:min(len(lines), line_number + 5)]:
            stripped = candidate.strip()
            if not stripped:
                continue
            if stripped.startswith(('"""', "'''")):
                quote = stripped[:3]
                body = stripped[3:]
                if quote in body:
                    return body.split(quote, 1)[0].strip() or None
            break
    return None


def apply_code_comment_evidence(model: dict[str, Any], files: Any) -> dict[str, Any]:
    if not isinstance(model, dict) or model.get("adapter") != "pure-codebase":
        return model
    if not isinstance(files, list):
        return model

    content_by_path: dict[str, str] = {}
    for item in files:
        if not isinstance(item, dict):
            continue
        path = item.get("path")
        content = item.get("content")
        if isinstance(path, str) and isinstance(content, str):
            content_by_path[path.replace("\\", "/")] = content

    file_descriptions = 0
    event_descriptions = 0
    annotations = 0
    for node in model.get("nodes", []):
        if not isinstance(node, dict) or node.get("source_kind") != "code_file":
            continue
        path = node.get("source_path")
        text = content_by_path.get(path)
        if text is None:
            continue
        suffix = PurePosixPath(path).suffix.lower()
        description = _leading_comment(text, suffix)
        if description:
            node["description"] = description
            file_descriptions += 1

        for surface in node.get("event_surfaces", []):
            if not isinstance(surface, dict) or not isinstance(surface.get("line"), int):
                continue
            event_description = _preceding_comment(text, surface["line"], suffix)
            if event_description:
                surface["description"] = event_description
                event_descriptions += 1

        found_annotations: list[dict[str, Any]] = []
        for line_number, line in enumerate(text.splitlines(), start=1):
            match = re.search(r"\b(TODO|FIXME|NOTE)\b[:\s-]*(.*)$", line, re.IGNORECASE)
            if not match:
                continue
            found_annotations.append({
                "kind": match.group(1).upper(),
                "text": match.group(2).strip(),
                "line": line_number,
                "provenance": path,
            })
        if found_annotations:
            node["annotations"] = found_annotations
            annotations += len(found_annotations)

    summary = model.setdefault("summary", {})
    summary["file_descriptions"] = file_descriptions
    summary["event_descriptions"] = event_descriptions
    summary["code_annotations"] = annotations
    policy = model.setdefault("projection_policy", {})
    policy["comments_are_descriptive_evidence"] = True
    policy["comments_do_not_create_semantic_nodes"] = True
    return model
