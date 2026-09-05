from __future__ import annotations

import copy
import hashlib
import json
from pathlib import PurePosixPath
from typing import Any


class CICStructureTreeError(ValueError):
    pass


def _digest(value: dict[str, Any]) -> str:
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _normalize_file_ref(value: Any) -> str:
    if not isinstance(value, str) or not value.startswith("FILE::"):
        raise CICStructureTreeError(f"implementation_ref must be exact FILE:: reference: {value!r}")
    path = value[len("FILE::"):]
    pure = PurePosixPath(path.replace("\\", "/").strip())
    if pure.is_absolute() or any(part in {"", ".", ".."} for part in pure.parts):
        raise CICStructureTreeError(f"invalid FILE implementation_ref: {value!r}")
    canonical = f"FILE::{pure}"
    if canonical != value:
        raise CICStructureTreeError(f"FILE implementation_ref must be normalized exactly: {value!r}")
    return canonical


def _implementation_ref_from_property(prop: Any) -> str | None:
    if not isinstance(prop, dict):
        return None
    if prop.get("property_type_ref") == "implementation_ref" or prop.get("id") == "implementation_ref":
        value = prop.get("value")
        if isinstance(value, dict) and "value" in value:
            value = value.get("value")
        return _normalize_file_ref(value)
    if prop.get("property_type_ref") == "data":
        value = prop.get("value")
        if isinstance(value, dict) and value.get("data_type_ref") == "implementation_ref":
            return _normalize_file_ref(value.get("value"))
    return None


def _entity_implementation_ref(properties: Any) -> str | None:
    if not isinstance(properties, list):
        return None
    refs = {
        ref
        for prop in properties
        for ref in [_implementation_ref_from_property(prop)]
        if ref is not None
    }
    if len(refs) > 1:
        raise CICStructureTreeError(f"canonical Entity has conflicting implementation_ref values: {sorted(refs)}")
    return next(iter(refs), None)


def canonical_contract_to_structure_tree(document: Any) -> dict[str, Any]:
    """Adapt canonical-shaped CW source into a rebuildable StructureTree.

    This adapter proves only the structural boundary required to preserve and
    project canonical source. Full CW conformance belongs to CIC.validate_cw()
    and the independent Gate B suite.
    """
    if not isinstance(document, dict):
        raise CICStructureTreeError("canonical source artifact must be a JSON object")
    format_block = document.get("format")
    if not isinstance(format_block, dict):
        raise CICStructureTreeError("canonical source artifact requires format")
    if format_block.get("contract_format") != "CANONICAL_CONTRACT":
        raise CICStructureTreeError("source artifact is not CANONICAL_CONTRACT")

    identity = document.get("identity")
    if not isinstance(identity, dict):
        raise CICStructureTreeError("canonical source artifact requires identity")
    identity_id = identity.get("id")
    if not isinstance(identity_id, str) or not identity_id:
        raise CICStructureTreeError("canonical source artifact requires identity.id")

    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CICStructureTreeError("canonical source artifact requires entities array")

    nodes: list[dict[str, Any]] = []
    seen: set[str] = set()
    for ordinal, entity in enumerate(entities):
        if not isinstance(entity, dict):
            raise CICStructureTreeError("canonical Entity must be an object")
        entity_id = entity.get("id")
        if not isinstance(entity_id, str) or not entity_id:
            raise CICStructureTreeError("canonical Entity requires id")
        if entity_id in seen:
            raise CICStructureTreeError(f"duplicate canonical Entity id: {entity_id}")
        seen.add(entity_id)
        properties = entity.get("properties")
        if not isinstance(properties, list):
            raise CICStructureTreeError(f"canonical Entity {entity_id} requires properties array")
        implementation_ref = _entity_implementation_ref(properties)
        nodes.append({
            "tree_id": f"entity:{entity_id}",
            "canonical_ref": entity_id,
            "ordinal": ordinal,
            "name": entity.get("name"),
            "entity_type_ref": entity.get("entity_type_ref"),
            "property_refs": [prop.get("id") for prop in properties if isinstance(prop, dict)],
            "implementation_ref": implementation_ref,
            "implementation_ref_state": "DECLARED" if implementation_ref else "UNRESOLVED",
            "implementation_ref_authority": "canonical_entity_property",
        })

    source_snapshot = copy.deepcopy(document)
    return {
        "kind": "structure_tree",
        "abstraction_kind": "repo",
        "source_kind": "canonical_contract",
        "source_identity": copy.deepcopy(identity),
        "source_digest": _digest(source_snapshot),
        "nodes": nodes,
        "unresolved": [],
        "source_snapshot": source_snapshot,
    }


def canonicalize_structure_tree(tree: Any) -> dict[str, Any]:
    """Return the exact canonical source snapshot represented by StructureTree."""
    if not isinstance(tree, dict) or tree.get("kind") != "structure_tree":
        raise CICStructureTreeError("canonicalizer requires StructureTree")
    if tree.get("source_kind") != "canonical_contract":
        raise CICStructureTreeError(
            "unknown source semantics remain unresolved; Repo StructureTree structure is not promoted into arbitrary canonical semantics"
        )
    snapshot = tree.get("source_snapshot")
    if not isinstance(snapshot, dict):
        raise CICStructureTreeError("canonical-source StructureTree requires source_snapshot")
    if tree.get("source_digest") != _digest(snapshot):
        raise CICStructureTreeError("StructureTree source snapshot changed after adaptation")
    return copy.deepcopy(snapshot)
