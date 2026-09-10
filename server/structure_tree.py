from __future__ import annotations

import copy
import hashlib
import json
from pathlib import PurePosixPath
from typing import Any

from server.structure_tree_identity import file_identity, normalize_repo_path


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


def _normalize_relative_path(value: Any) -> str:
    try:
        return normalize_repo_path(value)
    except ValueError as exc:
        raise StructureTreeError(str(exc)) from exc


def repo_structure_tree_manifest(
    *,
    repo_id: str,
    name: str,
    transport: str,
    paths: list[str],
    origin: str | None = None,
) -> dict[str, Any]:
    """Build the structural Repo Abstraction manifest.

    StructureTree is the Repo Abstraction. Acquisition transport records where
    bytes came from; it never declares whether the Repo is code, specification,
    documentation, CW, or mixed content.
    """
    if not isinstance(repo_id, str) or not repo_id.strip():
        raise StructureTreeError("Repo StructureTree requires non-empty repo_id")
    if not isinstance(name, str) or not name.strip():
        raise StructureTreeError("Repo StructureTree requires non-empty name")
    if transport not in {"directory", "github", "url"}:
        raise StructureTreeError(f"unsupported Repo acquisition transport: {transport}")

    normalized = sorted({_normalize_relative_path(path) for path in paths})
    directories: set[str] = set()
    for path in normalized:
        parent = PurePosixPath(path).parent
        while str(parent) not in {"", "."}:
            directories.add(str(parent))
            parent = parent.parent

    return {
        "kind": "structure_tree",
        "abstraction_kind": "repo",
        "repo_id": repo_id,
        "name": name.strip(),
        "source": {"transport": transport, "origin": origin},
        "directory_abstractions": [
            {
                "abstraction_id": f"DIR::{path}",
                "path": path,
                "parent_ref": None
                if str(PurePosixPath(path).parent) in {"", "."}
                else f"DIR::{PurePosixPath(path).parent}",
            }
            for path in sorted(
                directories,
                key=lambda value: (len(PurePosixPath(value).parts), value.lower()),
            )
        ],
        "file_entities": [
            {
                "entity_id": file_identity(path),
                "identity_ref": file_identity(path),
                "path": path,
                "parent_ref": None
                if str(PurePosixPath(path).parent) in {"", "."}
                else f"DIR::{PurePosixPath(path).parent}",
            }
            for path in normalized
        ],
        "directory_hierarchy_authority": "highest_structural_truth_within_structure_tree",
    }


def canonical_contract_to_structure_tree(document: Any) -> dict[str, Any]:
    """Project a canonical contract into a rebuildable StructureTree.

    This is a Structure projection boundary, not a semantic adapter. It preserves
    canonical Entity order, ids, NodeType refs and Property ids without inferring
    additional meaning. Canonical truth remains the source snapshot.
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
            raise StructureTreeError(
                f"canonical Entity {entity_id} requires properties array"
            )
        property_refs: list[str] = []
        for prop in properties:
            if not isinstance(prop, dict):
                raise StructureTreeError(
                    f"canonical Entity {entity_id} contains non-object Property"
                )
            prop_id = prop.get("id")
            if not isinstance(prop_id, str) or not prop_id:
                raise StructureTreeError(
                    f"canonical Entity {entity_id} Property requires id"
                )
            property_refs.append(prop_id)

        nodes.append({
            "tree_id": f"entity:{entity_id}",
            "canonical_ref": entity_id,
            "ordinal": ordinal,
            "name": entity.get("name"),
            "entity_type_ref": entity.get("entity_type_ref"),
            "property_refs": property_refs,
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
        raise StructureTreeError("canonicalizer requires StructureTree")
    if tree.get("source_kind") != "canonical_contract":
        raise StructureTreeError(
            "unknown source semantics remain unresolved; Repo StructureTree structure is not promoted into arbitrary canonical semantics"
        )
    snapshot = tree.get("source_snapshot")
    if not isinstance(snapshot, dict):
        raise StructureTreeError("canonical-source StructureTree requires source_snapshot")
    if tree.get("source_digest") != _digest(snapshot):
        raise StructureTreeError("StructureTree source snapshot changed after adaptation")
    return copy.deepcopy(snapshot)
