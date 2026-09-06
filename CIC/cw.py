from __future__ import annotations

import copy
import json
from pathlib import Path, PurePosixPath
from typing import Any

from CIC.identity import canonical_file_key_from_ref, canonical_file_shard_path


class CWValidationError(ValueError):
    pass


PROPERTY_TYPES = frozenset({"mount", "link", "event", "effect", "data", "function"})
CW_EXTENSION = ".cw"
CW_FOLDER_ENTRY = "model.cw"


def _parse_cw_json_text(content: str, label: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWValidationError(f"invalid CW JSON serialization in {label}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWValidationError(f"CW root must be an object: {label}")
    return value


def _read_cw_json(candidate: Path) -> dict[str, Any]:
    if not candidate.is_file():
        raise CWValidationError(f"CW input not found: {candidate}")
    if candidate.suffix != CW_EXTENSION:
        raise CWValidationError(f"CW input must use {CW_EXTENSION} extension: {candidate}")
    return _parse_cw_json_text(candidate.read_text(encoding="utf-8"), str(candidate))


def _validated_manifest_record(record: Any) -> tuple[str, str]:
    if not isinstance(record, dict):
        raise CWValidationError("CW shard manifest entry must be an object")
    entity_ref = record.get("entity_ref")
    artifact_ref = record.get("artifact_ref")
    if not isinstance(entity_ref, str) or not entity_ref.startswith("#FILE:"):
        raise CWValidationError(f"CW shard entity_ref must be canonical #FILE identity: {entity_ref!r}")
    if not isinstance(artifact_ref, str) or not artifact_ref:
        raise CWValidationError(f"CW shard artifact_ref missing for {entity_ref}")
    expected_artifact_ref = canonical_file_shard_path(entity_ref)
    if artifact_ref != expected_artifact_ref:
        raise CWValidationError(
            f"CW shard artifact_ref must match canonical #FILE identity exactly: "
            f"{entity_ref} -> {expected_artifact_ref}, got {artifact_ref}"
        )
    relative = PurePosixPath(artifact_ref.replace("\\", "/"))
    if relative.is_absolute() or any(part in {"", ".", ".."} for part in relative.parts):
        raise CWValidationError(f"invalid CW shard artifact_ref: {artifact_ref}")
    if relative.suffix != CW_EXTENSION:
        raise CWValidationError(f"CW shard must use .cw extension: {artifact_ref}")
    return entity_ref, artifact_ref


def _validate_shard_entity(shard: dict[str, Any], entity_ref: str, artifact_ref: str) -> dict[str, Any]:
    shard_entities = shard.get("entities")
    if not isinstance(shard_entities, list) or len(shard_entities) != 1 or not isinstance(shard_entities[0], dict):
        raise CWValidationError(f"CW shard must contain exactly one Entity: {artifact_ref}")
    entity = shard_entities[0]
    if entity.get("id") != entity_ref:
        raise CWValidationError(
            f"CW shard identity mismatch: manifest {entity_ref}, shard {entity.get('id')!r}"
        )
    return entity


def _assemble_sharded_model(manifest_path: Path, manifest: dict[str, Any]) -> dict[str, Any]:
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        return manifest

    root = manifest_path.parent.resolve()
    entities: list[dict[str, Any]] = []
    seen_entities: set[str] = set()
    seen_artifacts: set[str] = set()

    for record in shards:
        entity_ref, artifact_ref = _validated_manifest_record(record)
        if artifact_ref in seen_artifacts:
            raise CWValidationError(f"duplicate CW shard artifact_ref: {artifact_ref}")
        seen_artifacts.add(artifact_ref)

        relative = PurePosixPath(artifact_ref)
        shard_path = (root / Path(*relative.parts)).resolve()
        if root not in shard_path.parents:
            raise CWValidationError(f"CW shard escapes model folder: {artifact_ref}")
        entity = _validate_shard_entity(_read_cw_json(shard_path), entity_ref, artifact_ref)
        if entity_ref in seen_entities:
            raise CWValidationError(f"duplicate canonical shard Entity: {entity_ref}")
        seen_entities.add(entity_ref)
        entities.append(entity)

    assembled = copy.deepcopy(manifest)
    assembled["entities"] = entities
    assembled.setdefault("serialization", {})["assembled_from_shards"] = True
    return assembled


def _normalize_uploaded_cw_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWValidationError("CW upload path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise CWValidationError(f"invalid CW upload path: {value!r}")
    if path.suffix != CW_EXTENSION:
        raise CWValidationError(f"Structure accepts only {CW_EXTENSION} CW artifacts: {value}")
    return str(path)


def ingest_cw_files(files: Any) -> dict[str, Any]:
    """Assemble and validate one CW model from uploaded .cw artifacts only.

    Browser directory uploads may include one outer folder component. The model
    root is therefore discovered from the unique `model.cw` path, and every
    shard must resolve relative to that root exactly as declared by the manifest.
    No source-code or generic JSON content is accepted here.
    """
    if not isinstance(files, list) or not files:
        raise CWValidationError("CW ingress requires a non-empty .cw files array")

    uploaded: dict[str, str] = {}
    for item in files:
        if not isinstance(item, dict):
            raise CWValidationError("CW upload entry must be an object")
        path = _normalize_uploaded_cw_path(item.get("path"))
        content = item.get("content")
        if not isinstance(content, str):
            raise CWValidationError(f"CW artifact content must be text: {path}")
        if path in uploaded:
            raise CWValidationError(f"duplicate CW upload path: {path}")
        uploaded[path] = content

    manifest_paths = [
        path for path in uploaded
        if PurePosixPath(path).name == CW_FOLDER_ENTRY
    ]
    if len(manifest_paths) != 1:
        raise CWValidationError(
            f"CW upload must contain exactly one {CW_FOLDER_ENTRY}; found {len(manifest_paths)}"
        )

    manifest_path = PurePosixPath(manifest_paths[0])
    root = manifest_path.parent
    manifest = _parse_cw_json_text(uploaded[str(manifest_path)], str(manifest_path))
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        return validate_cw(manifest)

    entities: list[dict[str, Any]] = []
    seen_entities: set[str] = set()
    seen_artifacts: set[str] = set()
    required_paths: set[str] = {str(manifest_path)}

    for record in shards:
        entity_ref, artifact_ref = _validated_manifest_record(record)
        if artifact_ref in seen_artifacts:
            raise CWValidationError(f"duplicate CW shard artifact_ref: {artifact_ref}")
        seen_artifacts.add(artifact_ref)
        upload_path = str(root / PurePosixPath(artifact_ref)) if str(root) != "." else artifact_ref
        required_paths.add(upload_path)
        content = uploaded.get(upload_path)
        if content is None:
            raise CWValidationError(f"CW shard missing from upload: {artifact_ref}")
        shard = _parse_cw_json_text(content, upload_path)
        entity = _validate_shard_entity(shard, entity_ref, artifact_ref)
        if entity_ref in seen_entities:
            raise CWValidationError(f"duplicate canonical shard Entity: {entity_ref}")
        seen_entities.add(entity_ref)
        entities.append(entity)

    extras = sorted(set(uploaded) - required_paths)
    if extras:
        raise CWValidationError(f"CW upload contains artifacts outside the manifest closure: {extras}")

    assembled = copy.deepcopy(manifest)
    assembled["entities"] = entities
    assembled.setdefault("serialization", {})["assembled_from_shards"] = True
    return validate_cw(assembled)


def load_cw(path: str | Path) -> dict[str, Any]:
    candidate = Path(path)
    if candidate.is_dir():
        candidate = candidate / CW_FOLDER_ENTRY
    elif candidate.suffix != CW_EXTENSION:
        raise CWValidationError(f"CW input must use {CW_EXTENSION} extension: {candidate}")
    value = _read_cw_json(candidate)
    return _assemble_sharded_model(candidate, value)


def validate_cw(document: dict[str, Any]) -> dict[str, Any]:
    format_block = document.get("format")
    if not isinstance(format_block, dict):
        raise CWValidationError("CW format block missing")
    if format_block.get("contract_format") != "CANONICAL_CONTRACT":
        raise CWValidationError("CW contract_format must be CANONICAL_CONTRACT")
    if not isinstance(format_block.get("format_version"), str) or not format_block.get("format_version"):
        raise CWValidationError("CW format_version missing")

    identity = document.get("identity")
    if not isinstance(identity, dict) or not isinstance(identity.get("id"), str) or not identity.get("id"):
        raise CWValidationError("CW identity.id missing")
    specification_ref = document.get("specification_ref")
    if not isinstance(specification_ref, str) or not specification_ref:
        raise CWValidationError("CW specification_ref missing")

    entities = document.get("entities")
    if not isinstance(entities, list):
        raise CWValidationError("CW entities must be an array")

    identities: dict[str, tuple[str, str | None]] = {}
    links: list[dict[str, Any]] = []

    for entity in entities:
        if not isinstance(entity, dict):
            raise CWValidationError("CW entity must be an object")
        entity_id = entity.get("id")
        if not isinstance(entity_id, str) or not entity_id:
            raise CWValidationError("CW entity id missing")
        if entity_id in identities:
            raise CWValidationError(f"duplicate canonical identity: {entity_id}")
        identities[entity_id] = ("entity", None)

        properties = entity.get("properties")
        if not isinstance(properties, list):
            raise CWValidationError(f"CW entity {entity_id} properties must be an array")
        for prop in properties:
            if not isinstance(prop, dict):
                raise CWValidationError(f"CW entity {entity_id} contains non-object Property")
            prop_id = prop.get("id")
            if not isinstance(prop_id, str) or not prop_id:
                raise CWValidationError(f"CW entity {entity_id} Property id missing")
            if prop_id in identities:
                raise CWValidationError(f"duplicate canonical identity: {prop_id}")
            identities[prop_id] = ("property", entity_id)

            prop_type = prop.get("property_type_ref")
            ruleset_ref = prop.get("ruleset_ref")
            value = prop.get("value")
            if prop_type not in PROPERTY_TYPES:
                raise CWValidationError(f"Property {prop_id} has unsupported property_type_ref: {prop_type!r}")
            if not isinstance(ruleset_ref, str) or not ruleset_ref:
                raise CWValidationError(f"Property {prop_id} ruleset_ref missing")
            if not isinstance(value, dict):
                raise CWValidationError(f"Property {prop_id} value must be an object")

            if prop_type == "link":
                for field in ("link_type_ref", "parent_ref", "child_ref"):
                    if not isinstance(value.get(field), str) or not value.get(field):
                        raise CWValidationError(f"Link Property {prop_id} missing {field}")
                links.append(prop)
            elif prop_type == "function":
                if not isinstance(value.get("function_type_ref"), str) or not value.get("function_type_ref"):
                    raise CWValidationError(f"Function Property {prop_id} function_type_ref missing")
            elif prop_type == "data":
                if not isinstance(value.get("data_type_ref"), str) or not value.get("data_type_ref"):
                    raise CWValidationError(f"Data Property {prop_id} data_type_ref missing")
            elif prop_type == "event":
                if not isinstance(value.get("event_type_ref"), str) or not value.get("event_type_ref"):
                    raise CWValidationError(f"Event Property {prop_id} event_type_ref missing")
            elif prop_type == "effect":
                if not isinstance(value.get("effect_type_ref"), str) or not value.get("effect_type_ref"):
                    raise CWValidationError(f"Effect Property {prop_id} effect_type_ref missing")
            elif prop_type == "mount":
                if not isinstance(value.get("abstraction_ref"), str) or not value.get("abstraction_ref"):
                    raise CWValidationError(f"Mount Property {prop_id} abstraction_ref missing")

    for prop in links:
        value = prop["value"]
        for field in ("parent_ref", "child_ref"):
            ref = value[field]
            if ref not in identities:
                raise CWValidationError(f"Link Property {prop['id']} has dangling {field}: {ref}")

    return document


def ingest_cw(path: str | Path) -> dict[str, Any]:
    return validate_cw(load_cw(path))


def file_refs(document: dict[str, Any]) -> list[str]:
    validate_cw(document)
    refs = [
        entity["id"]
        for entity in document.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str) and entity["id"].startswith("#FILE:")
    ]
    return sorted(refs, key=str.lower)


def filetree(document: dict[str, Any]) -> dict[str, Any]:
    root: dict[str, Any] = {}
    for ref in file_refs(document):
        try:
            path = canonical_file_key_from_ref(ref)
        except Exception as exc:
            raise CWValidationError(f"invalid #FILE identity path: {ref}") from exc
        pure = PurePosixPath(path)
        cursor = root
        for part in pure.parts[:-1]:
            cursor = cursor.setdefault(part, {})
            if not isinstance(cursor, dict):
                raise CWValidationError(f"#FILE hierarchy collision at {part}")
        leaf = pure.parts[-1]
        if leaf in cursor:
            raise CWValidationError(f"#FILE hierarchy collision at {path}")
        cursor[leaf] = ref
    return root


def _tree_lines(tree: dict[str, Any], prefix: str = "") -> list[str]:
    items = sorted(tree.items(), key=lambda item: item[0].lower())
    lines: list[str] = []
    for index, (name, value) in enumerate(items):
        last = index == len(items) - 1
        branch = "└── " if last else "├── "
        lines.append(prefix + branch + name)
        if isinstance(value, dict):
            extension = "    " if last else "│   "
            lines.extend(_tree_lines(value, prefix + extension))
    return lines


def format_filetree(document: dict[str, Any]) -> str:
    tree = filetree(document)
    lines = ["#FILE"]
    lines.extend(_tree_lines(tree))
    return "\n".join(lines)


def links(document: dict[str, Any]) -> list[dict[str, Any]]:
    validate_cw(document)
    result: list[dict[str, Any]] = []
    for entity in document.get("entities", []):
        for prop in entity.get("properties", []):
            if prop.get("property_type_ref") != "link":
                continue
            value = prop["value"]
            result.append({
                "id": prop["id"],
                "owner_ref": entity["id"],
                "ruleset_ref": prop["ruleset_ref"],
                "link_type_ref": value["link_type_ref"],
                "parent_ref": value["parent_ref"],
                "child_ref": value["child_ref"],
                "properties": value.get("properties", {}),
            })
    return sorted(result, key=lambda item: item["id"].lower())


def format_links(document: dict[str, Any]) -> str:
    records = links(document)
    blocks: list[str] = []
    for item in records:
        blocks.append("\n".join([
            f"LINK {item['id']}",
            f"  type: {item['link_type_ref']}",
            f"  parent: {item['parent_ref']}",
            f"  child: {item['child_ref']}",
            f"  ruleset: {item['ruleset_ref']}",
        ]))
    return "\n\n".join(blocks)
