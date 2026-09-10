from __future__ import annotations

import copy
import json

from CIC import import_files


def sharded_cw_upload(
    *,
    source_path: str = "pkg/service.py",
    source_text: str = "def handle(value):\n    return value\n",
) -> list[dict[str, str]]:
    """Build a valid sharded CW upload without CIC private serializer helpers."""
    bundle = import_files([{"path": source_path, "content": source_text}])
    entities = [copy.deepcopy(item) for item in bundle.cw.get("entities", []) if isinstance(item, dict)]
    if len(entities) != 1:
        raise AssertionError(f"fixture expects exactly one imported Entity; got {len(entities)}")

    entity = entities[0]
    entity_ref = entity.get("id")
    if not isinstance(entity_ref, str) or not entity_ref:
        raise AssertionError("fixture Entity requires canonical id")

    manifest = copy.deepcopy(bundle.cw)
    manifest["entities"] = []
    manifest["shards"] = [
        {
            "entity_ref": entity_ref,
            "artifact_ref": "entities/entity.cw",
        }
    ]
    manifest.setdefault("serialization", {}).update({
        "mode": "cw_entity_shards",
        "one_entity_one_shard": True,
        "manifest": "model.cw",
    })

    return [
        {
            "path": "cw/model.cw",
            "content": json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        },
        {
            "path": "cw/entities/entity.cw",
            "content": json.dumps(entity, ensure_ascii=False, indent=2) + "\n",
        },
    ]
