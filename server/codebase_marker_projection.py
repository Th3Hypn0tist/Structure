from __future__ import annotations

from typing import Any

from server.canonical_marker_reader import parse_canonical_markers, partition_markers, resolve_file_marker_binding
from server.structure_tree_identity import file_identity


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


def _declared_file_identity(binding: dict[str, Any]) -> str | None:
    identity = binding.get("canonical_binding_ref")
    if not isinstance(identity, str) or not identity:
        return None
    return identity if identity.startswith("#FILE:") else f"#FILE:{identity}"


def apply_codebase_marker_bindings(model: dict[str, Any], files: Any) -> dict[str, Any]:
    """Attach marker evidence while keeping StructureTree path identity authoritative.

    #FILE markers in code confirm the observed FILE identity derived from the
    repository hierarchy. They never replace that identity. A mismatching FILE
    marker is an explicit identity conflict.
    """
    if not isinstance(model, dict):
        return model
    content_by_path = _content_by_path(files)
    total_markers = 0
    confirmed_files = 0
    unmarked_files = 0
    conflicting_files = 0
    surface_markers = 0

    for node in model.get("nodes", []):
        if not isinstance(node, dict) or node.get("source_kind") != "code_file":
            continue
        path = node.get("source_path")
        if not isinstance(path, str):
            continue
        observed_identity = file_identity(path)
        markers = parse_canonical_markers(content_by_path.get(path, ""), source_path=path)
        groups = partition_markers(markers)
        binding = resolve_file_marker_binding(markers)
        declared_identity = _declared_file_identity(binding)

        if binding["state"] == "SEMANTIC_CONFLICT":
            marker_state = "SEMANTIC_CONFLICT"
        elif declared_identity is None:
            marker_state = "UNMARKED"
        elif declared_identity == observed_identity:
            marker_state = "CONFIRMED"
        else:
            marker_state = "IDENTITY_CONFLICT"

        node["canonical_markers"] = markers
        node["semantic_markers"] = groups["semantic"]
        node["provenance_markers"] = groups["provenance"]
        node["unsupported_markers"] = groups["unsupported"]
        node["structural_ref"] = observed_identity
        node["identity_ref"] = observed_identity
        node["observed_entity_ref"] = observed_identity
        node["file_identity_authority"] = "repository_hierarchy"
        node["file_marker_identity_ref"] = declared_identity
        node["file_marker_identity_state"] = marker_state
        node["file_marker_identity_evidence"] = binding.get("evidence", [])

        # FILE markers are structural identity evidence. Other semantic markers
        # remain separate canonical correspondence claims whose implementation
        # scope must be proven by a language-specific resolver.
        node["surface_marker_bindings"] = [
            {**marker, "scope_resolution": "UNRESOLVED"}
            for marker in groups["semantic"]
            if marker.get("marker_type") != "FILE"
        ]
        total_markers += len(markers)
        surface_markers += len(node["surface_marker_bindings"])
        if marker_state == "CONFIRMED":
            confirmed_files += 1
        elif marker_state in {"SEMANTIC_CONFLICT", "IDENTITY_CONFLICT"}:
            conflicting_files += 1
        else:
            unmarked_files += 1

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
            record["structural_ref"] = node.get("structural_ref")
            record["identity_ref"] = node.get("identity_ref")
            record["observed_entity_ref"] = node.get("observed_entity_ref")
            record["file_marker_identity_ref"] = node.get("file_marker_identity_ref")
            record["file_marker_identity_state"] = node.get("file_marker_identity_state")

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "file_identity_authority": "repository_hierarchy",
        "file_marker_confirms_observed_identity": True,
        "file_marker_must_not_override_observed_identity": True,
        "marker_is_implementation_truth": False,
        "surface_marker_scope_is_not_guessed": True,
    })
    summary = model.setdefault("summary", {})
    summary.update({
        "canonical_markers": total_markers,
        "file_marker_confirmed": confirmed_files,
        "file_marker_unmarked": unmarked_files,
        "file_marker_conflicts": conflicting_files,
        "surface_markers": surface_markers,
    })
    return model
