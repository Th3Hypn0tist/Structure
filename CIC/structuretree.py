from __future__ import annotations

import copy
import hashlib
import json
from pathlib import PurePosixPath
from typing import Any

from CIC.cw import CWValidationError, validate_cw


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
    if not isinstance(document, dict):
        raise CICStructureTreeError("canonical source artifact must be a JSON object")
    try:
        validate_cw(document)
    except CWValidationError as exc:
        raise CICStructureTreeError(str(exc)) from exc

    identity = document["identity"]
    nodes: list[dict[str, Any]] = []
    for ordinal, entity in enumerate(document["entities"]):
        entity_id = entity["id"]
        properties = entity["properties"]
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
    if not isinstance(tree, dict) or tree.get("kind") != "structure_tree":
        raise CICStructureTreeError("canonicalizer requires StructureTree")
    if tree.get("source_kind") != "canonical_contract":
        raise CICStructureTreeError("only canonical-contract StructureTree can be canonicalized")
    snapshot = tree.get("source_snapshot")
    if not isinstance(snapshot, dict):
        raise CICStructureTreeError("canonical-source StructureTree requires source_snapshot")
    if tree.get("source_digest") != _digest(snapshot):
        raise CICStructureTreeError("StructureTree source snapshot changed after adaptation")
    validate_cw(snapshot)
    return copy.deepcopy(snapshot)
