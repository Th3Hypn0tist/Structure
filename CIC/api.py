from __future__ import annotations

import copy
import json
import shutil
import uuid
from dataclasses import replace
from pathlib import Path

from CIC.api_legacy import *  # noqa: F401,F403
from CIC import api_legacy as _legacy
from CIC.cw import ingest_cw
from CIC.cw_version import (
    finalize_cw_for_write,
    has_entity_version,
    same_entity_payload,
    serialize_entity,
    verify_cw_versions,
)


def _entities_by_id(document: dict) -> dict[str, dict]:
    return {
        entity["id"]: entity
        for entity in document.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    }


def _write_finalized_shards(cw_folder: Path, finalized: dict) -> None:
    entities = _entities_by_id(finalized)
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


def _finalize_created_shards(cw_folder: Path) -> None:
    """Validate a new CW model before creating initial Node versions."""
    assembled = ingest_cw(cw_folder)
    finalized = finalize_cw_for_write(assembled)
    _write_finalized_shards(cw_folder, finalized)


def _finalize_updated_shards(cw_folder: Path, previous: dict) -> None:
    """Preserve unchanged Node versions and stamp only changed/new Nodes."""
    verify_cw_versions(previous)
    candidate = ingest_cw(cw_folder)
    previous_by_id = _entities_by_id(previous)
    reconciled = copy.deepcopy(candidate)
    changed: set[str] = set()

    for index, entity in enumerate(reconciled.get("entities", [])):
        if not isinstance(entity, dict) or not isinstance(entity.get("id"), str):
            continue
        prior = previous_by_id.get(entity["id"])
        if prior is not None and has_entity_version(prior) and same_entity_payload(prior, entity):
            reconciled["entities"][index] = copy.deepcopy(prior)
        else:
            changed.add(entity["id"])

    finalized = finalize_cw_for_write(reconciled, changed_entity_refs=changed)
    _write_finalized_shards(cw_folder, finalized)


def _transaction_paths(target: Path) -> tuple[Path, Path]:
    token = uuid.uuid4().hex
    return (
        target.with_name(f".{target.name}.cic-new-{token}"),
        target.with_name(f".{target.name}.cic-old-{token}"),
    )


def _retarget_result(result, target: Path):
    return replace(
        result,
        cw_folder=target,
        cw_path=target / result.cw_path.relative_to(result.cw_folder),
        ir_path=target / result.ir_path.relative_to(result.cw_folder),
    )


def import_folder(code_folder, cw_folder, **kwargs):
    """Create/update CW transactionally, validating before Node version stamping.

    The target directory becomes visible only after import, representation/identity
    validation, version finalization and reverse hash verification all succeed.
    With force=True, the previous valid CW remains authoritative until the staged
    replacement has fully passed the same gate. Unchanged Nodes preserve their
    timestamp/hash; changed and new Nodes receive new versions.
    """
    target = Path(cw_folder).expanduser().resolve()
    force = bool(kwargs.pop("force", False))

    if target.exists() and not force:
        return _legacy.import_folder(code_folder, target, force=False, **kwargs)
    if target.exists() and not target.is_dir():
        raise ValueError(f"CW output path exists and is not a directory: {target}")

    staged, backup = _transaction_paths(target)
    previous = None
    if target.exists():
        previous = ingest_cw(target)
        verify_cw_versions(previous)

    result = None
    try:
        result = _legacy.import_folder(code_folder, staged, force=False, **kwargs)
        if previous is None:
            _finalize_created_shards(staged)
            staged.rename(target)
        else:
            _finalize_updated_shards(staged, previous)
            target.rename(backup)
            try:
                staged.rename(target)
            except Exception:
                backup.rename(target)
                raise
            shutil.rmtree(backup, ignore_errors=True)
    except Exception:
        shutil.rmtree(staged, ignore_errors=True)
        if backup.exists() and not target.exists():
            backup.rename(target)
        raise

    return _retarget_result(result, target)
