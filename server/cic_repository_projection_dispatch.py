from __future__ import annotations

from typing import Any

from server.cic_repository_projection import build_cic_repository_projection as build_cic_base_projection
from server.codebase_function_property_normalization import apply_codebase_function_property_normalization
from server.cw_implementation_correspondence import apply_cw_implementation_correspondence
from server.relation_hierarchy_projection import apply_relation_hierarchy_projection


def build_cic_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Build the Structure projection after CIC has established code semantics.

    These post-passes consume already-established FILE identities, Function
    Properties and explicit canonical CW evidence. None of them is permitted to
    parse source code into a second code-semantic truth.
    """
    model = build_cic_base_projection(files, source_id=source_id)
    model = apply_codebase_function_property_normalization(model)
    model = apply_cw_implementation_correspondence(model, files)
    return apply_relation_hierarchy_projection(model)
