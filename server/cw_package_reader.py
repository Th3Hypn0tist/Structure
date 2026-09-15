from __future__ import annotations

import base64
import copy
import json
import urllib.parse
from pathlib import PurePosixPath
from typing import Any

from CIC import validate_cw


class CWPackageError(ValueError):
    pass


FORMAT_ENTRY = ("Format", "CW.json")
NODETYPE_EXTENSION = ".cwn"
MODEL_EXTENSION = ".cw"
RULESET_NODETYPE_READS = "RULESET_NODETYPE_READS"
RULESET_NODETYPE_EXTENDS = "RULESET_NODETYPE_EXTENDS"


def _parse_object(content: str, label: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError as exc:
        raise CWPackageError(f"invalid CW package JSON serialization in {label}: {exc}") from exc
    if not isinstance(value, dict):
        raise CWPackageError(f"CW package artifact root must be an object: {label}")
    return value


def _normalize_upload_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWPackageError("CW package upload path must be a non-empty string")
    raw = value.strip()
    if "\\" in raw:
        raise CWPackageError(f"CW package path must use '/' separators: {value!r}")
    path = PurePosixPath(raw)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise CWPackageError(f"invalid CW package upload path: {value!r}")
    return str(path)


def _normalize_relative_ref(value: Any, context: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWPackageError(f"{context} must be a non-empty relative path")
    raw = value.strip()
    if "\\" in raw:
        raise CWPackageError(f"{context} must use '/' separators")
    path = PurePosixPath(raw)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise CWPackageError(f"invalid {context}: {value!r}")
    return str(path)


def _join(root: str, relative: str) -> str:
    return str(PurePosixPath(root) / PurePosixPath(relative)) if root else str(PurePosixPath(relative))


def _package_root_from_format_path(path: str) -> str | None:
    parts = PurePosixPath(path).parts
    if len(parts) < 2 or tuple(parts[-2:]) != FORMAT_ENTRY:
        return None
    prefix = parts[:-2]
    return str(PurePosixPath(*prefix)) if prefix else ""


def _uploaded_files(files: Any) -> dict[str, str]:
    if not isinstance(files, list) or not files:
        raise CWPackageError("CW package ingress requires a non-empty files array")
    uploaded: dict[str, str] = {}
    for item in files:
        if not isinstance(item, dict):
            raise CWPackageError("CW package upload entry must be an object")
        path = _normalize_upload_path(item.get("path"))
        has_text = "content" in item
        has_binary = "content_base64" in item
        if has_text == has_binary:
            raise CWPackageError(f"CW package artifact requires exactly one content encoding: {path}")
        if has_text:
            content = item.get("content")
            if not isinstance(content, str):
                raise CWPackageError(f"CW package artifact content must be text: {path}")
            normalized_content = content
        else:
            encoded = item.get("content_base64")
            if not isinstance(encoded, str):
                raise CWPackageError(f"CW package binary artifact content_base64 must be text: {path}")
            try:
                base64.b64decode(encoded, validate=True)
            except Exception as exc:
                raise CWPackageError(f"CW package binary artifact has invalid base64: {path}") from exc
            normalized_content = ""
        if path in uploaded:
            raise CWPackageError(f"duplicate CW package upload path: {path}")
        uploaded[path] = normalized_content
    return uploaded


def _package_roots(uploaded: dict[str, str]) -> list[str]:
    roots = {
        root for path in uploaded
        for root in [_package_root_from_format_path(path)]
        if root is not None
    }
    return sorted(roots)


def is_cw_package_files(files: Any) -> bool:
    try:
        uploaded = _uploaded_files(files)
    except CWPackageError:
        return False
    return bool(_package_roots(uploaded))


def _require_uploaded_object(uploaded: dict[str, str], path: str, context: str) -> dict[str, Any]:
    content = uploaded.get(path)
    if content is None:
        raise CWPackageError(f"CW package {context} artifact missing: {path}")
    return _parse_object(content, path)


def _nodetype_list_property(entity: dict[str, Any], ruleset_ref: str, context: str) -> list[str]:
    properties = entity.get("properties")
    if not isinstance(properties, list):
        raise CWPackageError(f"NodeType artifact properties must be an array: {context}")
    matches = [prop for prop in properties if isinstance(prop, dict) and prop.get("ruleset_ref") == ruleset_ref]
    if len(matches) > 1:
        raise CWPackageError(f"NodeType artifact has multiple {ruleset_ref} Properties: {context}")
    if not matches:
        return []
    value = matches[0].get("value")
    payload = value.get("value") if isinstance(value, dict) else None
    if not isinstance(payload, list) or any(not isinstance(item, str) or not item for item in payload):
        raise CWPackageError(f"NodeType {ruleset_ref} value must be an array of non-empty strings: {context}")
    if len(set(payload)) != len(payload):
        raise CWPackageError(f"NodeType {ruleset_ref} value contains duplicate refs: {context}")
    return list(payload)


def _load_nodetypes(
    uploaded: dict[str, str],
    *,
    format_root: str,
    nodetypes_ref: str,
    universal_reads: list[str],
    primary_family_ref: str,
) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    nodetypes_root = _join(format_root, nodetypes_ref)
    prefix = nodetypes_root + "/"
    artifacts = sorted(
        path for path in uploaded
        if path.startswith(prefix) and PurePosixPath(path).suffix.lower() == NODETYPE_EXTENSION
    )
    if not artifacts:
        raise CWPackageError(f"CW package NodeTypes registry is empty: {nodetypes_root}")

    index: dict[str, dict[str, Any]] = {}
    family_artifacts: dict[str, set[str]] = {}
    for path in artifacts:
        relative = PurePosixPath(path[len(prefix):])
        if len(relative.parts) < 2:
            raise CWPackageError(f"NodeType artifact must be inside a family directory: {path}")
        family_id = relative.parts[0]
        family_ref = f"#{family_id}"
        subtype_parts = list(relative.parts[1:])
        filename = subtype_parts[-1]
        subtype_parts[-1] = filename[: -len(NODETYPE_EXTENSION)]
        type_ref = family_id if subtype_parts == ["index"] else "/".join([family_id, *subtype_parts])
        if type_ref in index:
            raise CWPackageError(f"duplicate NodeType ref derived from registry: {type_ref}")

        entity = _parse_object(uploaded[path], path)
        index[type_ref] = {
            "type_ref": type_ref,
            "family_id": family_id,
            "family_ref": family_ref,
            "artifact_path": path,
            "entity": entity,
            "reads": _nodetype_list_property(entity, RULESET_NODETYPE_READS, path),
            "extends": _nodetype_list_property(entity, RULESET_NODETYPE_EXTENDS, path),
            "effective_reads": [],
        }
        family_artifacts.setdefault(family_id, set()).add(str(relative))

    for family_id, relative_paths in family_artifacts.items():
        if f"{family_id}/index.cwn" not in relative_paths:
            raise CWPackageError(f"NodeType family {family_id} is missing required base artifact index.cwn")

    for type_ref, node_type in index.items():
        for parent_ref in node_type["extends"]:
            if parent_ref not in index:
                raise CWPackageError(f"NodeType {type_ref}.extends does not resolve: {parent_ref}")

    visiting: set[str] = set()
    visited: set[str] = set()

    def resolve(type_ref: str) -> list[str]:
        if type_ref in visited:
            return list(index[type_ref]["effective_reads"])
        if type_ref in visiting:
            raise CWPackageError(f"NodeType inheritance cycle includes: {type_ref}")
        visiting.add(type_ref)
        ordered: list[str] = []
        seen: set[str] = set()

        def add(values: list[str]) -> None:
            for value in values:
                if value not in seen:
                    seen.add(value)
                    ordered.append(value)

        add(universal_reads)
        for parent_ref in index[type_ref]["extends"]:
            add(resolve(parent_ref))
        add(index[type_ref]["reads"])
        visiting.remove(type_ref)
        visited.add(type_ref)
        index[type_ref]["effective_reads"] = ordered
        return list(ordered)

    for type_ref in sorted(index):
        resolve(type_ref)

    families: list[dict[str, Any]] = []
    for family_id in sorted(family_artifacts):
        family_ref = f"#{family_id}"
        base = index[family_id]
        families.append({
            "family_id": family_id,
            "family_ref": family_ref,
            "base_type_ref": family_id,
            "artifact_path": base["artifact_path"],
            "name": base["entity"].get("name") if isinstance(base["entity"].get("name"), str) else family_id,
            "primary": family_ref == primary_family_ref,
        })

    if primary_family_ref not in {item["family_ref"] for item in families}:
        raise CWPackageError(f"CW primary_family_ref does not resolve in NodeTypes registry: {primary_family_ref}")
    families.sort(key=lambda item: (not item["primary"], item["family_id"].lower()))
    return families, index


def _compose_model(
    uploaded: dict[str, str],
    *,
    package_root: str,
    cw_format: dict[str, Any],
) -> tuple[dict[str, Any], str, str]:
    model_root_ref = _normalize_relative_ref(cw_format.get("model_root"), "CW.model_root")
    model_root = _join(package_root, model_root_ref)
    closure = cw_format.get("model_closure")
    if not isinstance(closure, dict):
        raise CWPackageError("CW.model_closure must be an object")
    manifest_ref = _normalize_relative_ref(
        closure.get("manifest") or f"{model_root_ref}/model.cw",
        "CW.model_closure.manifest",
    )
    manifest_path = _join(package_root, manifest_ref)
    manifest = _require_uploaded_object(uploaded, manifest_path, "Model manifest")
    shards = manifest.get("shards")
    if not isinstance(shards, list):
        raise CWPackageError("CW package Model manifest shards must be an array")
    inline_entities = manifest.get("entities")
    if not isinstance(inline_entities, list) or inline_entities:
        raise CWPackageError("CW package sharded Model manifest entities must be an empty array")

    entities: list[dict[str, Any]] = []
    seen_entity_refs: set[str] = set()
    seen_artifact_refs: set[str] = set()
    expected_model_paths = {manifest_path}
    for record in shards:
        if not isinstance(record, dict):
            raise CWPackageError("CW package Model shard entry must be an object")
        entity_ref = record.get("entity_ref")
        artifact_ref = _normalize_relative_ref(record.get("artifact_ref"), "Model.shards[].artifact_ref")
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWPackageError("Model.shards[].entity_ref must be a non-empty string")
        if entity_ref in seen_entity_refs:
            raise CWPackageError(f"duplicate Model shard entity_ref: {entity_ref}")
        if artifact_ref in seen_artifact_refs:
            raise CWPackageError(f"duplicate Model shard artifact_ref: {artifact_ref}")
        seen_entity_refs.add(entity_ref)
        seen_artifact_refs.add(artifact_ref)
        shard_path = _join(model_root, artifact_ref)
        expected_model_paths.add(shard_path)
        shard = _require_uploaded_object(uploaded, shard_path, "Model shard")
        if shard.get("id") != entity_ref:
            raise CWPackageError(
                f"CW package shard identity mismatch: manifest {entity_ref!r}, shard {shard.get('id')!r}"
            )
        if not isinstance(shard.get("properties"), list):
            raise CWPackageError(f"CW package shard Entity properties must be an array: {shard_path}")
        entities.append(copy.deepcopy(shard))

    model_prefix = model_root + "/"
    uploaded_model_cw = {
        path for path in uploaded
        if path.startswith(model_prefix) and PurePosixPath(path).suffix.lower() == MODEL_EXTENSION
    }
    extras = sorted(uploaded_model_cw - expected_model_paths)
    if extras:
        raise CWPackageError(f"CW package Model contains .cw artifacts outside manifest closure: {extras}")
    missing = sorted(expected_model_paths - set(uploaded))
    if missing:
        raise CWPackageError(f"CW package Model manifest closure is missing artifacts: {missing}")

    assembled = copy.deepcopy(manifest)
    assembled["entities"] = entities
    assembled.setdefault("serialization", {})["assembled_from_package_shards"] = True
    return validate_cw(assembled), model_root, manifest_path


def _asset_file_type_index(dr: dict[str, Any]) -> dict[str, set[str]]:
    records = dr.get("asset_file_types")
    if not isinstance(records, list) or not records:
        raise CWPackageError("DR.asset_file_types must be a non-empty array")
    result: dict[str, set[str]] = {}
    for record in records:
        if not isinstance(record, dict):
            raise CWPackageError("DR.asset_file_types entries must be objects")
        type_ref = record.get("id")
        extensions = record.get("extensions")
        if not isinstance(type_ref, str) or not type_ref or type_ref in result:
            raise CWPackageError("DR.asset_file_types ids must be unique non-empty strings")
        if not isinstance(extensions, list) or not extensions or any(
            not isinstance(extension, str) or not extension.startswith(".") for extension in extensions
        ):
            raise CWPackageError(f"DR asset file type {type_ref} requires extension strings")
        result[type_ref] = set(extensions)
    return result


def _validate_assets(
    uploaded: dict[str, str],
    *,
    package_root: str,
    cw_format: dict[str, Any],
    dr: dict[str, Any],
    entity_index: dict[str, dict[str, Any]],
    entity_family_refs: dict[str, str],
) -> None:
    asset_model = cw_format.get("asset_model")
    if not isinstance(asset_model, dict):
        raise CWPackageError("CW.asset_model must be an object")
    asset_root_ref = _normalize_relative_ref(asset_model.get("root"), "CW.asset_model.root")
    file_types = _asset_file_type_index(dr)

    for entity_ref, entity in entity_index.items():
        assets = [
            prop for prop in entity.get("properties", [])
            if isinstance(prop, dict) and prop.get("property_type_ref") == "asset"
        ]
        if len(assets) > 1:
            raise CWPackageError(f"Entity {entity_ref} owns more than one Asset Property")
        if not assets:
            continue
        prop = assets[0]
        value = prop.get("value")
        if not isinstance(value, dict):
            raise CWPackageError(f"Asset Property {prop.get('id')} value must be an object")
        asset_ref = _normalize_relative_ref(value.get("asset_ref"), f"Asset {prop.get('id')}.asset_ref")
        file_type_ref = value.get("file_type_ref")
        if not isinstance(file_type_ref, str) or file_type_ref not in file_types:
            raise CWPackageError(f"Asset Property {prop.get('id')} file_type_ref does not resolve: {file_type_ref!r}")

        family_ref = entity_family_refs[entity_ref]
        family_id = family_ref.removeprefix("#")
        required_prefix = f"{asset_root_ref}/{family_id}/"
        if not asset_ref.startswith(required_prefix):
            raise CWPackageError(
                f"Asset Property {prop.get('id')} must be under identity-family directory {required_prefix}"
            )
        absolute_asset_path = _join(package_root, asset_ref)
        if absolute_asset_path not in uploaded:
            raise CWPackageError(f"Asset Property {prop.get('id')} payload missing: {absolute_asset_path}")

        asset_path = PurePosixPath(asset_ref)
        expected_stem = urllib.parse.quote(entity_ref, safe="-._~")
        if asset_path.stem != expected_stem:
            raise CWPackageError(
                f"Asset Property {prop.get('id')} filename stem must equal percent-encoded Entity.id {expected_stem!r}"
            )
        if asset_path.suffix not in file_types[file_type_ref]:
            raise CWPackageError(
                f"Asset Property {prop.get('id')} extension {asset_path.suffix!r} is not allowed by {file_type_ref}"
            )


def read_cw_package_files(files: Any) -> dict[str, Any]:
    uploaded = _uploaded_files(files)
    roots = _package_roots(uploaded)
    if len(roots) != 1:
        raise CWPackageError(f"CW package ingress requires exactly one Format/CW.json; found {len(roots)}")
    package_root = roots[0]
    format_root = _join(package_root, "Format")
    cw_format = _require_uploaded_object(uploaded, _join(format_root, "CW.json"), "CW Format")

    ccf_ref = _normalize_relative_ref(cw_format.get("ccf_ref"), "CW.ccf_ref")
    dr_ref = _normalize_relative_ref(cw_format.get("dr_ref"), "CW.dr_ref")
    nodetypes_ref = _normalize_relative_ref(cw_format.get("nodetypes_ref"), "CW.nodetypes_ref")
    ccf = _require_uploaded_object(uploaded, _join(format_root, ccf_ref), "CCF")
    dr = _require_uploaded_object(uploaded, _join(format_root, dr_ref), "DR")

    primary_family_ref = cw_format.get("primary_family_ref")
    if not isinstance(primary_family_ref, str) or not primary_family_ref.startswith("#") or len(primary_family_ref) < 2:
        raise CWPackageError("CW.primary_family_ref must be a canonical family ref beginning with '#'")

    universal = cw_format.get("universal_node")
    if not isinstance(universal, dict):
        raise CWPackageError("CW.universal_node must be an object")
    universal_reads = universal.get("reads")
    if not isinstance(universal_reads, list) or any(not isinstance(item, str) or not item for item in universal_reads):
        raise CWPackageError("CW.universal_node.reads must be an array of non-empty strings")
    if len(set(universal_reads)) != len(universal_reads):
        raise CWPackageError("CW.universal_node.reads must not contain duplicates")

    families, nodetypes = _load_nodetypes(
        uploaded,
        format_root=format_root,
        nodetypes_ref=nodetypes_ref,
        universal_reads=list(universal_reads),
        primary_family_ref=primary_family_ref,
    )
    document, model_root, manifest_path = _compose_model(
        uploaded,
        package_root=package_root,
        cw_format=cw_format,
    )

    model_format = document.get("format")
    model_format_version = model_format.get("format_version") if isinstance(model_format, dict) else None
    ccf_version = ccf.get("version")
    if isinstance(model_format_version, str) and isinstance(ccf_version, str) and model_format_version != ccf_version:
        raise CWPackageError(
            f"Model format_version {model_format_version!r} does not match package CCF version {ccf_version!r}"
        )

    entity_index: dict[str, dict[str, Any]] = {}
    properties_by_entity: dict[str, dict[str, dict[str, Any]]] = {}
    entity_nodetypes: dict[str, str] = {}
    entity_family_refs: dict[str, str] = {}
    for entity in document.get("entities", []):
        entity_ref = entity["id"]
        entity_type_ref = entity.get("entity_type_ref")
        if not isinstance(entity_type_ref, str) or entity_type_ref not in nodetypes:
            raise CWPackageError(f"Entity {entity_ref} NodeType does not resolve: {entity_type_ref!r}")
        node_type = nodetypes[entity_type_ref]
        family_ref = node_type["family_ref"]
        if not entity_ref.startswith(f"{family_ref}:"):
            raise CWPackageError(
                f"Entity {entity_ref} identity family does not match NodeType {entity_type_ref} ({family_ref})"
            )
        entity_index[entity_ref] = entity
        entity_nodetypes[entity_ref] = entity_type_ref
        entity_family_refs[entity_ref] = family_ref

        local_properties: dict[str, dict[str, Any]] = {}
        for prop in entity.get("properties", []):
            prop_id = prop.get("id") if isinstance(prop, dict) else None
            if not isinstance(prop_id, str) or not prop_id:
                raise CWPackageError(f"Entity {entity_ref} contains Property without non-empty id")
            if prop_id in local_properties:
                raise CWPackageError(f"duplicate Property id in Entity {entity_ref}: {prop_id}")
            local_properties[prop_id] = prop
        properties_by_entity[entity_ref] = local_properties

    _validate_assets(
        uploaded,
        package_root=package_root,
        cw_format=cw_format,
        dr=dr,
        entity_index=entity_index,
        entity_family_refs=entity_family_refs,
    )

    return {
        "kind": "cw_package",
        "package_root": package_root,
        "format_root": format_root,
        "model_root": model_root,
        "manifest_path": manifest_path,
        "document": document,
        "cw_format": cw_format,
        "ccf": ccf,
        "dr": dr,
        "primary_family_ref": primary_family_ref,
        "universal_reads": list(universal_reads),
        "families": families,
        "nodetypes": nodetypes,
        "entity_index": entity_index,
        "properties_by_entity": properties_by_entity,
        "entity_nodetypes": entity_nodetypes,
        "entity_family_refs": entity_family_refs,
    }


def read_cw_input(files: Any) -> dict[str, Any]:
    if not is_cw_package_files(files):
        raise CWPackageError("CW ingress requires a self-contained CW package")
    package = read_cw_package_files(files)
    return {"document": package["document"], "package": package}
