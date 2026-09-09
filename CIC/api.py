from __future__ import annotations

import json
from pathlib import Path

from CIC.api_legacy import *  # noqa: F401,F403
from CIC import api_legacy as _legacy
from CIC.cw import ingest_cw
from CIC.cw_version import finalize_cw_for_write, serialize_entity, verify_cw_versions


def _stamp_created_shards(cw_folder: Path) -> None:
    """Finalize newly created CW Entity shards only after the assembled CW validates."""
    assembled = ingest_cw(cw_folder)
    finalized = finalize_cw_for_write(assembled)
    entities = {
        entity["id"]: entity
        for entity in finalized.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    }

    manifest_path = cw_folder / "model.cw"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    for record in manifest.get("shards", []):
        if not isinstance(record, dict):
            continue
        entity_ref = record.get("entity_ref")
        artifact_ref = record.get("artifact_ref")
        entity = entities.get(entity_ref)
        if entity is None or not isinstance(artifact_ref, str):
            raise ValueError(f"CW version finalization cannot resolve shard: {record!r}")
        shard_path = cw_folder / Path(artifact_ref)
        shard_path.write_text(serialize_entity(entity), encoding="utf-8")

    verify_cw_versions(ingest_cw(cw_folder))


def import_folder(*args, **kwargs):
    """Create CW through the legacy importer, then validate and finalize Entity versions."""
    result = _legacy.import_folder(*args, **kwargs)
    _stamp_created_shards(result.cw_folder)
    return result
