from __future__ import annotations

from typing import Any

from server.canonical_marker_reader import parse_canonical_markers, partition_markers, resolve_file_marker_binding


def _content_by_path(files: Any) -> dict[str, str]:
    if not isinstance(files, list):
        return {}
    result: dict[str, str] = {}
    for item in files:
        if not isinstance(item, dict):
            continue
        path = item.get("path")
        content = item.get("content")
        if isinstance(path, str) and isinstance(content, str):
            result[path.replace("\\", "/")] = content
    return result


def apply_codebase_marker_bindings(model: dict[str, Any], files: Any) -> dict[str, Any]:
    """Attach DECLARED CW marker evidence without mutating OBSERVED identity/semantics."""
    if not isinstance(model, dict):
        return model
    content_by_path = _content_by_path(files)
    total_markers = 0
    bound_files = 0
    unresolved_files = 0
    conflicting_files = 0
    surface_markers = 0

    for node in model.get("nodes", []):
        if not isinstance(node, dict) or node.get("source_kind") != "code_file":
            continue
        path = node.get("source_path")
        if not isinstance(path, str):
            continue
        markers = parse_canonical_markers(content_by_path.get(path, ""), source_path=path)
        groups = partition_markers(markers)
        binding = resolve_file_marker_binding(markers)
        node["canonical_markers"] = markers
        node["semantic_markers"] = groups["semantic"]
        node["provenance_markers"] = groups["provenance"]
        node["unsupported_markers"] = groups["unsupported"]
        node["canonical_binding_ref"] = binding.get("canonical_binding_ref")
        node["canonical_binding_state"] = binding["state"]
        node["canonical_binding_evidence"] = binding.get("evidence", [])
        node["observed_entity_ref"] = node.get("entity_id") or node.get("canonical_ref")

        # Surface markers are preserved as DECLARED evidence. Their exact code
        # scope is intentionally unresolved until a language-specific scope
        # resolver proves the annotated implementation surface.
        node["surface_marker_bindings"] = [
            {**marker, "scope_resolution": "UNRESOLVED"}
            for marker in groups["semantic"]
            if marker.get("marker_type") != "FILE"
        ]
        total_markers += len(markers)
        surface_markers += len(node["surface_marker_bindings"])
        if binding["state"] == "BOUND":
            bound_files += 1
        elif binding["state"] == "SEMANTIC_CONFLICT":
            conflicting_files += 1
        else:
            unresolved_files += 1

    for record in model.get("files", []):
        if not isinstance(record, dict):
            continue
        path = record.get("path")
        node = next(
            (
                candidate for candidate in model.get("nodes", [])
                if isinstance(candidate, dict)
                and candidate.get("source_kind") == "code_file"
                and candidate.get("source_path") == path
            ),
            None,
        )
        if node:
            record["observed_entity_ref"] = node.get("observed_entity_ref")
            record["canonical_binding_ref"] = node.get("canonical_binding_ref")
            record["canonical_binding_state"] = node.get("canonical_binding_state")

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "marker_exact_identity_precedence": True,
        "marker_is_implementation_truth": False,
        "observed_identity_and_canonical_binding_are_separate": True,
        "missing_marker_binding_is_unresolved": True,
        "surface_marker_scope_is_not_guessed": True,
    })
    summary = model.setdefault("summary", {})
    summary.update({
        "canonical_markers": total_markers,
        "file_marker_bindings": bound_files,
        "file_marker_unresolved": unresolved_files,
        "file_marker_conflicts": conflicting_files,
        "surface_markers": surface_markers,
    })
    return model
