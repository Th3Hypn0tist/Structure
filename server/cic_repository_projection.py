from __future__ import annotations

import copy
import hashlib
import json
from pathlib import PurePosixPath
from typing import Any

from CIC import import_files, validate_cw
from server.codebase_projection import CODE_SUFFIXES
from server.directory_hierarchy_projection import apply_directory_hierarchy_authority
from server.repository_projection import MAX_FILE_CHARS, RepositoryProjectionError

MAX_REPO_FILES = 5000


def _safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("CIC repo projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or any(character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._:-" for character in source_id):
        raise RepositoryProjectionError("CIC repo source_id contains unsupported characters")
    return source_id


def _safe_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("CIC repo file path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise RepositoryProjectionError(f"CIC repo file path must be relative and normalized: {value!r}")
    return str(path)


def _normalize_files(files: Any) -> list[dict[str, str]]:
    if not isinstance(files, list):
        raise RepositoryProjectionError("CIC repo projection requires files array")
    if len(files) > MAX_REPO_FILES:
        raise RepositoryProjectionError(f"CIC repo projection supports at most {MAX_REPO_FILES} files per load")
    normalized: list[dict[str, str]] = []
    seen: set[str] = set()
    for item in files:
        if not isinstance(item, dict):
            raise RepositoryProjectionError("CIC repo file entry must be an object")
        path = _safe_path(item.get("path"))
        if path in seen:
            raise RepositoryProjectionError(f"duplicate CIC repo file path: {path}")
        seen.add(path)
        content = item.get("content")
        if not isinstance(content, str):
            raise RepositoryProjectionError(f"CIC repo file {path} content must be text")
        if len(content) > MAX_FILE_CHARS:
            raise RepositoryProjectionError(f"CIC repo file exceeds {MAX_FILE_CHARS} characters: {path}")
        normalized.append({"path": path, "content": content})
    normalized.sort(key=lambda item: item["path"].lower())
    if not normalized:
        raise RepositoryProjectionError("selected Repo contains no text files")
    return normalized


def _projection_id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:cic:{kind}:{digest}"


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


def _classification(path: str, content: str) -> list[str]:
    suffix = PurePosixPath(path).suffix.lower()
    if suffix in CODE_SUFFIXES:
        return ["code"]
    if suffix == ".md":
        return ["documentation"]
    if suffix == ".json":
        try:
            document = json.loads(content)
        except json.JSONDecodeError:
            return ["structured_data"]
        if isinstance(document, dict):
            format_block = document.get("format")
            contract_format = format_block.get("contract_format") if isinstance(format_block, dict) else None
            if contract_format == "CANONICAL_CONTRACT":
                return ["specification", "cw"]
            if isinstance(contract_format, str) and contract_format:
                return ["specification"]
        return ["structured_data"]
    return ["unclassified"]


def _cw_entity_by_ref(cw: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {
        entity["id"]: entity
        for entity in cw.get("entities", [])
        if isinstance(entity, dict) and isinstance(entity.get("id"), str)
    }


def _data_value(entity: dict[str, Any], data_type_ref: str) -> Any:
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "data":
            continue
        value = prop.get("value")
        if isinstance(value, dict) and value.get("data_type_ref") == data_type_ref:
            return value.get("value")
    return None


def _function_surfaces(entity: dict[str, Any], path: str, language_id: str) -> list[dict[str, Any]]:
    surfaces: list[dict[str, Any]] = []
    for prop in entity.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "function":
            continue
        value = prop.get("value")
        details = value.get("properties") if isinstance(value, dict) else None
        if not isinstance(details, dict):
            continue
        name = details.get("name")
        if not isinstance(name, str) or not name:
            continue
        owner = details.get("owner") if isinstance(details.get("owner"), str) and details.get("owner") else None
        qualified_name = f"{owner}.{name}" if owner else name
        span = details.get("span") if isinstance(details.get("span"), dict) else {}
        line = span.get("line") if isinstance(span.get("line"), int) else 1
        surfaces.append({
            "label": f"{qualified_name}()",
            "name": name,
            "qualified_name": qualified_name,
            "line": line,
            "syntax": "cic_cw_function_property",
            "target_lang": language_id,
            "provenance": path,
            "evidence_kind": "cic_cw_function_property",
            "semantic_status": "active_cw",
            "function_property_ref": prop.get("id"),
            "owner_entity_ref": entity.get("id"),
            "behavior_id": f"BEHAVIOR::{entity.get('id')}::{qualified_name}()",
            "parameters": copy.deepcopy(details.get("parameters", [])),
            "returns_annotation": details.get("returns_annotation"),
            "async": bool(details.get("async")),
            "decorators": copy.deepcopy(details.get("decorators", [])),
            "span": copy.deepcopy(span),
            "decomposition_state": details.get("decomposition_state"),
            "logic_primitives": copy.deepcopy(details.get("logic", {})),
        })
    return surfaces


def _python_import_target(path: str, record: dict[str, Any], available: set[str]) -> str | None:
    if record.get("kind") == "import":
        module = record.get("module")
        if not isinstance(module, str) or not module:
            return None
        bases = [PurePosixPath(*module.split("."))]
    elif record.get("kind") == "from_import":
        module = record.get("module") or ""
        level = record.get("level") if isinstance(record.get("level"), int) else 0
        base = PurePosixPath(path).parent
        for _ in range(max(0, level - 1)):
            base = base.parent
        module_path = PurePosixPath(*[part for part in str(module).split(".") if part])
        bases = [base / module_path] if level else [module_path]
    else:
        return None

    candidates: list[str] = []
    for base in bases:
        text = str(base)
        if text in {"", "."}:
            continue
        candidates.extend([f"{text}.py", f"{text}/__init__.py"])
    matches = [candidate for candidate in candidates if candidate in available]
    return matches[0] if len(matches) == 1 else None


def _implementation_import_evidence(ir: dict[str, Any], available: set[str]) -> list[dict[str, Any]]:
    evidence: list[dict[str, Any]] = []
    for file_record in ir.get("files", []):
        if not isinstance(file_record, dict):
            continue
        path = file_record.get("path")
        language_ir = file_record.get("language_ir")
        if not isinstance(path, str) or not isinstance(language_ir, dict):
            continue
        language_id = language_ir.get("language_id")
        for index, record in enumerate(language_ir.get("imports", [])):
            if not isinstance(record, dict):
                continue
            target = _python_import_target(path, record, available) if language_id == "python" else None
            span = record.get("span") if isinstance(record.get("span"), dict) else {}
            target_reference = record.get("module")
            if not isinstance(target_reference, str) or not target_reference:
                target_reference = repr(record)
            evidence.append({
                "evidence_id": _projection_id("CIC", "implementation-import", f"{path}:{index}:{target_reference}"),
                "source_entity_ref": _file_ref(path),
                "target_entity_ref": _file_ref(target) if target else None,
                "target_reference": target_reference,
                "resolution_status": "RESOLVED" if target else "UNRESOLVED",
                "import_kind": record.get("kind"),
                "line": span.get("line"),
                "provenance": path,
                "evidence_kind": "implementation_import",
                "canonical_dependency_status": "UNRESOLVED",
                "cic_ir": copy.deepcopy(record),
            })
    return evidence


def _derived_abstractions(source_id: str, files: list[dict[str, str]]) -> list[dict[str, Any]]:
    buckets: dict[str, list[str]] = {}
    for item in files:
        for classification in _classification(item["path"], item["content"]):
            buckets.setdefault(classification, []).append(_file_ref(item["path"]))
    return [
        {
            "abstraction_id": f"ABSTRACTION::{source_id}::{kind.upper()}",
            "abstraction_kind": kind,
            "label": kind.replace("_", " ").title(),
            "derived": True,
            "member_refs": sorted(set(refs)),
            "maps_to_structure_tree": True,
        }
        for kind, refs in sorted(buckets.items())
    ]


def build_cic_repository_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    """Project one acquired Repo through CIC without creating a second FILE truth.

    All text files participate in one StructureTree FILE inventory. Only code
    files enter CIC language extraction. Active code semantics are projected
    from the CIC-produced CW document; richer parser evidence remains IR/evidence
    and is never promoted into canonical Link truth by this adapter.
    """
    source_id = _safe_source_id(source_id)
    normalized = _normalize_files(files)
    code_files = [item for item in normalized if PurePosixPath(item["path"]).suffix.lower() in CODE_SUFFIXES]

    cw: dict[str, Any] | None = None
    ir: dict[str, Any] | None = None
    diagnostics = 0
    if code_files:
        bundle = import_files(code_files)
        cw = validate_cw(bundle.cw)
        ir = bundle.ir
        diagnostics = bundle.diagnostics

    cw_entities = _cw_entity_by_ref(cw) if cw is not None else {}
    nodes: list[dict[str, Any]] = []
    files_out: list[dict[str, Any]] = []

    for order, item in enumerate(normalized):
        path = item["path"]
        file_ref = _file_ref(path)
        classes = _classification(path, item["content"])
        entity = cw_entities.get(file_ref)
        language_id = str(_data_value(entity, "language_id") or "unclassified") if entity else "unclassified"
        surfaces = _function_surfaces(entity, path, language_id) if entity else []
        is_code = "code" in classes
        nodes.append({
            "projection_id": _projection_id(source_id, "file", path),
            "source_id": source_id,
            "source_path": path,
            "source_kind": "code_file" if is_code else "file",
            "canonical_ref": file_ref,
            "entity_id": file_ref,
            "identity_ref": file_ref,
            "observed_entity_ref": file_ref,
            "canonical_binding_ref": file_ref if entity else None,
            "canonical_binding_state": "MAPPED" if entity else "UNRESOLVED",
            "label": PurePosixPath(path).name,
            "structural_kind": "code_entity" if is_code else "file",
            "semantic_status": "active_cw" if entity else "source",
            "semantic_node": True,
            "content_classification": classes,
            "target_lang": language_id if is_code else None,
            "properties": {"target_lang": language_id} if is_code else {},
            "function_surfaces": surfaces,
            "function_candidates": [copy.deepcopy(surface) for surface in surfaces],
            "event_surfaces": [],
            "cw_property_refs": [
                prop.get("id") for prop in entity.get("properties", []) if isinstance(prop, dict)
            ] if entity else [],
            "layout_slot": {"group": 0, "depth": len(PurePosixPath(path).parts), "order": order},
        })
        files_out.append({
            "path": path,
            "source_kind": "code_file" if is_code else "file",
            "entity_id": file_ref,
            "identity_ref": file_ref,
            "observed_entity_ref": file_ref,
            "canonical_binding_ref": file_ref if entity else None,
            "canonical_binding_state": "MAPPED" if entity else "UNRESOLVED",
            "canonical": entity is not None,
            "contract_format": "CANONICAL_CONTRACT" if "cw" in classes else None,
            "content_classification": classes,
            "target_lang": language_id if is_code else None,
            "unresolved_count": 0,
            "function_candidates": len(surfaces),
        })

    model: dict[str, Any] = {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "cic-cw",
        "structure_tree": {
            "kind": "structure_tree",
            "abstraction_kind": "repo",
            "derived": True,
            "rebuildable": True,
            "canonical_semantic_authority": False,
            "source_id": source_id,
            "file_refs": sorted(_file_ref(item["path"]) for item in normalized),
        },
        "files": files_out,
        "nodes": nodes,
        "links": [],
        "skipped": [],
        "derived_abstractions": _derived_abstractions(source_id, normalized),
        "semantic_projections": [],
        "implementation_dependency_evidence": _implementation_import_evidence(ir or {}, {item["path"] for item in code_files}),
        "cic_import": {
            "used": bool(code_files),
            "code_files": len(code_files),
            "diagnostics": diagnostics,
            "cw_identity_ref": cw.get("identity", {}).get("id") if cw else None,
            "cw_specification_ref": cw.get("specification_ref") if cw else None,
            "cw_file_refs": sorted(cw_entities),
            "ir_is_canonical_authority": False,
        },
        "projection_policy": {
            "code_semantic_source": "CIC_CW",
            "one_source_file_one_file_identity": True,
            "function_is_file_property": True,
            "function_is_structure_tree_node": False,
            "implementation_import_is_evidence": True,
            "implementation_import_is_not_canonical_dependency": True,
            "event_requires_explicit_trigger_evidence": True,
            "mixed_repo_content_supported": True,
            "structure_tree_is_canonical_semantic_authority": False,
            "cw_is_active_code_semantic_source": True,
            "cic_ir_is_evidence_not_parallel_authority": True,
        },
        "summary": {},
    }

    model = apply_directory_hierarchy_authority(model)
    summary = model.setdefault("summary", {})
    summary.update({
        "selected_files": len(files) if isinstance(files, list) else 0,
        "loaded_files": len(normalized),
        "skipped_files": 0,
        "semantic_nodes": len(files_out),
        "semantic_node_count": len(files_out),
        "projected_nodes": len(model.get("nodes", [])),
        "rendered_objects": len(model.get("nodes", [])),
        "derived_abstractions": len(model["derived_abstractions"]),
        "implementation_dependency_evidence": len(model["implementation_dependency_evidence"]),
        "function_properties": sum(len(node.get("function_surfaces", [])) for node in nodes),
        "cic_diagnostics": diagnostics,
        "content_classification": {
            abstraction["abstraction_kind"]: len(abstraction["member_refs"])
            for abstraction in model["derived_abstractions"]
        },
    })
    return model
