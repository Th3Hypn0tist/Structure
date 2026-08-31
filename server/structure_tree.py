from __future__ import annotations

import copy
import hashlib
import json
from typing import Any


class StructureTreeError(ValueError):
    pass


def _digest(value: dict[str, Any]) -> str:
    encoded = json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def canonical_contract_to_structure_tree(document: Any) -> dict[str, Any]:
    """Adapt an already-canonical contract into a derived, rebuildable IR.

    The adapter validates only the structural facts required to preserve the
    source. It never invents Entity types, Link meanings, positions or other
    semantics. The complete source snapshot is retained so canonicalization is
    lossless while StructureTree remains non-authoritative and disposable.
    """
    if not isinstance(document, dict):
        raise StructureTreeError("canonical source artifact must be a JSON object")
    format_block = document.get("format")
    if not isinstance(format_block, dict):
        raise StructureTreeError("canonical source artifact requires format")
    if format_block.get("contract_format") != "CANONICAL_CONTRACT":
        raise StructureTreeError("source artifact is not CANONICAL_CONTRACT")
    identity = document.get("identity")
    if not isinstance(identity, dict):
        raise StructureTreeError("canonical source artifact requires identity")
    identity_id = identity.get("id")
    if not isinstance(identity_id, str) or not identity_id:
        raise StructureTreeError("canonical source artifact requires identity.id")
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise StructureTreeError("canonical source artifact requires entities array")

    nodes: list[dict[str, Any]] = []
    seen: set[str] = set()
    for ordinal, entity in enumerate(entities):
        if not isinstance(entity, dict):
            raise StructureTreeError("canonical Entity must be an object")
        entity_id = entity.get("id")
        if not isinstance(entity_id, str) or not entity_id:
            raise StructureTreeError("canonical Entity requires id")
        if entity_id in seen:
            raise StructureTreeError(f"duplicate canonical Entity id: {entity_id}")
        seen.add(entity_id)
        properties = entity.get("properties")
        if not isinstance(properties, list):
            raise StructureTreeError(f"canonical Entity {entity_id} requires properties array")
        nodes.append({
            "tree_id": f"entity:{entity_id}",
            "canonical_ref": entity_id,
            "ordinal": ordinal,
            "name": entity.get("name"),
            "entity_type_ref": entity.get("entity_type_ref"),
            "property_refs": [
                prop.get("id")
                for prop in properties
                if isinstance(prop, dict)
            ],
        })

    source_snapshot = copy.deepcopy(document)
    return {
        "kind": "structure_tree",
        "source_kind": "canonical_contract",
        "source_identity": copy.deepcopy(identity),
        "source_digest": _digest(source_snapshot),
        "nodes": nodes,
        "unresolved": [],
        "source_snapshot": source_snapshot,
    }


def canonicalize_structure_tree(tree: Any) -> dict[str, Any]:
    """Return canonical state represented by a canonical-source StructureTree.

    Canonicalization does not promote StructureTree metadata into semantic
    authority. For an already-canonical source, the only valid lossless result
    is the preserved canonical source snapshot itself.
    """
    if not isinstance(tree, dict) or tree.get("kind") != "structure_tree":
        raise StructureTreeError("canonicalizer requires StructureTree")
    if tree.get("source_kind") != "canonical_contract":
        raise StructureTreeError(
            "this canonicalizer supports only canonical_contract source trees; unknown source semantics remain unresolved"
        )
    snapshot = tree.get("source_snapshot")
    if not isinstance(snapshot, dict):
        raise StructureTreeError("canonical-source StructureTree requires source_snapshot")
    expected_digest = tree.get("source_digest")
    actual_digest = _digest(snapshot)
    if expected_digest != actual_digest:
        raise StructureTreeError("StructureTree source snapshot changed after adaptation")
    return copy.deepcopy(snapshot)
