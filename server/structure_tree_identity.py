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
    """Derive FILE identity from repository hierarchy, never from semantic inference.

    Example:
        blaa/blaa/ploo.py -> #FILE:blaa:blaa:ploo.py
    """
    normalized = normalize_repo_path(path)
    return "#FILE:" + ":".join(PurePosixPath(normalized).parts)


def file_identity_map(paths: list[str] | tuple[str, ...] | set[str]) -> dict[str, str]:
    return {normalize_repo_path(path): file_identity(path) for path in paths}
