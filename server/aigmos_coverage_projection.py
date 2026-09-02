from __future__ import annotations

import json
from typing import Any

REPOSITORY_COVERAGE_AUDIT_ID = "AIGMos_2.0_Repository_Wide_Abstraction_Coverage_Audit"


def _identity_id(document: Any) -> str | None:
    if not isinstance(document, dict):
        return None
    identity = document.get("identity")
    if not isinstance(identity, dict):
        return None
    value = identity.get("id")
    return value if isinstance(value, str) and value else None


def _find_coverage_audit(normalized: list[tuple[str, str]]) -> dict[str, Any] | None:
    matches: list[dict[str, Any]] = []
    for _, content in normalized:
        try:
            document = json.loads(content)
        except json.JSONDecodeError:
            continue
        if _identity_id(document) == REPOSITORY_COVERAGE_AUDIT_ID:
            matches.append(document)
    return matches[0] if len(matches) == 1 else None


def _strings(value: Any) -> set[str]:
    if not isinstance(value, list):
        return set()
    return {item for item in value if isinstance(item, str) and item}


def explicit_abstraction_labels(audit: dict[str, Any]) -> set[str]:
    classes = audit.get("abstraction_classes")
    if not isinstance(classes, dict):
        return set()

    labels: set[str] = set()
    architectural = classes.get("architectural_surfaces")
    if isinstance(architectural, dict):
        labels |= _strings(architectural.get("known_members"))

    universal = classes.get("universal_metamodules")
    if isinstance(universal, dict):
        for family in ("business", "platform", "gui"):
            entry = universal.get(family)
            if isinstance(entry, dict):
                labels |= _strings(entry.get("members"))

    symbols = classes.get("symbol_surfaces")
    if isinstance(symbols, dict):
        for field in ("core_language_symbols", "substrate_reserved_roots", "release_reserved_roots"):
            labels |= _strings(symbols.get(field))

    return labels


def apply_coverage_sweep_abstraction_evidence(
    projection: dict[str, Any],
    normalized: list[tuple[str, str]],
) -> dict[str, Any]:
    audit = _find_coverage_audit(normalized)
    if audit is None:
        return projection

    explicit = explicit_abstraction_labels(audit)
    matched: set[str] = set()
    for node in projection.get("nodes", []):
        if not isinstance(node, dict):
            continue
        label = node.get("label")
        if label not in explicit:
            continue
        node["abstraction_head"] = True
        node["abstraction_evidence"] = REPOSITORY_COVERAGE_AUDIT_ID
        if node.get("structural_kind") == "semantic_entity":
            node["structural_kind"] = "abstraction"
        matched.add(label)

    summary = projection.get("summary")
    if isinstance(summary, dict):
        summary["declared_abstractions"] = sum(
            1 for node in projection.get("nodes", [])
            if isinstance(node, dict) and node.get("abstraction_head") is True
        )
        summary["abstraction_count_status"] = "UNRESOLVED"
        summary["coverage_sweep_explicit_abstraction_labels"] = len(explicit)
        summary["coverage_sweep_visible_abstractions"] = len(matched)
        summary["semantic_node_count"] = "UNRESOLVED"

    projection["coverage_sweep"] = {
        "audit_id": REPOSITORY_COVERAGE_AUDIT_ID,
        "explicit_abstraction_labels": sorted(explicit),
        "visible_abstraction_labels": sorted(matched),
        "count_status": "UNRESOLVED",
    }
    return projection
