from __future__ import annotations

import copy
from typing import Any

from server.cw_editor import (
    CWEditorError,
    CWEditorStore,
    _entity_artifact,
    _project,
    _serialize,
    _serialize_entity_version,
    _source_key,
)
from server.cw_package_reader import read_cw_input


def create_properties_batch(
    store: CWEditorStore,
    *,
    source_id: str,
    operations: Any,
) -> dict[str, Any]:
    """Create canonical Properties atomically across multiple owner Entities.

    Ownership is explicit per operation. No endpoint, Link direction, hierarchy,
    members topology or other projection semantics are used to infer ownership.
    The complete candidate package is projected/validated exactly once before it
    replaces the accepted mounted source.
    """
    source_id = _source_key(source_id)
    if not isinstance(operations, list) or not operations or len(operations) > 128:
        raise CWEditorError("CW Property batch requires 1..128 operations")

    normalized: list[tuple[str, dict[str, Any]]] = []
    batch_refs: set[str] = set()
    for index, operation in enumerate(operations):
        if not isinstance(operation, dict):
            raise CWEditorError(f"CW Property batch operation {index} must be an object")
        owner_ref = operation.get("owner_entity_ref")
        prop = operation.get("property")
        if not isinstance(owner_ref, str) or not owner_ref:
            raise CWEditorError(f"CW Property batch operation {index} requires owner_entity_ref")
        if not isinstance(prop, dict):
            raise CWEditorError(f"CW Property batch operation {index} requires property object")
        draft = copy.deepcopy(prop)
        property_ref = draft.get("id")
        if not isinstance(property_ref, str) or not property_ref:
            raise CWEditorError(f"CW Property batch operation {index} requires Property id")
        if property_ref in batch_refs:
            raise CWEditorError(f"duplicate canonical Property id in batch: {property_ref}")
        batch_refs.add(property_ref)
        draft.setdefault("status", "unlocked")
        normalized.append((owner_ref, draft))

    # One editor lock, one candidate, one full package validation/projection gate.
    with store._lock:
        accepted = store._files_by_source.get(source_id)
        if not accepted:
            raise CWEditorError(f"CW source is not mounted: {source_id}")
        candidate = copy.deepcopy(accepted)
        package = read_cw_input(candidate)["package"]

        existing_refs = set(package["entity_index"]) | set(package["property_index"])
        collisions = sorted(batch_refs & existing_refs)
        if collisions:
            raise CWEditorError(f"canonical identity already exists: {collisions[0]}")

        by_owner: dict[str, list[dict[str, Any]]] = {}
        for owner_ref, draft in normalized:
            if owner_ref not in package["entity_index"]:
                raise CWEditorError(f"CW Property batch owner does not resolve: {owner_ref}")
            by_owner.setdefault(owner_ref, []).append(draft)

        created_refs: list[str] = []
        for owner_ref, drafts in by_owner.items():
            artifact_index, _document, entity = _entity_artifact(candidate, owner_ref)
            for draft in drafts:
                entity["properties"].append(draft)
                created_refs.append(draft["id"])
            finalized = _serialize_entity_version(entity)
            candidate[artifact_index]["content"] = _serialize(finalized)

        projection = _project(candidate, source_id)
        store._files_by_source[source_id] = candidate

    return {
        "created_property_refs": created_refs,
        "projection": projection,
    }
