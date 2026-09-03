from __future__ import annotations

import re
from typing import Any

SEMANTIC_MARKER_TYPES = frozenset({
    "FILE", "EVENT", "INTERFACE", "PROPERTY", "SCHEMA", "EFFECT", "CONSTRAINT", "REF",
})
PROVENANCE_MARKER_TYPES = frozenset({"CW", "CWREV", "CWEXPORT", "TARGET"})
SUPPORTED_MARKER_TYPES = SEMANTIC_MARKER_TYPES | PROVENANCE_MARKER_TYPES

_MARKER = re.compile(r"#([A-Z][A-Z0-9_]*)\s*:\s*([^\s]+)")
_TRAILING_WRAPPERS = ("-->", "*/")


def _clean_identity(value: str) -> str:
    identity = value.strip()
    changed = True
    while changed:
        changed = False
        for wrapper in _TRAILING_WRAPPERS:
            if identity.endswith(wrapper):
                identity = identity[: -len(wrapper)].rstrip()
                changed = True
    return identity


def parse_canonical_markers(text: Any, *, source_path: str | None = None) -> list[dict[str, Any]]:
    """Parse language-independent #TYPE:identity markers from source comments.

    The host-language comment syntax is deliberately ignored: marker text is
    searched inside each source line and retained as evidence. Unknown marker
    types are preserved rather than silently promoted into supported semantics.
    """
    if not isinstance(text, str):
        return []
    markers: list[dict[str, Any]] = []
    for line_number, line in enumerate(text.splitlines(), start=1):
        for match in _MARKER.finditer(line):
            marker_type = match.group(1)
            identity = _clean_identity(match.group(2))
            if not identity:
                continue
            if marker_type in SEMANTIC_MARKER_TYPES:
                marker_class = "semantic"
                resolution_status = "DECLARED"
            elif marker_type in PROVENANCE_MARKER_TYPES:
                marker_class = "provenance"
                resolution_status = "DECLARED"
            else:
                marker_class = "unsupported"
                resolution_status = "UNRESOLVED"
            markers.append({
                "marker": f"#{marker_type}:{identity}",
                "marker_type": marker_type,
                "identity": identity,
                "marker_class": marker_class,
                "resolution_status": resolution_status,
                "line": line_number,
                "source_path": source_path,
            })
    return markers


def resolve_file_marker_binding(markers: Any) -> dict[str, Any]:
    file_markers = [
        marker for marker in markers or []
        if isinstance(marker, dict) and marker.get("marker_type") == "FILE" and marker.get("identity")
    ]
    identities = []
    for marker in file_markers:
        identity = str(marker["identity"])
        if identity not in identities:
            identities.append(identity)
    if not identities:
        return {
            "state": "UNRESOLVED",
            "canonical_binding_ref": None,
            "marker_type": "FILE",
            "evidence": [],
        }
    if len(identities) > 1:
        return {
            "state": "SEMANTIC_CONFLICT",
            "canonical_binding_ref": None,
            "marker_type": "FILE",
            "candidate_refs": identities,
            "evidence": file_markers,
        }
    return {
        "state": "BOUND",
        "canonical_binding_ref": identities[0],
        "marker_type": "FILE",
        "evidence": file_markers,
    }


def partition_markers(markers: Any) -> dict[str, list[dict[str, Any]]]:
    result = {"semantic": [], "provenance": [], "unsupported": []}
    for marker in markers or []:
        if not isinstance(marker, dict):
            continue
        result.setdefault(str(marker.get("marker_class") or "unsupported"), []).append(marker)
    return result
