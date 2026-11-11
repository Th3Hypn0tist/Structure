from __future__ import annotations

import copy
import hashlib
import json
import os
import tempfile
import time
import threading
from pathlib import PurePosixPath
from typing import Any

from CIC.cw_version import same_entity_payload, stamp_entity_version, verify_entity_version
from server.cw_package_reader import read_cw_input
from server.cw_authoring_catalog import build_authoring_catalog
from server.cw_projection import build_cw_projection
from server.cw_surface_projection import apply_canonical_property_surfaces


class CWEditorError(ValueError):
    pass


class CWRevisionConflict(CWEditorError):
    """An edit targeted a superseded accepted CW source."""
    pass


def _source_key(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWEditorError("CW source_id must be a non-empty string")
    return value.strip()


def _copy_files(files: Any) -> list[dict[str, str]]:
    if not isinstance(files, list) or not files:
        raise CWEditorError("CW editor requires a non-empty CW artifact array")
    copied: list[dict[str, str]] = []
    for item in files:
        if not isinstance(item, dict):
            raise CWEditorError("CW editor artifact entry must be an object")
        path = item.get("path")
        if not isinstance(path, str) or not path:
            raise CWEditorError("CW editor artifact path missing")
        has_text = "content" in item
        has_binary = "content_base64" in item
        if has_text == has_binary:
            raise CWEditorError(f"CW editor artifact requires exactly one content encoding: {path}")
        normalized_path = path.replace("\\", "/")
        if has_text:
            content = item.get("content")
            if not isinstance(content, str):
                raise CWEditorError(f"CW editor artifact content must be text: {path}")
            copied.append({"path": normalized_path, "content": content})
        else:
            content_base64 = item.get("content_base64")
            if not isinstance(content_base64, str):
                raise CWEditorError(f"CW editor binary artifact content_base64 must be text: {path}")
            copied.append({"path": normalized_path, "content_base64": content_base64})
    return copied


def _parse(content: str, path: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWEditorError(f"invalid CW JSON serialization in {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWEditorError(f"CW artifact root must be an object: {path}")
    return value


def _artifact_index(files: list[dict[str, str]], path: str) -> int:
    matches = [index for index, item in enumerate(files) if item["path"] == path]
    if len(matches) != 1:
        raise CWEditorError(f"CW artifact resolution must be unique: {path}")
    return matches[0]


def _text_content(item: dict[str, str], path: str) -> str:
    content = item.get("content")
    if not isinstance(content, str):
        raise CWEditorError(f"canonical CW artifact must use text content encoding: {path}")
    return content


def _serialize(value: dict[str, Any]) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


def _source_revision(files: list[dict[str, str]]) -> str:
    """Stable fingerprint of the entire accepted CW package, not Model alone.

    Only derived metadata: never inserted into the canonical CW document.
    Distinguishes changes to shards, manifests, Format, or binary assets.
    """
    entries = sorted(files, key=lambda item: item["path"])
    digest = hashlib.sha256()
    for item in entries:
        encoding = "content" if "content" in item else "content_base64"
        for part in (item["path"], encoding, item[encoding]):
            data = part.encode("utf-8")
            digest.update(len(data).to_bytes(8, "big"))
            digest.update(data)
    return digest.hexdigest()


def _require_expected_revision(
    accepted: list[dict[str, str]], expected_revision: str | None
) -> None:
    if expected_revision is None:
        # Compatibility for existing server-native commands. Client Model
        # Replace uses an explicit precondition instead of silent last-writer-wins.
        return
    if not isinstance(expected_revision, str) or len(expected_revision) != 64:
        raise CWEditorError("CW expected_revision must be a SHA-256 revision")
    current = _source_revision(accepted)
    if expected_revision != current:
        raise CWRevisionConflict(
            "CW source revision conflict; reload accepted package before editing"
        )


def _entity_artifact(
    files: list[dict[str, str]], entity_ref: str
) -> tuple[int, dict[str, Any], dict[str, Any]]:
    resolved = read_cw_input(files)
    package = resolved["package"]
    manifest_path = package.get("manifest_path")
    model_root = package.get("model_root")
    if not isinstance(manifest_path, str) or not isinstance(model_root, str):
        raise CWEditorError("CW package Model paths are unresolved")

    manifest_index = _artifact_index(files, manifest_path)
    manifest = _parse(_text_content(files[manifest_index], manifest_path), manifest_path)
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        raise CWEditorError("CW package Model manifest shards must be an array")
    matches = [item for item in shards if isinstance(item, dict) and item.get("entity_ref") == entity_ref]
    if len(matches) != 1:
        raise CWEditorError(f"CW package manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
    artifact_ref = matches[0].get("artifact_ref")
    if not isinstance(artifact_ref, str) or not artifact_ref:
        raise CWEditorError(f"CW package shard artifact_ref missing for {entity_ref}")

    shard_path = str(PurePosixPath(model_root) / PurePosixPath(artifact_ref))
    index = _artifact_index(files, shard_path)
    entity = _parse(_text_content(files[index], shard_path), shard_path)
    if entity.get("id") != entity_ref or not isinstance(entity.get("properties"), list):
        raise CWEditorError(f"CW package shard does not contain direct Entity {entity_ref}: {shard_path}")
    return index, entity, entity


def _all_entities(files: list[dict[str, str]]) -> list[dict[str, Any]]:
    document = read_cw_input(files)["document"]
    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWEditorError("composed CW entities must be an array")
    return [copy.deepcopy(item) for item in entities if isinstance(item, dict)]


def _property_in_entity(entity: dict[str, Any], property_id: str) -> dict[str, Any]:
    matches = [
        item for item in entity.get("properties", [])
        if isinstance(item, dict) and item.get("id") == property_id
    ]
    if len(matches) != 1:
        raise CWEditorError(
            f"CW Property {property_id} must resolve exactly once inside Entity {entity.get('id')}; found {len(matches)}"
        )
    return matches[0]


def _resolve_target(
    files: list[dict[str, str]], *, entity_ref: str, property_id: str | None = None
) -> tuple[int, dict[str, Any], dict[str, Any], dict[str, Any]]:
    index, document, entity = _entity_artifact(files, entity_ref)
    if property_id is None:
        return index, document, entity, entity
    return index, document, entity, _property_in_entity(entity, property_id)


def _mutation_path(value: Any) -> tuple[str, ...]:
    if not isinstance(value, list) or not value or len(value) > 16:
        raise CWEditorError("CW mutation path must contain 1..16 field names")
    result: list[str] = []
    for field in value:
        if not isinstance(field, str) or not field or field in {"__proto__", "prototype", "constructor"}:
            raise CWEditorError("CW mutation path contains an invalid field name")
        result.append(field)
    if result[0] == "id":
        raise CWEditorError("canonical identity cannot be changed by editor mutation")
    return tuple(result)


def _apply(target: dict[str, Any], mutation: dict[str, Any]) -> None:
    operation = mutation.get("op")
    if operation not in {"set", "remove"}:
        raise CWEditorError(f"unsupported CW mutation operation: {operation!r}")
    path = _mutation_path(mutation.get("path"))
    container = target
    for field in path[:-1]:
        child = container.get(field)
        if not isinstance(child, dict):
            raise CWEditorError(f"CW mutation path is not an object at {field!r}")
        container = child
    field = path[-1]
    if operation == "remove":
        if field not in container:
            raise CWEditorError(f"CW mutation remove target does not exist: {'.'.join(path)}")
        del container[field]
    else:
        container[field] = copy.deepcopy(mutation.get("value"))


def _serialize_entity_version(entity: dict[str, Any]) -> dict[str, Any]:
    stamped = stamp_entity_version(entity)
    verify_entity_version(stamped)
    return stamped


def _project(files: list[dict[str, str]], source_id: str) -> dict[str, Any]:
    """Produce one accepted projection with its matching package Ruleset catalog.

    The server derives both from the same committed package file snapshot.
    UI consumers must never retain a stale catalog after a canonical mutation.
    The catalog is a derived authoring view, not independent CW authority.
    """
    model = build_cw_projection(files, source_id=source_id)
    model = apply_canonical_property_surfaces(model, files)
    model["authoring_catalog"] = build_authoring_catalog(files)
    model["source_revision"] = _source_revision(files)
    return model


def _manifest_context(files: list[dict[str, str]]) -> tuple[dict[str, Any], int, dict[str, Any]]:
    package = read_cw_input(files)["package"]
    manifest_path = package.get("manifest_path")
    if not isinstance(manifest_path, str) or not manifest_path:
        raise CWEditorError("CW package Model manifest path is unresolved")
    index = _artifact_index(files, manifest_path)
    manifest = _parse(_text_content(files[index], manifest_path), manifest_path)
    if not isinstance(manifest.get("shards"), list):
        raise CWEditorError("CW package Model manifest shards must be an array")
    return package, index, manifest


def _safe_model_artifact_ref(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWEditorError("CW Entity artifact_ref must be a non-empty relative .cw path")
    raw = value.strip().replace("\\", "/")
    path = PurePosixPath(raw)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise CWEditorError(f"invalid CW Entity artifact_ref: {value!r}")
    if path.suffix.lower() != ".cw":
        raise CWEditorError("CW Entity artifact_ref must end in .cw")
    return str(path)


def _family_model_directory(
    family_ref: str, shards: list[dict[str, Any]]
) -> str:
    """Read physical directory from the manifest, not canonical identity.

    #FILE remains the Entity identity even if a later CW package stores its
    Model shards in LOGIC/. Existing packages retain their declared paths.
    """
    directories: set[str] = set()
    for record in shards:
        if not isinstance(record, dict) or not str(record.get("entity_ref", "")).startswith(f"{family_ref}:"):
            continue
        artifact_ref = _safe_model_artifact_ref(record.get("artifact_ref"))
        parts = PurePosixPath(artifact_ref).parts
        directories.add(parts[0] if len(parts) > 1 else "")

    if len(directories) > 1:
        raise CWEditorError(
            f"Model storage directory is ambiguous for {family_ref}; "
            "provide an explicit artifact_ref for the new Entity"
        )
    return next(iter(directories)) if directories else family_ref.removeprefix("#")


def _default_model_artifact_ref(
    entity: dict[str, Any],
    package: dict[str, Any],
    shards: list[dict[str, Any]] | None = None,
) -> str:
    entity_ref = entity.get("id")
    entity_type_ref = entity.get("entity_type_ref")
    if not isinstance(entity_ref, str) or not entity_ref:
        raise CWEditorError("new CW Entity requires a non-empty id")
    if not isinstance(entity_type_ref, str) or entity_type_ref not in package["nodetypes"]:
        raise CWEditorError(f"new CW Entity NodeType does not resolve: {entity_type_ref!r}")
    family_ref = package["nodetypes"][entity_type_ref]["family_ref"]
    prefix = f"{family_ref}:"
    if not entity_ref.startswith(prefix):
        raise CWEditorError(f"new CW Entity id must belong to {family_ref}: {entity_ref}")
    raw = entity_ref[len(prefix):]
    parts = raw.split(":") if raw else []
    if not parts or any(not part or part in {".", ".."} or "/" in part or "\\" in part for part in parts):
        raise CWEditorError(f"new CW Entity id cannot derive a safe shard path: {entity_ref}")
    directory = _family_model_directory(family_ref, shards or [])
    return str(PurePosixPath(directory, *parts[:-1], f"{parts[-1]}.cw"))


def _asset_payload_paths(entity: dict[str, Any], package_root: str) -> set[str]:
    result: set[str] = set()
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "asset":
            continue
        value = prop.get("value")
        asset_ref = value.get("asset_ref") if isinstance(value, dict) else None
        if not isinstance(asset_ref, str) or not asset_ref:
            continue
        result.add(str(PurePosixPath(package_root, asset_ref)) if package_root else str(PurePosixPath(asset_ref)))
    return result


class CWEditorStore:
    """Transactional editor over mounted self-contained CW packages.

    Entity identity is model-global. Property identity is scoped to the owning
    Entity, so every Property mutation/delete target must carry owner_entity_ref
    plus property_id. No global Property lookup or fallback is permitted.
    """

    def __init__(self, state_path: str | None = None) -> None:
        self._lock = threading.RLock()
        self._state_path = os.path.realpath(state_path) if state_path else None
        self._files_by_source: dict[str, list[dict[str, str]]] = {}
        if self._state_path and os.path.isfile(self._state_path):
            self._load_persisted_sources()

    def _load_persisted_sources(self) -> None:
        with open(self._state_path, "r", encoding="utf-8") as fh:
            payload = json.load(fh)
        if not isinstance(payload, dict) or payload.get("version") != "1.0.0":
            raise CWEditorError("unsupported persisted CW editor source state")
        sources = payload.get("sources")
        if not isinstance(sources, dict):
            raise CWEditorError("persisted CW editor source state requires sources")
        loaded: dict[str, list[dict[str, str]]] = {}
        for raw_source_id, raw_files in sources.items():
            source_id = _source_key(raw_source_id)
            files = _copy_files(raw_files)
            _project(files, source_id)
            loaded[source_id] = files
        self._files_by_source = loaded

    def _persist_sources_locked(self, sources: dict[str, list[dict[str, str]]]) -> None:
        if not self._state_path:
            return
        directory = os.path.dirname(self._state_path)
        if directory:
            os.makedirs(directory, exist_ok=True)
        payload = {
            "version": "1.0.0",
            "sources": sources,
        }
        serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"

        def direct_write() -> None:
            last_error: FileNotFoundError | None = None
            for attempt in range(5):
                try:
                    if directory:
                        os.makedirs(directory, exist_ok=True)
                    with open(self._state_path, "w", encoding="utf-8") as fh:
                        fh.write(serialized)
                        fh.flush()
                        os.fsync(fh.fileno())
                    return
                except FileNotFoundError as exc:
                    last_error = exc
                    time.sleep(0.01 * (attempt + 1))
            if last_error is not None:
                raise last_error

        temp_path = None
        try:
            try:
                fd, temp_path = tempfile.mkstemp(
                    prefix=f".{os.path.basename(self._state_path)}.",
                    suffix=".tmp",
                    dir=directory or ".",
                    text=True,
                )
                with os.fdopen(fd, "w", encoding="utf-8") as fh:
                    fh.write(serialized)
                    fh.flush()
                    os.fsync(fh.fileno())
                os.replace(temp_path, self._state_path)
                temp_path = None
            except FileNotFoundError:
                direct_write()
        finally:
            if temp_path:
                try:
                    os.unlink(temp_path)
                except FileNotFoundError:
                    pass

    def _commit_source_locked(self, source_id: str, candidate: list[dict[str, str]]) -> None:
        next_sources = copy.deepcopy(self._files_by_source)
        next_sources[source_id] = copy.deepcopy(candidate)
        self._persist_sources_locked(next_sources)
        self._files_by_source = next_sources

    def project(
        self, files: Any, *, source_id: str,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        candidate = _copy_files(files)
        projection = _project(candidate, source_id)
        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if accepted:
                if expected_revision is None:
                    raise CWEditorError(
                        "CW source is already mounted; replacing it requires "
                        "the accepted expected_revision"
                    )
                _require_expected_revision(accepted, expected_revision)
            elif expected_revision is not None:
                raise CWEditorError(
                    "CW source no longer exists; reload before replacing it"
                )
            self._commit_source_locked(source_id, candidate)
        return projection

    def read_projection(self, *, source_id: str) -> dict[str, Any]:
        """Rebuild a read-only, derived hierarchy/structure view of a mounted CW source."""
        source_id = _source_key(source_id)
        return _project(self.files(source_id=source_id), source_id)

    def read_source_snapshot(self, *, source_id: str) -> dict[str, Any]:
        """Read document, projection and package Rulesets from ONE mounted snapshot.

        This is a derived read API, never a second canonical document store.
        It cannot mix the before/after states of a concurrent accepted edit.
        """
        source_id = _source_key(source_id)
        files = self.files(source_id=source_id)
        return {
            "document": copy.deepcopy(read_cw_input(files)["document"]),
            "projection": _project(files, source_id),
        }

    def files(self, *, source_id: str) -> list[dict[str, str]]:
        source_id = _source_key(source_id)
        with self._lock:
            files = copy.deepcopy(self._files_by_source.get(source_id))
        if not files:
            raise CWEditorError(f"CW source is not mounted: {source_id}")
        return files

    def read_entity_snapshot(self, *, source_id: str, entity_ref: str) -> dict[str, Any]:
        """Read one Entity with the revision of the same accepted package.

        A separately fetched revision could refer to different shard bytes
        when another editor commits between HTTP requests.
        """
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity ref is required")
        files = self.files(source_id=source_id)
        matches = [item for item in _all_entities(files) if item.get("id") == entity_ref]
        if len(matches) != 1:
            raise CWEditorError(
                f"CW Entity {entity_ref} must resolve exactly once; found {len(matches)}"
            )
        return {"entity": matches[0], "source_revision": _source_revision(files)}

    def entity(self, *, source_id: str, entity_ref: str) -> dict[str, Any]:
        """Compatibility read: callers requiring a revision use read_entity_snapshot."""
        return self.read_entity_snapshot(
            source_id=source_id, entity_ref=entity_ref,
        )["entity"]

    def document(self, *, source_id: str) -> dict[str, Any]:
        """Return the validated assembled canonical CW document for one mounted package."""
        source_id = _source_key(source_id)
        files = self.files(source_id=source_id)
        return copy.deepcopy(read_cw_input(files)["document"])

    def replace_document(
        self, *, source_id: str, document: Any,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        """Replace only the mounted package Model closure from canonical CW.

        Format/, NodeTypes/, assets and other package authority stay exactly as
        mounted. No projection geometry is written into CW. The complete
        candidate package is validated before it replaces the mounted source.
        """
        source_id = _source_key(source_id)
        if not isinstance(document, dict):
            raise CWEditorError("CW model replace requires a canonical document object")
        entities = document.get("entities")
        if not isinstance(entities, list):
            raise CWEditorError("CW model replace requires document.entities")

        incoming: dict[str, dict[str, Any]] = {}
        for raw in entities:
            if not isinstance(raw, dict):
                raise CWEditorError("CW model replace Entity entries must be objects")
            entity = copy.deepcopy(raw)
            entity_ref = entity.get("id")
            if not isinstance(entity_ref, str) or not entity_ref:
                raise CWEditorError("CW model replace Entity requires non-empty id")
            if entity_ref in incoming:
                raise CWEditorError(f"duplicate Entity in CW model replace: {entity_ref}")
            if not isinstance(entity.get("properties"), list):
                raise CWEditorError(f"CW model replace Entity properties must be an array: {entity_ref}")
            incoming[entity_ref] = entity

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            candidate = copy.deepcopy(accepted)
            package, manifest_index, manifest = _manifest_context(candidate)

            old_shard_records = copy.deepcopy(manifest["shards"])
            old_shards: dict[str, str] = {}
            for record in old_shard_records:
                if not isinstance(record, dict):
                    raise CWEditorError("CW package Model shard entry must be an object")
                entity_ref = record.get("entity_ref")
                artifact_ref = record.get("artifact_ref")
                if not isinstance(entity_ref, str) or not entity_ref:
                    raise CWEditorError("CW package Model shard entity_ref missing")
                if not isinstance(artifact_ref, str) or not artifact_ref:
                    raise CWEditorError(f"CW package shard artifact_ref missing for {entity_ref}")
                old_shards[entity_ref] = artifact_ref

            model_root = package.get("model_root")
            if not isinstance(model_root, str):
                raise CWEditorError("CW package Model root is unresolved")

            remove_paths = {
                str(PurePosixPath(model_root) / PurePosixPath(artifact_ref))
                for entity_ref, artifact_ref in old_shards.items()
                if entity_ref not in incoming
            }
            candidate = [item for item in candidate if item["path"] not in remove_paths]

            next_shards = [
                copy.deepcopy(record)
                for record in old_shard_records
                if record.get("entity_ref") in incoming
            ]
            known_refs = {record["entity_ref"] for record in next_shards}
            for entity_ref in sorted(set(incoming) - known_refs):
                artifact_ref = _default_model_artifact_ref(incoming[entity_ref], package, next_shards)
                next_shards.append({"entity_ref": entity_ref, "artifact_ref": artifact_ref})

            for record in next_shards:
                entity_ref = record["entity_ref"]
                artifact_ref = record["artifact_ref"]
                shard_path = str(PurePosixPath(model_root) / PurePosixPath(artifact_ref))
                existing_entity = package["entity_index"].get(entity_ref)
                if existing_entity is not None and same_entity_payload(existing_entity, incoming[entity_ref]):
                    # Exact no-op: preserve the accepted shard bytes and version
                    # metadata rather than generating a synthetic new revision.
                    continue

                entity = _serialize_entity_version(incoming[entity_ref])
                matches = [index for index, item in enumerate(candidate) if item["path"] == shard_path]
                if len(matches) > 1:
                    raise CWEditorError(f"CW Entity artifact resolution must be unique: {shard_path}")
                if matches:
                    candidate[matches[0]]["content"] = _serialize(entity)
                    candidate[matches[0]].pop("content_base64", None)
                else:
                    candidate.append({"path": shard_path, "content": _serialize(entity)})

            if next_shards != old_shard_records:
                manifest["shards"] = next_shards
                candidate[manifest_index]["content"] = _serialize(manifest)

            projection = _project(candidate, source_id)
            self._commit_source_locked(source_id, candidate)

        return {
            "document": copy.deepcopy(read_cw_input(candidate)["document"]),
            "projection": projection,
        }

    def export_current_files(
        self, *, source_id: str, expected_revision: str | None = None,
    ) -> list[dict[str, str]]:
        """Read only the accepted package snapshot; export never commits CW."""
        source_id = _source_key(source_id)
        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            return copy.deepcopy(accepted)

    def export_document_files(
        self, *, source_id: str, document: Any,
        expected_revision: str | None = None,
    ) -> list[dict[str, str]]:
        """Legacy document export is a read-only equality precondition.

        A browser document must already match the accepted canonical package.
        Never use export to implicitly replace Model shards or bypass revision
        checks. Returning the exact accepted package retains all other files.
        """
        if not isinstance(document, dict):
            raise CWEditorError("CW export document must be a canonical object")
        with self._lock:
            accepted = self.export_current_files(
                source_id=source_id, expected_revision=expected_revision,
            )
            if read_cw_input(accepted)["document"] != document:
                raise CWEditorError(
                    "CW export document differs from accepted source; "
                    "commit the edit first or reload CW"
                )
            return accepted

    def mutate(
        self, *, source_id: str, mutations: Any,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(mutations, list) or not mutations or len(mutations) > 128:
            raise CWEditorError("CW mutate requires 1..128 mutation records")
        for mutation in mutations:
            if not isinstance(mutation, dict):
                raise CWEditorError("CW mutation records must be objects")
            if not isinstance(mutation.get("entity_ref"), str) or not mutation["entity_ref"]:
                raise CWEditorError("CW mutation entity_ref is required")
            property_id = mutation.get("property_id")
            if property_id is not None and (not isinstance(property_id, str) or not property_id):
                raise CWEditorError("CW mutation property_id must be a non-empty string when present")

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            candidate = copy.deepcopy(accepted)

            for mutation in mutations:
                index, _document, entity, target = _resolve_target(
                    candidate,
                    entity_ref=mutation["entity_ref"],
                    property_id=mutation.get("property_id"),
                )
                _apply(target, mutation)
                finalized = _serialize_entity_version(entity)
                candidate[index]["content"] = _serialize(finalized)

            projection = _project(candidate, source_id)
            self._commit_source_locked(source_id, candidate)

        return {"projection": projection}

    def rename_entity(
        self, *, source_id: str, entity_ref: str, name: str,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        if not isinstance(name, str) or not name.strip():
            raise CWEditorError("CW Entity name must be non-empty")
        # Keep the returned Entity and projection in the same accepted revision.
        with self._lock:
            result = self.mutate(
                source_id=source_id, expected_revision=expected_revision,
                mutations=[{
                    "entity_ref": entity_ref,
                    "op": "set",
                    "path": ["name"],
                    "value": name.strip(),
                }],
            )
            entity = self.entity(source_id=source_id, entity_ref=entity_ref)
        return {"entity": entity, "projection": result["projection"]}

    def create_entity(
        self,
        *,
        source_id: str,
        entity: Any,
        artifact_ref: Any = None,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity, dict):
            raise CWEditorError("CW Entity create requires an entity object")
        draft = copy.deepcopy(entity)
        entity_ref = draft.get("id")
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("new CW Entity requires a non-empty id")
        if not isinstance(draft.get("name"), str) or not draft["name"].strip():
            raise CWEditorError("new CW Entity requires a non-empty name")
        if not isinstance(draft.get("properties"), list):
            raise CWEditorError("new CW Entity properties must be an array")
        draft.setdefault("status", "unlocked")

        local_property_ids: set[str] = set()
        for prop in draft["properties"]:
            property_id = prop.get("id") if isinstance(prop, dict) else None
            if not isinstance(property_id, str) or not property_id:
                raise CWEditorError("new CW Entity Property requires a non-empty id")
            if property_id in local_property_ids:
                raise CWEditorError(f"duplicate Property id in new Entity {entity_ref}: {property_id}")
            local_property_ids.add(property_id)

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            candidate = copy.deepcopy(accepted)
            package, manifest_index, manifest = _manifest_context(candidate)
            if entity_ref in package["entity_index"]:
                raise CWEditorError(f"canonical Entity identity already exists: {entity_ref}")

            relative_ref = _safe_model_artifact_ref(artifact_ref) if artifact_ref is not None else _default_model_artifact_ref(draft, package, manifest["shards"])
            shard_path = str(PurePosixPath(package["model_root"], relative_ref))
            if any(item["path"] == shard_path for item in candidate):
                raise CWEditorError(f"CW Entity artifact already exists: {shard_path}")
            if any(isinstance(item, dict) and item.get("artifact_ref") == relative_ref for item in manifest["shards"]):
                raise CWEditorError(f"CW Entity artifact_ref already exists in manifest: {relative_ref}")

            finalized = _serialize_entity_version(draft)
            manifest["shards"].append({"entity_ref": entity_ref, "artifact_ref": relative_ref})
            manifest["shards"].sort(key=lambda item: str(item.get("entity_ref", "")).lower())
            candidate[manifest_index]["content"] = _serialize(manifest)
            candidate.append({"path": shard_path, "content": _serialize(finalized)})

            projection = _project(candidate, source_id)
            self._commit_source_locked(source_id, candidate)

        return {"entity": copy.deepcopy(finalized), "projection": projection}

    def delete_entity(
        self, *, source_id: str, entity_ref: str,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWEditorError("CW Entity delete requires entity_ref")
        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            candidate = copy.deepcopy(accepted)
            package, manifest_index, manifest = _manifest_context(candidate)
            entity = package["entity_index"].get(entity_ref)
            if not isinstance(entity, dict):
                raise CWEditorError(f"CW Entity does not resolve: {entity_ref}")
            matches = [item for item in manifest["shards"] if isinstance(item, dict) and item.get("entity_ref") == entity_ref]
            if len(matches) != 1:
                raise CWEditorError(f"CW package manifest must resolve Entity {entity_ref} exactly once; found {len(matches)}")
            artifact_ref = matches[0].get("artifact_ref")
            if not isinstance(artifact_ref, str) or not artifact_ref:
                raise CWEditorError(f"CW package shard artifact_ref missing for {entity_ref}")
            shard_path = str(PurePosixPath(package["model_root"], artifact_ref))
            remove_paths = {shard_path, *_asset_payload_paths(entity, package["package_root"])}

            manifest["shards"] = [item for item in manifest["shards"] if not (isinstance(item, dict) and item.get("entity_ref") == entity_ref)]
            candidate[manifest_index]["content"] = _serialize(manifest)
            candidate = [item for item in candidate if item["path"] not in remove_paths]

            projection = _project(candidate, source_id)
            self._commit_source_locked(source_id, candidate)

        return {"deleted_entity_ref": entity_ref, "projection": projection}

    def create_property(
        self, *, source_id: str, owner_entity_ref: str, property: Any,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(owner_entity_ref, str) or not owner_entity_ref:
            raise CWEditorError("CW Property create requires owner_entity_ref")
        if not isinstance(property, dict):
            raise CWEditorError("CW Property create requires a property object")
        draft = copy.deepcopy(property)
        property_id = draft.get("id")
        if not isinstance(property_id, str) or not property_id:
            raise CWEditorError("new CW Property requires a non-empty id")
        draft.setdefault("status", "unlocked")

        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            candidate = copy.deepcopy(accepted)
            package = read_cw_input(candidate)["package"]
            if owner_entity_ref not in package["entity_index"]:
                raise CWEditorError(f"CW Property owner does not resolve: {owner_entity_ref}")
            if property_id in package["properties_by_entity"].get(owner_entity_ref, {}):
                raise CWEditorError(f"Property id already exists in Entity {owner_entity_ref}: {property_id}")
            index, _document, entity = _entity_artifact(candidate, owner_entity_ref)
            entity["properties"].append(draft)
            finalized = _serialize_entity_version(entity)
            candidate[index]["content"] = _serialize(finalized)

            projection = _project(candidate, source_id)
            self._commit_source_locked(source_id, candidate)

        created = next(item for item in finalized["properties"] if isinstance(item, dict) and item.get("id") == property_id)
        return {"entity": copy.deepcopy(finalized), "property": copy.deepcopy(created), "projection": projection}

    def delete_property(
        self, *, source_id: str, owner_entity_ref: str, property_id: str,
        expected_revision: str | None = None,
    ) -> dict[str, Any]:
        source_id = _source_key(source_id)
        if not isinstance(owner_entity_ref, str) or not owner_entity_ref:
            raise CWEditorError("CW Property delete requires owner_entity_ref")
        if not isinstance(property_id, str) or not property_id:
            raise CWEditorError("CW Property delete requires property_id")
        with self._lock:
            accepted = self._files_by_source.get(source_id)
            if not accepted:
                raise CWEditorError(f"CW source is not mounted: {source_id}")
            _require_expected_revision(accepted, expected_revision)
            candidate = copy.deepcopy(accepted)
            package = read_cw_input(candidate)["package"]
            prop = package["properties_by_entity"].get(owner_entity_ref, {}).get(property_id)
            if not isinstance(prop, dict):
                raise CWEditorError(f"CW Property does not resolve in Entity {owner_entity_ref}: {property_id}")
            index, _document, entity = _entity_artifact(candidate, owner_entity_ref)
            entity["properties"] = [
                item for item in entity["properties"]
                if not (isinstance(item, dict) and item.get("id") == property_id)
            ]
            remove_paths = _asset_payload_paths({"properties": [prop]}, package["package_root"])
            finalized = _serialize_entity_version(entity)
            candidate[index]["content"] = _serialize(finalized)
            candidate = [item for item in candidate if item["path"] not in remove_paths]

            projection = _project(candidate, source_id)
            self._commit_source_locked(source_id, candidate)

        return {
            "owner_entity_ref": owner_entity_ref,
            "deleted_property_id": property_id,
            "entity": copy.deepcopy(finalized),
            "projection": projection,
        }
