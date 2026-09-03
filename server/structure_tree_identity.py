from __future__ import annotations

from pathlib import PurePosixPath
from typing import Any


class StructureTreeIdentityError(ValueError):
    pass


def normalize_repo_path(value: Any) -> str:
    """Return one normalized repo-relative path used by FILE Entity inventory."""
    if not isinstance(value, str) or not value.strip():
        raise StructureTreeIdentityError("FILE Entity identity requires a non-empty repo-relative path")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise StructureTreeIdentityError(f"FILE Entity path must be relative and normalized: {value!r}")
    return str(path)


def file_identity(path: Any) -> str:
    """Return the canonical FILE Entity inventory identity for a repo path.

    Example:
        system/runtime/dispatch.py -> FILE::system/runtime/dispatch.py
    """
    return f"FILE::{normalize_repo_path(path)}"


def file_identity_map(paths: list[str] | tuple[str, ...] | set[str]) -> dict[str, str]:
    return {normalize_repo_path(path): file_identity(path) for path in paths}


def normalize_file_entity_ref(value: Any) -> str:
    """Validate an exact canonical FILE::<repo-relative path> Entity reference."""
    if not isinstance(value, str) or not value.startswith("FILE::"):
        raise StructureTreeIdentityError(f"implementation_ref must be an exact FILE:: Entity reference: {value!r}")
    path = value[len("FILE::"):]
    canonical = file_identity(path)
    if value != canonical:
        raise StructureTreeIdentityError(f"FILE Entity reference must be normalized exactly: {value!r}")
    return canonical


def marker_file_identity(value: Any) -> str:
    """Map #FILE marker syntax exactly to one FILE Entity inventory identity.

    Marker syntax uses ':' as the repo hierarchy separator:
        #FILE:system:runtime:dispatch.py
    resolves to:
        FILE::system/runtime/dispatch.py
    """
    if not isinstance(value, str) or not value.strip():
        raise StructureTreeIdentityError("#FILE marker identity must be a non-empty string")
    marker = value.strip()
    if marker.startswith("#FILE:"):
        marker = marker[len("#FILE:"):]
    if marker.startswith("FILE::"):
        return normalize_file_entity_ref(marker)
    parts = marker.split(":")
    if not parts or any(not part or part in {".", ".."} or "/" in part or "\\" in part for part in parts):
        raise StructureTreeIdentityError(f"invalid #FILE marker identity: {value!r}")
    return file_identity("/".join(parts))


def _implementation_ref_from_property(prop: Any) -> str | None:
    if not isinstance(prop, dict):
        return None

    # Explicit dedicated Property form.
    if prop.get("property_type_ref") == "implementation_ref" or prop.get("id") == "implementation_ref":
        value = prop.get("value")
        if isinstance(value, dict) and "value" in value:
            value = value.get("value")
        return normalize_file_entity_ref(value)

    # Canonical data Property form: data_type_ref declares implementation_ref.
    if prop.get("property_type_ref") == "data":
        value = prop.get("value")
        if isinstance(value, dict) and value.get("data_type_ref") == "implementation_ref":
            return normalize_file_entity_ref(value.get("value"))
    return None


def cw_entity_implementation_ref(properties: Any) -> str | None:
    """Resolve canonical Entity implementation_ref from explicit Property evidence.

    The physical CW JSON file path and DIR hierarchy are deliberately ignored.
    Zero implementation_ref Properties means unresolved correspondence. More than
    one distinct implementation_ref is a semantic conflict.
    """
    if not isinstance(properties, list):
        return None
    refs = {
        ref
        for prop in properties
        for ref in [_implementation_ref_from_property(prop)]
        if ref is not None
    }
    if len(refs) > 1:
        raise StructureTreeIdentityError(f"canonical Entity has conflicting implementation_ref values: {sorted(refs)}")
    return next(iter(refs), None)
