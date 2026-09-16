from __future__ import annotations

import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any

from CIC.identity import canonical_file_key_from_ref
from server.cw_projection_behavior_surfaces import event_surfaces, function_surfaces


class CWProjectionError(ValueError):
    pass


def safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CWProjectionError("CW projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or any(
        character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._:-"
        for character in source_id
    ):
        raise CWProjectionError("CW source_id contains unsupported characters")
    return source_id


def projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:cw:{kind}:{digest}"


def entity_label(entity: dict[str, Any]) -> str:
    name = entity.get("name")
    if isinstance(name, str) and name.strip():
        return name.strip()
    return str(entity.get("id") or "Entity")


def readable_types(package: dict[str, Any], entity: dict[str, Any]) -> set[str]:
    type_ref = package["entity_nodetypes"].get(entity.get("id"))
    node_type = package["nodetypes"].get(type_ref)
    if not isinstance(node_type, dict):
        return set()
    return set(node_type.get("effective_reads", []))


def family_for_entity(entity: dict[str, Any], package: dict[str, Any]) -> tuple[str, str, str] | None:
    entity_ref = entity.get("id")
    family_ref = package["entity_family_refs"].get(entity_ref)
    if not isinstance(family_ref, str):
        return None
    family_id = family_ref.removeprefix("#")
    structural_kind = "file" if family_ref == "#FILE" else family_id.lower()
    return family_ref, family_id, structural_kind


def family_definitions(package: dict[str, Any]) -> list[tuple[str, str, str]]:
    return [
        (
            item["family_ref"],
            item["family_id"],
            "file" if item["family_ref"] == "#FILE" else item["family_id"].lower(),
        )
        for item in package["families"]
    ]


def family_path(entity: dict[str, Any], family_ref: str) -> str | None:
    ref = entity.get("id")
    if not isinstance(ref, str):
        return None
    if family_ref == "#FILE":
        try:
            return canonical_file_key_from_ref(ref)
        except Exception:
            return None
    prefix = f"{family_ref}:"
    if not ref.startswith(prefix):
        return None
    raw = ref[len(prefix):]
    parts = raw.split(":") if raw else []
    if not parts or any(not part or part in {".", ".."} or "/" in part or "\\" in part for part in parts):
        return None
    return "/".join(parts)


def canonical_entity_node(
    source_id: str,
    entity: dict[str, Any],
    order: int,
    package: dict[str, Any],
) -> dict[str, Any]:
    ref = entity["id"]
    family = family_for_entity(entity, package)
    family_ref = family[0] if family else None
    resolved_family_path = family_path(entity, family_ref) if family_ref else None
    label = entity_label(entity)
    if resolved_family_path:
        label = PurePosixPath(resolved_family_path).name
    reads = readable_types(package, entity)
    functions = function_surfaces(entity, reads)
    events = event_surfaces(entity, reads)
    node_type_ref = package["entity_nodetypes"].get(ref)
    return {
        "projection_id": projection_id(source_id, "entity", ref),
        "source_id": source_id,
        "source_path": resolved_family_path,
        "source_kind": "cw_entity",
        "canonical_ref": ref,
        "canonical_binding_ref": ref,
        "canonical_binding_state": "CANONICAL",
        "entity_id": ref,
        "identity_ref": ref,
        "label": label,
        "structural_kind": family[2] if family else "entity",
        "semantic_status": "canonical",
        "semantic_node": True,
        "entity_type_ref": entity.get("entity_type_ref"),
        "nodetype_ref": node_type_ref,
        "effective_reads": sorted(reads),
        "identity_family_ref": family_ref,
        "content_classification": ["cw"],
        "properties": {},
        "function_surfaces": functions,
        "function_candidates": [copy.deepcopy(surface) for surface in functions],
        "event_surfaces": events,
        "cw_property_ids": [
            prop.get("id")
            for prop in entity.get("properties", [])
            if isinstance(prop, dict)
        ],
        "layout_slot": {"group": 0, "depth": 0, "order": order},
    }


def structural_node(
    source_id: str,
    *,
    kind: str,
    structural_ref: str,
    label: str,
    depth: int,
    order: int,
    family_ref: str | None = None,
    path: str | None = None,
) -> dict[str, Any]:
    return {
        "projection_id": projection_id(source_id, kind, structural_ref),
        "source_id": source_id,
        "source_kind": kind,
        "canonical_ref": None,
        "canonical_binding_ref": None,
        "canonical_binding_state": "DERIVED_NAVIGATION",
        "entity_id": None,
        "identity_ref": structural_ref,
        "structural_ref": structural_ref,
        "label": label,
        "structural_kind": kind,
        "semantic_status": "structural",
        "semantic_node": False,
        "entity_type_ref": None,
        "nodetype_ref": None,
        "effective_reads": None,
        "identity_family_ref": family_ref,
        "structure_tree_path": path,
        "content_classification": ["structure_tree"],
        "properties": {},
        "function_surfaces": [],
        "function_candidates": [],
        "event_surfaces": [],
        "cw_property_ids": [],
        "layout_slot": {"group": 0, "depth": depth, "order": order},
    }
