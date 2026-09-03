from __future__ import annotations

from pathlib import PurePosixPath
from typing import Any

from server.aigmos_coverage_projection import apply_coverage_sweep_abstraction_evidence
from server.aigmos_repository_adapter import build_aigmos_repository_projection
from server.codebase_comment_projection import apply_code_comment_evidence
from server.codebase_event_projection import finalize_codebase_event_projection
from server.codebase_projection import build_codebase_projection
from server.codebase_reader_rules import apply_codebase_cw_reader_rules
from server.codebase_semantic_analysis import apply_codebase_semantic_analysis
from server.directory_hierarchy_projection import apply_directory_hierarchy_authority
from server.repository_projection import (
    MAX_FILES,
    SUPPORTED_SUFFIXES,
    RepositoryProjectionError,
    build_repository_projection as build_generic_repository_projection,
)


def _safe_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("repository file path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise RepositoryProjectionError(f"repository file path must be relative and normalized: {value!r}")
    return str(path)


def build_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    if isinstance(source_id, str) and source_id.startswith("code:"):
        codebase = build_codebase_projection(files, source_id=source_id)
        codebase = apply_code_comment_evidence(codebase, files)
        codebase = apply_codebase_cw_reader_rules(codebase, files)
        codebase = apply_codebase_semantic_analysis(codebase, files)
        codebase = finalize_codebase_event_projection(codebase)
        return apply_directory_hierarchy_authority(codebase)

    if not isinstance(files, list):
        raise RepositoryProjectionError("repository projection requires files array")
    if len(files) > MAX_FILES:
        raise RepositoryProjectionError(f"repository projection supports at most {MAX_FILES} files per load")

    normalized: list[tuple[str, str]] = []
    skipped: list[dict[str, str]] = []
    seen: set[str] = set()
    for item in files:
        if not isinstance(item, dict):
            raise RepositoryProjectionError("repository file entry must be an object")
        path = _safe_path(item.get("path"))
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

    aigmos = build_aigmos_repository_projection(
        normalized,
        source_id=source_id,
        selected_files=len(files),
        skipped=skipped,
    )
    if aigmos is not None:
        enriched = apply_coverage_sweep_abstraction_evidence(aigmos, normalized)
        return apply_directory_hierarchy_authority(enriched)
    generic = build_generic_repository_projection(files, source_id=source_id)
    return apply_directory_hierarchy_authority(generic)
