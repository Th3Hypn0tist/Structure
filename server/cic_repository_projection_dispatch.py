from __future__ import annotations

import json
from pathlib import PurePosixPath
from typing import Any

from CIC import validate_cw
from server.cic_repository_projection import build_cic_repository_projection as build_cic_base_projection
from server.codebase_function_property_normalization import apply_codebase_function_property_normalization
from server.cw_implementation_correspondence import apply_cw_implementation_correspondence
from server.relation_hierarchy_projection import apply_relation_hierarchy_projection


def _validated_cw_correspondence_files(files: Any) -> Any:
    """Preserve the complete FILE inventory but expose canonical content only from .cw.

    `cw_implementation_correspondence` historically recognizes canonical payloads
    by content. The CIC ingress contract is stricter: only `.cw` is CW. All other
    source files therefore keep their path for FILE identity resolution while
    their content is hidden from canonical correspondence.
    """
    if not isinstance(files, list):
        return files

    result: list[Any] = []
    for item in files:
        if not isinstance(item, dict):
            result.append(item)
            continue
        path = item.get("path")
        content = item.get("content")
        if isinstance(path, str) and PurePosixPath(path).suffix.lower() == ".cw":
            if not isinstance(content, str):
                raise ValueError(f"CW artifact content must be text: {path}")
            try:
                document = json.loads(content)
            except json.JSONDecodeError as exc:
                raise ValueError(f"invalid CW JSON serialization in {path}: {exc}") from exc
            if not isinstance(document, dict):
                raise ValueError(f"CW root must be an object: {path}")
            validate_cw(document)
            result.append(dict(item))
        else:
            masked = dict(item)
            masked["content"] = ""
            result.append(masked)
    return result


def _semantic_link_signature(record: dict[str, Any]) -> tuple[Any, ...]:
    return (
        record.get("property_type_ref"),
        record.get("ruleset_ref"),
        record.get("status"),
        record.get("link_type_ref"),
        record.get("parent_ref"),
        record.get("child_ref"),
        json.dumps(record.get("value"), sort_keys=True, ensure_ascii=False, separators=(",", ":")),
    )


def _merge_canonical_relation_records(
    cic_records: Any,
    external_records: Any,
) -> list[dict[str, Any]]:
    merged: dict[str, dict[str, Any]] = {}
    anonymous: list[dict[str, Any]] = []

    for source_name, records in (("CIC_CW", cic_records), ("EXTERNAL_CW", external_records)):
        if not isinstance(records, list):
            continue
        for record in records:
            if not isinstance(record, dict):
                continue
            property_id = record.get("property_id")
            if not isinstance(property_id, str) or not property_id:
                anonymous.append(dict(record))
                continue
            existing = merged.get(property_id)
            if existing is None:
                stored = dict(record)
                stored.setdefault("origin", source_name)
                merged[property_id] = stored
                continue
            if _semantic_link_signature(existing) != _semantic_link_signature(record):
                raise ValueError(
                    f"canonical Link identity conflict for {property_id}: same identity has different semantics"
                )

            # Same canonical truth may arrive through both active CIC CW and an
            # explicit .cw artifact. Keep one identity and preserve the stronger
            # endpoint-resolution evidence when available.
            if existing.get("endpoint_resolution_state") != "RESOLVED" and record.get("endpoint_resolution_state") == "RESOLVED":
                upgraded = dict(record)
                upgraded["origin"] = existing.get("origin") or source_name
                merged[property_id] = upgraded

    result = list(merged.values()) + anonymous
    return sorted(result, key=lambda item: str(item.get("property_id") or "").lower())


def build_cic_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build Structure projection from one CIC semantic import chain.

    CIC establishes the active code semantics. Post-passes may bind explicit
    external `.cw` artifacts and derive topologies, but they cannot parse source
    code into another semantic truth. Canonical Link identity is merged by exact
    Property id; equal truth is deduplicated and conflicting truth is rejected.
    """
    model = build_cic_base_projection(files, source_id=source_id)
    model = apply_codebase_function_property_normalization(model)

    cic_records = model.get("cic_canonical_relation_records", model.get("canonical_relation_records", []))
    correspondence_files = _validated_cw_correspondence_files(files)
    model = apply_cw_implementation_correspondence(model, correspondence_files)
    external_records = model.get("canonical_relation_records", [])
    model["canonical_relation_records"] = _merge_canonical_relation_records(cic_records, external_records)

    summary = model.setdefault("summary", {})
    summary["canonical_relation_records"] = len(model["canonical_relation_records"])
    summary["canonical_relation_records_resolved"] = sum(
        1 for item in model["canonical_relation_records"] if item.get("endpoint_resolution_state") == "RESOLVED"
    )
    summary["canonical_relation_records_unresolved"] = sum(
        1 for item in model["canonical_relation_records"] if item.get("endpoint_resolution_state") != "RESOLVED"
    )
    model.setdefault("projection_policy", {}).update({
        "cw_correspondence_requires_cw_extension": True,
        "json_content_sniffing_cannot_create_cw_truth": True,
        "canonical_link_records_merge_by_property_identity": True,
        "canonical_link_identity_conflict_is_rejected": True,
    })
    return apply_relation_hierarchy_projection(model)
