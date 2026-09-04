from __future__ import annotations

from typing import Any

from server.codebase_function_property_normalization import apply_codebase_function_property_normalization
from server.cw_implementation_correspondence import apply_cw_implementation_correspondence
from server.relation_hierarchy_projection import apply_relation_hierarchy_projection
from server.repo_structure_tree import build_repo_structure_tree


def build_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build one StructureTree Repo Abstraction from acquired source files.

    Acquisition transport and content semantics are intentionally separate.
    Code/spec/docs classification happens inside the StructureTree reader rather
    than by choosing a repository/codebase source type before reading content.
    Reader-internal implementation Function objects are normalized back onto
    their owning FILE Nodes as Properties before the StructureTree leaves the
    importer boundary. Canonical implementation_ref correspondence is resolved
    only after the FILE Entity inventory exists. Relation hierarchies are then
    registered over those FILE identities so canonical Link Properties can
    expose their exact cw:<link_type_ref> topology without cloning Nodes or
    inventing semantic identities.
    """
    tree = build_repo_structure_tree(files, source_id=source_id)
    tree = apply_codebase_function_property_normalization(tree)
    tree = apply_cw_implementation_correspondence(tree, files)
    return apply_relation_hierarchy_projection(tree)
