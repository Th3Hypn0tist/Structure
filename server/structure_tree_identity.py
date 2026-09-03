from __future__ import annotations

from pathlib import PurePosixPath
from typing import Any


class StructureTreeIdentityError(ValueError):
    pass


def normalize_repo_path(value: Any) -> str:
    """Return one normalized repo-relative path used by StructureTree identity."""
    if not isinstance(value, str) or not value.strip():
        raise StructureTreeIdentityError("StructureTree FILE identity requires a non-empty repo-relative path")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise StructureTreeIdentityError(f"StructureTree FILE path must be relative and normalized: {value!r}")
    if any(":" in part for part in path.parts):
        raise StructureTreeIdentityError(f"StructureTree FILE path contains ':' which is reserved by FILE identity: {value!r}")
    return str(path)


def file_identity(path: Any) -> str:
    """Derive observed FILE identity from repository hierarchy.

    Example:
        blaa/blaa/ploo.py -> #FILE:blaa:blaa:ploo.py
    """
    normalized = normalize_repo_path(path)
    return "#FILE:" + ":".join(PurePosixPath(normalized).parts)


def file_identity_map(paths: list[str] | tuple[str, ...] | set[str]) -> dict[str, str]:
    return {normalize_repo_path(path): file_identity(path) for path in paths}


def _collect_explicit_file_identity(value: Any, result: set[str]) -> None:
    if isinstance(value, str):
        candidate = value.strip()
        if candidate.startswith("#FILE:") and len(candidate) > len("#FILE:"):
            result.add(candidate)
        return
    if isinstance(value, list):
        for item in value:
            _collect_explicit_file_identity(item, result)
        return
    if not isinstance(value, dict):
        return

    marker_type = value.get("marker_type")
    identity = value.get("identity")
    if marker_type == "FILE" and isinstance(identity, str) and identity:
        result.add(identity if identity.startswith("#FILE:") else f"#FILE:{identity}")

    marker = value.get("marker")
    if isinstance(marker, str) and marker.startswith("#FILE:"):
        result.add(marker)

    for child in value.values():
        _collect_explicit_file_identity(child, result)


def cw_property_file_identities(properties: Any) -> list[str]:
    """Resolve FILE identity only from explicit CW Property evidence.

    CW semantic entities are not assigned FILE identity from the CW JSON file's
    physical path. Their implementation/file correspondence is carried by
    canonical Properties and must be explicit.
    """
    if not isinstance(properties, list):
        return []
    result: set[str] = set()
    for property_value in properties:
        _collect_explicit_file_identity(property_value, result)
    return sorted(result)
