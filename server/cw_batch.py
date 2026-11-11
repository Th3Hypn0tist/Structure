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
    _require_expected_revision,
)
from server.cw_package_reader import read_cw_input


def create_properties_batch(
    store: CWEditorStore,
    *,
    source_id: str,
    operations: Any,
    expected_revision: str | None = None,
) -> dict[str, Any]:
    """Create canonical Properties atomically across multiple owner Entities.

    Property identity is owner-scoped: the same Property.id may be created in
    different Entities in one batch. Ownership is explicit per operation and is
    never inferred from Link direction, hierarchy, members topology, or naming.
    The complete candidate package is validated/projected exactly once.
    """
    source_id = _source_key(source_id)
    if not isinstance(operations, list) or not operations or len(operations) > 128:
        raise CWEditorError("CW Property batch requires 1..128 operations")

    normalized: list[tuple[str, dict[str, Any]]] = []
    batch_keys: set[tuple[str, str]] = set()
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
        property_id = draft.get("id")
        if not isinstance(property_id, str) or not property_id:
            raise CWEditorError(f"CW Property batch operation {index} requires Property id")
        key = (owner_ref, property_id)
        if key in batch_keys:
            raise CWEditorError(f"duplicate Property id in batch owner {owner_ref}: {property_id}")
        batch_keys.add(key)
        draft.setdefault("status", "unlocked")
        normalized.append((owner_ref, draft))

    with store._lock:
        accepted = store._files_by_source.get(source_id)
        if not accepted:
            raise CWEditorError(f"CW source is not mounted: {source_id}")
        _require_expected_revision(accepted, expected_revision)
        candidate = copy.deepcopy(accepted)
        package = read_cw_input(candidate)["package"]

        by_owner: dict[str, list[dict[str, Any]]] = {}
        for owner_ref, draft in normalized:
            if owner_ref not in package["entity_index"]:
                raise CWEditorError(f"CW Property batch owner does not resolve: {owner_ref}")
            property_id = draft["id"]
            if property_id in package["properties_by_entity"].get(owner_ref, {}):
                raise CWEditorError(f"Property id already exists in Entity {owner_ref}: {property_id}")
            by_owner.setdefault(owner_ref, []).append(draft)

        created: list[dict[str, str]] = []
        for owner_ref, drafts in by_owner.items():
            artifact_index, _document, entity = _entity_artifact(candidate, owner_ref)
            for draft in drafts:
                entity["properties"].append(draft)
                created.append({"owner_entity_ref": owner_ref, "property_id": draft["id"]})
            finalized = _serialize_entity_version(entity)
            candidate[artifact_index]["content"] = _serialize(finalized)

        projection = _project(candidate, source_id)
        # Use the same persisted all-or-nothing commit as single-Property
        # authoring; direct map assignment lost accepted batch edits on restart.
        store._commit_source_locked(source_id, candidate)

    return {
        "created_properties": created,
        "projection": projection,
    }
