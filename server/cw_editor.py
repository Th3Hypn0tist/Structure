from __future__ import annotations

import copy
import json
import threading
from pathlib import PurePosixPath
from typing import Any

from CIC import ingest_cw_files
from server.cw_projection import build_cw_projection


class CWEditorError(ValueError):
    pass


def _source_key(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWEditorError("CW source_id must be a non-empty string")
    return value.strip()


def _copy_uploaded_files(files: Any) -> list[dict[str, str]]:
    if not isinstance(files, list) or not files:
        raise CWEditorError("CW editor requires a non-empty .cw files array")
    copied: list[dict[str, str]] = []
    for item in files:
        if not isinstance(item, dict):
            raise CWEditorError("CW editor artifact entry must be an object")
        path = item.get("path")
        content = item.get("content")
        if not isinstance(path, str) or not path:
            raise CWEditorError("CW editor artifact path missing")
        if not isinstance(content, str):
            raise CWEditorError(f"CW editor artifact content must be text: {path}")
        copied.append({"path": path, "content": content})
    return copied


def _parse_document(content: str, path: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWEditorError(f"invalid CW JSON serialization in {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWEditorError(f"CW artifact root must be an object: {path}")
    return value


def _manifest_index(files: list[dict[str, str]]) -> int:
    matches = [
        index for index, item in enumerate(files)
        if PurePosixPath(item["path"].replace("\\", "/")).name == "model.cw"
    ]
    if len(matches) != 1:
        raise CWEditorError(f"CW editor requires exactly one model.cw; found {len(matches)}")
    return matches[0]


def _artifact_index(files: list[dict[str, str]], path: str) -> int:
    normalized = path.replace("\\", "/")
    matches = [
        index for index, item in enumerate(files)
        if item["path"].replace("\\", "/") == normalized
    ]
    if len(matches) != 1:
        raise CWEditorError(f"CW artifact resolution must be unique: {path}")
    return matches[0]


def _entity_in_document(document: dict[str, Any], entity_ref: str, path: str) -> dict[str, Any]:
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWEditorError(f"CW entities must be an array: {path}")
    matches = [entity for entity in entities if isinstance(entity, dict) and entity.get("id") == entity_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW Entity {entity_ref} must resolve exactly once in {path}; found {len(matches)}")
    return matches[0]


def _entity_artifact(files: list[dict[str, str]], entity_ref: str) -> tuple[int, dict[str, Any], dict[str, Any]]:
    manifest_index = _manifest_index(files)
    manifest_path = files[manifest_index]["path"].replace("\\", "/")
    manifest = _parse_document(files[manifest_index]["content"], manifest_path)
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        entity = _entity_in_document(manifest, entity_ref, manifest_path)
        return manifest_index, manifest, entity

    matches = [
        record for record in shards
        if isinstance(record, dict) and record.get("entity_ref") == entity_ref
    ]
    if len(matches) != 1:
        raise CWEditorError(f"CW shard manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
    artifact_ref = matches[0].get("artifact_ref")
    if not isinstance(artifact_ref, str) or not artifact_ref:
        raise CWEditorError(f"CW shard artifact_ref missing for {entity_ref}")
    root = PurePosixPath(manifest_path).parent
    upload_path = str(root / PurePosixPath(artifact_ref)) if str(root) != "." else artifact_ref
    index = _artifact_index(files, upload_path)
    document = _parse_document(files[index]["content"], files[index]["path"])
    entity = _entity_in_document(document, entity_ref, files[index]["path"])
    return index, document, entity


class CWEditorStore:
    """Transactional in-memory editing host for CW models mounted in Structure.

    The store never accepts semantic mutations directly into StructureTree or a
    projection. Every accepted edit rewrites the source CW artifact candidate and
    reruns the same build_cw_projection() ingress used for initial loading. Only a
    successfully validated candidate replaces the mounted CW source.
    """

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._files_by_source: dict[str, list[dict[str, str]]] = {}

    def project(self, files: Any, *, source_id: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        candidate = _copy_uploaded_files(files)
        projection = build_cw_projection(candidate, source_id=source_id)
        with self._lock:
            self._files_by_source[source_id] = candidate
        return projection

    def entity(self, *, source_id: str, entity_ref: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity ref is required")
        with self._lock:
            files = copy.deepcopy(self._files_by_source.get(source_id))
        if not files:
            raise CWEditorError(f"CW source is not mounted: {source_id}")
        document = ingest_cw_files(files)
        matches = [
            entity for entity in document.get("entities", [])
            if isinstance(entity, dict) and entity.get("id") == entity_ref
        ]
        if len(matches) != 1:
            raise CWEditorError(f"CW Entity {entity_ref} must resolve exactly once; found {len(matches)}")
        return copy.deepcopy(matches[0])

    def rename_entity(self, *, source_id: str, entity_ref: str, name: str) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity ref is required")
        if not isinstance(name, str) or not name.strip():
            raise CWEditorError("CW Entity name must be non-empty")
        next_name = name.strip()

        with self._lock:
            current = self._files_by_source.get(source_id)
            if not current:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            candidate = copy.deepcopy(current)
            artifact_index, document, entity = _entity_artifact(candidate, entity_ref)
            entity["name"] = next_name
            candidate[artifact_index]["content"] = json.dumps(document, ensure_ascii=False, indent=2)

            projection = build_cw_projection(candidate, source_id=source_id)
            self._files_by_source[source_id] = candidate

        return {
            "entity": self.entity(source_id=source_id, entity_ref=entity_ref),
            "projection": projection,
        }
