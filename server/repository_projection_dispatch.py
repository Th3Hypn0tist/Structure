from __future__ import annotations

from typing import Any

from server.cw_implementation_correspondence import apply_cw_implementation_correspondence
from server.repo_structure_tree import build_repo_structure_tree


def build_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build one StructureTree Repo Abstraction from acquired source files.

    Acquisition transport and content semantics are intentionally separate.
    Code/spec/docs classification happens inside the StructureTree reader rather
    than by choosing a repository/codebase source type before reading content.
    Canonical implementation_ref correspondence is resolved only after the FILE
    Entity inventory exists, so directory/projection hierarchy cannot derive it.
    """
    tree = build_repo_structure_tree(files, source_id=source_id)
    return apply_cw_implementation_correspondence(tree, files)
