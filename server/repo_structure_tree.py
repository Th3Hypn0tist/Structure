from __future__ import annotations

import hashlib
import json
from pathlib import PurePosixPath
from typing import Any

from server.aigmos_coverage_projection import apply_coverage_sweep_abstraction_evidence
from server.aigmos_repository_adapter import MAIN_ABSTRACTION_MAP_ID, build_aigmos_repository_projection
from server.codebase_comment_projection import apply_code_comment_evidence
from server.codebase_event_projection import finalize_codebase_event_projection
from server.codebase_function_projection import apply_codebase_function_projection
from server.codebase_literal_entity_projection import apply_codebase_literal_entity_projection
from server.codebase_marker_projection import apply_codebase_marker_bindings
from server.codebase_projection import CODE_SUFFIXES, build_codebase_projection
from server.codebase_reader_rules import apply_codebase_cw_reader_rules
from server.codebase_semantic_analysis import apply_codebase_semantic_analysis
from server.directory_hierarchy_projection import apply_directory_hierarchy_authority
from server.repository_projection import MAX_FILE_CHARS, RepositoryProjectionError, build_repository_projection as build_generic_spec_projection

MAX_REPO_FILES = 5000


def _safe_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("repo file path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise RepositoryProjectionError(f"repo file path must be relative and normalized: {value!r}")
    return str(path)


def _safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("repo projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or any(character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._:-" for character in source_id):
        raise RepositoryProjectionError("repo source_id contains unsupported characters")
    return source_id


def _id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:{kind}:{digest}"


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


def _json_document(content: str) -> dict[str, Any] | None:
    try:
        value = json.loads(content)
    except json.JSONDecodeError:
        return None
    return value if isinstance(value, dict) else None


def _json_contract_format(content: str) -> str | None:
    value = _json_document(content)
    if value is None:
        return None
    format_block = value.get("format")
    if not isinstance(format_block, dict):
        return None
    contract_format = format_block.get("contract_format")
    return contract_format if isinstance(contract_format, str) and contract_format else None


def _json_is_explicit_specification(content: str) -> bool:
    value = _json_document(content)
    if value is None:
        return False
    if _json_contract_format(content) is not None:
        return True
    source_role = value.get("source_role")
    if isinstance(source_role, str) and source_role:
        return True
    identity = value.get("identity")
    if isinstance(identity, dict):
        if identity.get("id") == MAIN_ABSTRACTION_MAP_ID:
            return True
        identity_type = identity.get("type")
        if isinstance(identity_type, str) and identity_type:
            return True
    return False


def _classification(path: str, content: str) -> list[str]:
    suffix = PurePosixPath(path).suffix.lower()
    result: list[str] = []
    if suffix in CODE_SUFFIXES:
        result.append("code")
    elif suffix == ".json":
        contract_format = _json_contract_format(content)
        if _json_is_explicit_specification(content):
            result.append("specification")
            if contract_format == "CANONICAL_CONTRACT":
                result.append("cw")
        else:
            result.append("structured_data")
    elif suffix == ".md":
        result.append("documentation")
    return result or ["unclassified"]


def _empty_model(source_id: str) -> dict[str, Any]:
    return {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "structure-tree",
        "structure_tree": {"kind": "structure_tree", "abstraction_kind": "repo", "source_id": source_id},
        "files": [],
        "nodes": [],
        "links": [],
        "skipped": [],
        "derived_abstractions": [],
        "semantic_projections": [],
        "projection_policy": {
            "structure_tree_is_repo_abstraction": True,
            "structure_tree_is_canonical_semantic_authority": False,
            "source_transport_is_not_content_semantics": True,
            "file_is_entity_node": True,
            "directory_is_abstraction": True,
            "mixed_repo_content_supported": True,
            "every_text_file_is_structure_tree_node": True,
            "file_suffix_does_not_control_structure_tree_membership": True,
        },
        "summary": {},
    }


def _normalize_files(files: Any) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    if not isinstance(files, list):
        raise RepositoryProjectionError("repo projection requires files array")
    if len(files) > MAX_REPO_FILES:
        raise RepositoryProjectionError(f"repo projection supports at most {MAX_REPO_FILES} files per load")
    normalized: list[dict[str, str]] = []
    skipped: list[dict[str, str]] = []
    seen: set[str] = set()
    for item in files:
        if not isinstance(item, dict):
            raise RepositoryProjectionError("repo file entry must be an object")
        path = _safe_path(item.get("path"))
        if path in seen:
            raise RepositoryProjectionError(f"duplicate repo file path: {path}")
        seen.add(path)
        content = item.get("content")
        if not isinstance(content, str):
            raise RepositoryProjectionError(f"repo file {path} content must be text")
        if len(content) > MAX_FILE_CHARS:
            raise RepositoryProjectionError(f"repo file exceeds {MAX_FILE_CHARS} characters: {path}")
        normalized.append({"path": path, "content": content})
    normalized.sort(key=lambda item: item["path"].lower())
    if not normalized:
        raise RepositoryProjectionError("selected repo contains no text files")
    return normalized, skipped


def _add_non_code_files(model: dict[str, Any], files: list[dict[str, str]]) -> None:
    known = {node.get("source_path") for node in model.get("nodes", []) if isinstance(node, dict)}
    for order, item in enumerate(files):
        path = item["path"]
        if path in known:
            continue
        classes = _classification(path, item["content"])
        observed_ref = _file_ref(path)
        model["nodes"].append({
            "projection_id": _id(model["source_id"], "file", path),
            "source_id": model["source_id"],
            "source_path": path,
            "source_kind": "file",
            "canonical_ref": observed_ref,
            "entity_id": observed_ref,
            "observed_entity_ref": observed_ref,
            "canonical_binding_ref": None,
            "canonical_binding_state": "UNRESOLVED",
            "label": PurePosixPath(path).name,
            "structural_kind": "file",
            "semantic_status": "source",
            "semantic_node": True,
            "content_classification": classes,
            "properties": {},
            "event_surfaces": [],
            "layout_slot": {"group": 0, "depth": len(PurePosixPath(path).parts), "order": order},
        })
        model["files"].append({
            "path": path,
            "source_kind": "file",
            "entity_id": observed_ref,
            "observed_entity_ref": observed_ref,
            "canonical_binding_ref": None,
            "canonical_binding_state": "UNRESOLVED",
            "canonical": "cw" in classes,
            "contract_format": _json_contract_format(item["content"]) if PurePosixPath(path).suffix.lower() == ".json" else None,
            "content_classification": classes,
            "unresolved_count": 0,
        })


def _derived_abstractions(source_id: str, files: list[dict[str, str]]) -> list[dict[str, Any]]:
    buckets: dict[str, list[str]] = {}
    for item in files:
        for classification in _classification(item["path"], item["content"]):
            buckets.setdefault(classification, []).append(_file_ref(item["path"]))
    labels = {
        "code": "Code",
        "specification": "Specifications",
        "documentation": "Documentation",
        "cw": "CW",
        "structured_data": "Structured Data",
        "unclassified": "Unclassified",
    }
    return [
        {
            "abstraction_id": f"ABSTRACTION::{source_id}::{kind.upper()}",
            "abstraction_kind": kind,
            "label": labels.get(kind, kind.title()),
            "derived": True,
            "member_refs": sorted(set(members)),
            "maps_to_structure_tree": True,
        }
        for kind, members in sorted(buckets.items())
    ]


def _identity_source_refs(spec_files: list[dict[str, str]]) -> dict[str, set[str]]:
    result: dict[str, set[str]] = {}
    for item in spec_files:
        document = _json_document(item["content"])
        identity = document.get("identity") if isinstance(document, dict) else None
        identity_id = identity.get("id") if isinstance(identity, dict) else None
        if isinstance(identity_id, str) and identity_id:
            result.setdefault(identity_id, set()).add(_file_ref(item["path"]))
    return result


def _semantic_evidence_refs(node: dict[str, Any], known_paths: set[str], identity_refs: dict[str, set[str]]) -> list[str]:
    refs: set[str] = set()
    for field in ("source_path", "coverage_source"):
        path = node.get(field)
        if isinstance(path, str) and path in known_paths:
            refs.add(_file_ref(path))
    canonical_ref = node.get("canonical_ref")
    if isinstance(canonical_ref, str):
        matches = identity_refs.get(canonical_ref, set())
        if len(matches) == 1:
            refs.update(matches)
    for surface in node.get("event_surfaces", []) if isinstance(node.get("event_surfaces"), list) else []:
        provenance = surface.get("provenance") if isinstance(surface, dict) else None
        if isinstance(provenance, str) and provenance in known_paths:
            refs.add(_file_ref(provenance))
    return sorted(refs)


def _bind_semantic_projection_to_structure_tree(wrapper: dict[str, Any], spec_files: list[dict[str, str]]) -> dict[str, Any]:
    known_paths = {item["path"] for item in spec_files}
    member_refs = sorted(_file_ref(path) for path in known_paths)
    identity_refs = _identity_source_refs(spec_files)
    wrapper["structure_tree_member_refs"] = member_refs
    wrapper["source_members"] = [
        {"source_path": path, "structure_tree_member_ref": _file_ref(path)}
        for path in sorted(known_paths)
    ]
    model = wrapper.get("model")
    if not isinstance(model, dict):
        return wrapper
    model["structure_tree_member_refs"] = member_refs
    for node in model.get("nodes", []) if isinstance(model.get("nodes"), list) else []:
        if not isinstance(node, dict):
            continue
        refs = _semantic_evidence_refs(node, known_paths, identity_refs)
        node["structure_tree_member_refs"] = refs
        node["structure_tree_mapping_state"] = "MAPPED" if refs else "UNRESOLVED"
    for link in model.get("links", []) if isinstance(model.get("links"), list) else []:
        if not isinstance(link, dict):
            continue
        provenance = link.get("provenance")
        refs = [_file_ref(provenance)] if isinstance(provenance, str) and provenance in known_paths else []
        link["structure_tree_member_refs"] = refs
        link["structure_tree_mapping_state"] = "MAPPED" if refs else "UNRESOLVED"
    return wrapper


def _semantic_spec_projection(source_id: str, normalized: list[dict[str, str]]) -> dict[str, Any] | None:
    spec_files = [item for item in normalized if "specification" in _classification(item["path"], item["content"])]
    if not spec_files:
        return None
    tuples = [(item["path"], item["content"]) for item in spec_files]
    aigmos = build_aigmos_repository_projection(tuples, source_id=source_id, selected_files=len(spec_files), skipped=[])
    if aigmos is not None:
        wrapper = {
            "projection_kind": "specification",
            "reader": "aigmos-abstraction-coverage-sweep",
            "maps_to_structure_tree": True,
            "model": apply_coverage_sweep_abstraction_evidence(aigmos, tuples),
        }
    else:
        wrapper = {
            "projection_kind": "specification",
            "reader": "generic-specification",
            "maps_to_structure_tree": True,
            "model": build_generic_spec_projection(spec_files, source_id=source_id),
        }
    return _bind_semantic_projection_to_structure_tree(wrapper, spec_files)


def _demote_implementation_dependency_evidence(model: dict[str, Any]) -> None:
    """Normalize implementation imports/includes as evidence, never CW dependency truth."""
    evidence: list[dict[str, Any]] = []

    for relation in model.pop("implementation_relations", []):
        if not isinstance(relation, dict) or relation.get("relation_kind") != "import":
            continue
        evidence.append({
            "evidence_id": relation.get("relation_id"),
            "source_entity_ref": relation.get("source_file_ref"),
            "target_entity_ref": relation.get("target_file_ref"),
            "target_reference": relation.get("target_reference"),
            "resolution_status": relation.get("resolution_status") or "UNRESOLVED",
            "import_kind": relation.get("import_kind"),
            "import_spec": relation.get("target_reference"),
            "line": relation.get("line"),
            "provenance": relation.get("provenance"),
            "evidence_kind": "implementation_import",
            "canonical_dependency_status": "UNRESOLVED",
        })

    retained: list[dict[str, Any]] = []
    for link in model.get("links", []):
        if not isinstance(link, dict):
            continue
        if link.get("link_kind") == "dependency" and link.get("dependency_type") == "import":
            evidence.append({
                "evidence_id": link.get("projection_id"),
                "source_entity_ref": link.get("source_entity_ref"),
                "target_entity_ref": link.get("target_entity_ref"),
                "target_reference": link.get("import_spec"),
                "resolution_status": "RESOLVED" if link.get("target_entity_ref") else "UNRESOLVED",
                "import_kind": link.get("import_kind"),
                "import_spec": link.get("import_spec"),
                "line": link.get("line"),
                "provenance": link.get("provenance"),
                "evidence_kind": "implementation_import",
                "canonical_dependency_status": "UNRESOLVED",
            })
            continue
        retained.append(link)
    model["links"] = retained

    unresolved = model.pop("unresolved_dependencies", [])
    for item in unresolved:
        if not isinstance(item, dict):
            continue
        evidence.append({
            **item,
            "evidence_kind": "implementation_import",
            "canonical_dependency_status": "UNRESOLVED",
        })

    model["implementation_dependency_evidence"] = evidence
    model.setdefault("projection_policy", {}).update({
        "implementation_import_is_not_canonical_dependency": True,
        "implementation_import_may_validate_canonical_dependency": True,
        "missing_canonical_dependency_remains_unresolved": True,
    })


def _normalize_structure_hierarchy(model: dict[str, Any]) -> None:
    hierarchy_id = "repository_structure"
    authority = "highest_structural_truth_within_structure_tree"
    model["active_hierarchy_id"] = hierarchy_id
    model["directory_hierarchy_id"] = hierarchy_id
    model["directory_hierarchy_authority"] = authority
    if model.get("hierarchies"):
        authoritative = model["hierarchies"][0]
        authoritative["hierarchy_id"] = hierarchy_id
        authoritative["label"] = "StructureTree"
        authoritative["default"] = True
        authoritative["authority"] = authority
        for membership in authoritative.get("memberships", []):
            old_id = str(membership.get("membership_id") or "")
            suffix = old_id.split("::", 1)[1] if "::" in old_id else str(membership.get("member_ref") or "")
            membership["membership_id"] = f"{hierarchy_id}::{suffix}"
    for link in model.get("links", []):
        if isinstance(link, dict) and link.get("link_kind") == "hierarchy":
            link["hierarchy_id"] = hierarchy_id
    model["available_hierarchies"] = [
        {
            "hierarchy_id": hierarchy.get("hierarchy_id"),
            "label": hierarchy.get("label") or hierarchy.get("hierarchy_id"),
            "kind": hierarchy.get("kind"),
            "relation_type_ref": hierarchy.get("relation_type_ref"),
            "authority": hierarchy.get("authority"),
            "default": bool(hierarchy.get("default")),
        }
        for hierarchy in model.get("hierarchies", [])
        if isinstance(hierarchy, dict) and hierarchy.get("hierarchy_id")
    ]


def build_repo_structure_tree(files: Any, *, source_id: str) -> dict[str, Any]:
    source_id = _safe_source_id(source_id)
    normalized, skipped = _normalize_files(files)
    code_files = [item for item in normalized if PurePosixPath(item["path"]).suffix.lower() in CODE_SUFFIXES]
    if code_files:
        model = build_codebase_projection(code_files, source_id=source_id)
        model = apply_code_comment_evidence(model, code_files)
        model = apply_codebase_cw_reader_rules(model, code_files)
        model = apply_codebase_semantic_analysis(model, code_files)
        model = apply_codebase_function_projection(model, code_files)
        model = finalize_codebase_event_projection(model)
        model = apply_codebase_marker_bindings(model, code_files)
        _demote_implementation_dependency_evidence(model)
        model["adapter"] = "structure-tree"
    else:
        model = _empty_model(source_id)

    _add_non_code_files(model, normalized)
    model["skipped"] = skipped
    model["structure_tree"] = {
        "kind": "structure_tree",
        "abstraction_kind": "repo",
        "derived": True,
        "rebuildable": True,
        "canonical_semantic_authority": False,
        "source_id": source_id,
        "file_refs": sorted(_file_ref(item["path"]) for item in normalized),
    }
    model["derived_abstractions"] = _derived_abstractions(source_id, normalized)
    spec_projection = _semantic_spec_projection(source_id, normalized)
    model["semantic_projections"] = [spec_projection] if spec_projection else []

    model = apply_directory_hierarchy_authority(model)
    model = apply_codebase_literal_entity_projection(model, code_files)
    model["adapter"] = "structure-tree"
    _normalize_structure_hierarchy(model)
    model.setdefault("projection_policy", {}).update({
        "structure_tree_is_repo_abstraction": True,
        "structure_tree_is_canonical_semantic_authority": False,
        "source_transport_is_not_content_semantics": True,
        "directory_hierarchy_is_structural_authority": True,
        "derived_abstractions_map_to_structure_tree": True,
        "mixed_repo_content_supported": True,
        "semantic_reader_projection_does_not_replace_structure_tree": True,
        "semantic_projection_mapping_requires_explicit_file_evidence": True,
        "content_classification_is_evidence_based": True,
        "wrong_layer_semantic_inference_is_forbidden": True,
        "unresolved_truth_preferred_over_inferred_fiction": True,
        "every_text_file_is_structure_tree_node": True,
        "file_suffix_does_not_control_structure_tree_membership": True,
    })
    summary = model.setdefault("summary", {})
    semantic_count = sum(1 for node in model.get("nodes", []) if isinstance(node, dict) and node.get("semantic_node"))
    summary.update({
        "selected_files": len(files) if isinstance(files, list) else 0,
        "loaded_files": len(normalized),
        "skipped_files": len(skipped),
        "semantic_nodes": semantic_count,
        "semantic_node_count": semantic_count,
        "projected_nodes": len(model.get("nodes", [])),
        "rendered_objects": len(model.get("nodes", [])),
        "derived_abstractions": len(model["derived_abstractions"]),
        "semantic_projections": len(model["semantic_projections"]),
        "hierarchies": len(model.get("hierarchies", [])),
        "implementation_dependency_evidence": len(model.get("implementation_dependency_evidence", [])),
        "implementation_function_call_evidence": len(model.get("implementation_function_call_evidence", [])),
        "content_classification": {
            abstraction["abstraction_kind"]: len(abstraction["member_refs"])
            for abstraction in model["derived_abstractions"]
        },
    })
    return model
