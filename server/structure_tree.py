from __future__ import annotations

from pathlib import PurePosixPath
from typing import Any

from CIC.structuretree import (
    CICStructureTreeError,
    canonical_contract_to_structure_tree as cic_canonical_contract_to_structure_tree,
    canonicalize_structure_tree as cic_canonicalize_structure_tree,
)
from server.structure_tree_identity import file_identity, normalize_repo_path


class StructureTreeError(ValueError):
    pass


def _normalize_relative_path(value: Any) -> str:
    try:
        return normalize_repo_path(value)
    except ValueError as exc:
        raise StructureTreeError(str(exc)) from exc


def repo_structure_tree_manifest(*, repo_id: str, name: str, transport: str, paths: list[str], origin: str | None = None) -> dict[str, Any]:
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
                "parent_ref": None if str(PurePosixPath(path).parent) in {"", "."} else f"DIR::{PurePosixPath(path).parent}",
            }
            for path in sorted(directories, key=lambda value: (len(PurePosixPath(value).parts), value.lower()))
        ],
        "file_entities": [
            {
                "entity_id": file_identity(path),
                "identity_ref": file_identity(path),
                "path": path,
                "parent_ref": None if str(PurePosixPath(path).parent) in {"", "."} else f"DIR::{PurePosixPath(path).parent}",
            }
            for path in normalized
        ],
        "directory_hierarchy_authority": "highest_structural_truth_within_structure_tree",
    }


def canonical_contract_to_structure_tree(document: Any) -> dict[str, Any]:
    """Structure compatibility wrapper for the shared CIC CW ingestion path."""
    try:
        return cic_canonical_contract_to_structure_tree(document)
    except CICStructureTreeError as exc:
        raise StructureTreeError(str(exc)) from exc


def canonicalize_structure_tree(tree: Any) -> dict[str, Any]:
    """Structure compatibility wrapper for CIC StructureTree canonicalization."""
    try:
        return cic_canonicalize_structure_tree(tree)
    except CICStructureTreeError as exc:
        raise StructureTreeError(str(exc)) from exc
