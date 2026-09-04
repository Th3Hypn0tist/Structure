from __future__ import annotations

from typing import Any

from server.cw_implementation_correspondence import apply_cw_implementation_correspondence
from server.relation_hierarchy_projection import apply_relation_hierarchy_projection
from server.repo_structure_tree import build_repo_structure_tree


def build_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build one StructureTree Repo Abstraction from acquired source files.

    Acquisition transport and content semantics are intentionally separate.
    Code/spec/docs classification happens inside the StructureTree reader rather
    than by choosing a repository/codebase source type before reading content.
    Canonical implementation_ref correspondence is resolved only after the FILE
    Entity inventory exists. Relation hierarchies are then registered over those
    shared identities so canonical Link Properties can expose their exact
    cw:<link_type_ref> topology without cloning Nodes or inferring semantics.
    """
    tree = build_repo_structure_tree(files, source_id=source_id)
    tree = apply_cw_implementation_correspondence(tree, files)
    return apply_relation_hierarchy_projection(tree)
