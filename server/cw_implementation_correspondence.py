from __future__ import annotations

import json
from typing import Any

from server.structure_tree_identity import cw_entity_implementation_ref, file_identity, normalize_file_entity_ref


def _document(content: Any) -> dict[str, Any] | None:
    if not isinstance(content, str):
        return None
    try:
        value = json.loads(content)
    except json.JSONDecodeError:
        return None
    if not isinstance(value, dict):
        return None
    format_block = value.get("format")
    if not isinstance(format_block, dict) or format_block.get("contract_format") != "CANONICAL_CONTRACT":
        return None
    return value


def _file_inventory(files: Any) -> set[str]:
    if not isinstance(files, list):
        return set()
    result: set[str] = set()
    for item in files:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str):
            continue
        result.add(file_identity(item["path"]))
    return result


def _entity_refs(files: Any) -> dict[str, str]:
    result: dict[str, str] = {}
    if not isinstance(files, list):
        return result
    for item in files:
        if not isinstance(item, dict):
            continue
        document = _document(item.get("content"))
        if document is None:
            continue
        for entity in document.get("entities", []):
            if not isinstance(entity, dict):
                continue
            entity_id = entity.get("id")
            if not isinstance(entity_id, str) or not entity_id:
                continue
            implementation_ref = cw_entity_implementation_ref(entity.get("properties"))
            if implementation_ref is None:
                continue
            existing = result.get(entity_id)
            if existing is not None and existing != implementation_ref:
                raise ValueError(f"canonical Entity {entity_id} has conflicting implementation_ref across CW artifacts")
            result[entity_id] = implementation_ref
    return result


def _annotate_nodes(model: dict[str, Any], refs: dict[str, str], inventory: set[str]) -> tuple[int, int]:
    resolved = 0
    unresolved = 0

    def visit(value: Any) -> None:
        nonlocal resolved, unresolved
        if isinstance(value, list):
            for item in value:
                visit(item)
            return
        if not isinstance(value, dict):
            return

        canonical_ref = value.get("canonical_ref")
        if isinstance(canonical_ref, str) and canonical_ref in refs:
            implementation_ref = normalize_file_entity_ref(refs[canonical_ref])
            state = "RESOLVED" if implementation_ref in inventory else "UNRESOLVED"
            value["implementation_ref"] = implementation_ref
            value["implementation_ref_state"] = state
            value["implementation_ref_authority"] = "canonical_entity_property"
            if state == "RESOLVED":
                value["implementation_file_identity"] = implementation_ref
                resolved += 1
            else:
                value.pop("implementation_file_identity", None)
                unresolved += 1

        for key, child in value.items():
            if key in {"source_snapshot"}:
                continue
            if isinstance(child, (dict, list)):
                visit(child)

    visit(model)
    return resolved, unresolved


def apply_cw_implementation_correspondence(model: dict[str, Any], files: Any) -> dict[str, Any]:
    """Resolve canonical Entity implementation_ref strictly against FILE inventory.

    Boundaries:
    - implementation_ref comes only from canonical Entity Property evidence.
    - FILE inventory identity is FILE::<normalized repo-relative path>.
    - the physical CW artifact FILE identity is unrelated to the Entity's implementation_ref.
    - DIR abstractions and projection hierarchy never derive or modify implementation_ref.
    """
    if not isinstance(model, dict):
        return model

    inventory = _file_inventory(files)
    refs = _entity_refs(files)
    resolved, unresolved = _annotate_nodes(model, refs, inventory)

    model["file_entity_inventory"] = sorted(inventory)
    policy = model.setdefault("projection_policy", {})
    policy.update({
        "implementation_ref_authority": "canonical_entity_property",
        "implementation_ref_identity_format": "FILE::<normalized relative path>",
        "implementation_ref_requires_exact_file_inventory_match": True,
        "physical_cw_artifact_identity_is_separate": True,
        "directory_projection_must_not_derive_implementation_ref": True,
        "directory_projection_must_not_modify_implementation_ref": True,
    })
    summary = model.setdefault("summary", {})
    summary["implementation_refs_declared"] = len(refs)
    summary["implementation_refs_resolved"] = resolved
    summary["implementation_refs_unresolved"] = unresolved
    return model
