from __future__ import annotations

import json
import shutil
from dataclasses import asdict, dataclass
from pathlib import Path, PurePosixPath
from typing import Any, Iterable

from CIC.call_resolution import resolve_function_calls
from CIC.diagnostics import summarize_diagnostics
from CIC.event_canonicalization import apply_canonical_event, approve_canonical_event, propose_canonical_event
from CIC.event_logic import EventTriggerRule, detect_event_candidates
from CIC.event_mapping import propose_event_mapping
from CIC.modules.css import extract_css
from CIC.modules.html import extract_html
from CIC.modules.javascript import extract_javascript
from CIC.modules.python import extract_python
from CIC.modules.registry import extract as extract_language_ir
from CIC.modules.registry import install_builtin_modules
from CIC.reference_resolution import resolve_code_references
from CIC.solver import SolverPolicy, run_solver

SPECIFICATION_REF = "github:Th3Hypn0tist/Structure@c5c6cae8de9f27c04b2ecc1491b73a9c953893f0:spec/canonical/Structure_CW_Specification_Set_v1.2.0.json"

DEFAULT_EXCLUDED_DIRS = frozenset({
    ".git", ".hg", ".svn", "node_modules", "__pycache__", ".pytest_cache", ".mypy_cache",
    ".ruff_cache", ".tox", ".venv", "venv", "dist", "build", "target", "bin", "obj",
})


@dataclass(frozen=True)
class ImportBundle:
    cw: dict[str, Any]
    ir: dict[str, Any]
    files_seen: int
    files_imported: int
    diagnostics: int


@dataclass(frozen=True)
class ImportResult:
    code_folder: Path
    cw_folder: Path
    cw_path: Path
    ir_path: Path
    files_seen: int
    files_imported: int
    diagnostics: int
    diagnostic_summary: dict[str, Any]


def _normalize_source_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("CIC source path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    pure = PurePosixPath(normalized)
    if pure.is_absolute() or any(part in {"", ".", ".."} for part in pure.parts):
        raise ValueError(f"invalid CIC source path: {value!r}")
    return str(pure)


def _normalize_relative(path: Path, root: Path) -> str:
    return _normalize_source_path(path.relative_to(root).as_posix())


def _read_text(path: Path) -> str | None:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        try:
            return path.read_text(encoding="utf-8-sig")
        except UnicodeDecodeError:
            return None


def _walk_source_files(root: Path, excluded_dirs: frozenset[str]) -> list[Path]:
    files: list[Path] = []
    for path in root.rglob("*"):
        relative_parts = path.relative_to(root).parts
        if path.name in excluded_dirs:
            continue
        if any(part in excluded_dirs for part in relative_parts[:-1]):
            continue
        if path.is_file():
            files.append(path)
    return sorted(files, key=lambda item: item.relative_to(root).as_posix().lower())


def _function_properties(file_ref: str, symbols: list[dict[str, Any]]) -> list[dict[str, Any]]:
    properties: list[dict[str, Any]] = []

    def add_function(symbol: dict[str, Any], *, owner: str | None = None) -> None:
        name = symbol.get("name")
        if not isinstance(name, str) or not name:
            return
        qualified_name = symbol.get("qualified_name")
        scoped = qualified_name if isinstance(qualified_name, str) and qualified_name else (f"{owner}.{name}" if owner else name)
        prop_id = f"FUNCTION::{file_ref.removeprefix('FILE::')}::{scoped}"
        properties.append({
            "id": prop_id,
            "property_type_ref": "function",
            "ruleset_ref": "RULESET_FUNCTION",
            "status": "unlocked",
            "value": {
                "function_type_ref": "implementation_function",
                "properties": {
                    "owner_file_ref": file_ref,
                    "name": name,
                    "qualified_name": scoped,
                    "owner": symbol.get("owner", owner),
                    "async": bool(symbol.get("async")),
                    "parameters": symbol.get("parameters", []),
                    "returns_annotation": symbol.get("returns_annotation"),
                    "decorators": symbol.get("decorators", []),
                    "span": symbol.get("span"),
                    "decomposition_state": "none",
                    "logic": {},
                },
            },
        })
        for nested in symbol.get("nested_functions", []):
            if isinstance(nested, dict):
                add_function(nested, owner=scoped)

    for symbol in symbols:
        if not isinstance(symbol, dict):
            continue
        if symbol.get("kind") == "function":
            add_function(symbol)
        elif symbol.get("kind") == "class":
            owner = symbol.get("name") if isinstance(symbol.get("name"), str) else None
            for method in symbol.get("methods", []):
                if isinstance(method, dict):
                    add_function(method, owner=owner)
    return properties


def _file_entity(path: str, language_ir: dict[str, Any]) -> dict[str, Any]:
    file_ref = f"FILE::{path}"
    properties: list[dict[str, Any]] = [
        {
            "id": f"DATA::{path}::PATH",
            "property_type_ref": "data",
            "ruleset_ref": "RULESET_DATA",
            "status": "unlocked",
            "value": {"data_type_ref": "source_path", "value": path, "properties": {}},
        },
        {
            "id": f"DATA::{path}::LANGUAGE",
            "property_type_ref": "data",
            "ruleset_ref": "RULESET_DATA",
            "status": "unlocked",
            "value": {
                "data_type_ref": "language_id",
                "value": language_ir.get("language_id", "unclassified"),
                "properties": {},
            },
        },
    ]
    properties.extend(_function_properties(file_ref, language_ir.get("symbols", [])))
    return {
        "id": file_ref,
        "name": PurePosixPath(path).name,
        "entity_type_ref": "generic",
        "status": "unlocked",
        "properties": properties,
    }


def _cw_document(files: list[dict[str, Any]]) -> dict[str, Any]:
    entities = [_file_entity(item["path"], item["language_ir"]) for item in files]
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {
            "id": "CIC_IMPORTED_CODE_MODEL",
            "name": "CIC Imported Code Model",
            "type": "code_model",
            "version": "0.1.0",
        },
        "specification_ref": SPECIFICATION_REF,
        "status": "unlocked",
        "purpose": "Active CW candidate produced from deterministic source-code import. Rich parser evidence is retained separately in import.ir.json.",
        "scope": {
            "owns": ["active imported code model"],
            "does_not_own": ["parser evidence archive", "Structure runtime state", "renderer state"],
        },
        "entities": entities,
        "constraints": {
            "invariants": [
                {"id": "CIC_ONE_FILE_ONE_ENTITY", "rule": "Every imported source file has exactly one FILE::<normalized relative path> Entity identity."},
                {"id": "CIC_FUNCTION_IS_FILE_PROPERTY", "rule": "Functions and methods remain Properties of their owning FILE Entity and never become Entities."},
                {"id": "CIC_NO_GUESSED_LINKS", "rule": "Implementation import or call evidence does not become canonical Link truth without explicit resolution/authority."},
                {"id": "CIC_STDLIB_CORE", "rule": "CIC core and built-in parser chain are self-contained Python code and require no Node/npm or external parser runtime."},
            ]
        },
        "references": [],
        "gaps": [],
        "prose": {"summary": "CIC code import active model."},
    }


def _materialize_event_candidates(cw: dict[str, Any], candidates: list[dict[str, Any]]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    result = cw
    audit: list[dict[str, Any]] = []
    for candidate in candidates:
        mapping = propose_event_mapping(result, candidate)
        proposal = propose_canonical_event(mapping)
        approved = approve_canonical_event(result, proposal)
        result = apply_canonical_event(result, approved)
        audit.append({
            "candidate_id": candidate.get("candidate_id"),
            "mapping_proposal_id": mapping.proposal_id,
            "event_property_ref": proposal.event_property["id"],
            "event_handler_link_ref": proposal.handler_link_property["id"],
            "target_function_ref": proposal.target_function_ref,
            "status": "MATERIALIZED",
            "canonical_semantic_authority": False,
        })
    return result, audit


def import_files(
    files: Iterable[dict[str, Any]],
    *,
    solver_policy: SolverPolicy | None = None,
    event_rules: Iterable[EventTriggerRule | dict[str, Any]] = (),
    materialize_events: bool = True,
) -> ImportBundle:
    """Run the shared CIC semantic import chain over acquired in-memory text files."""
    install_builtin_modules(
        python_extractor=extract_python,
        javascript_extractor=extract_javascript,
        html_extractor=extract_html,
        css_extractor=extract_css,
    )

    normalized: list[dict[str, str]] = []
    seen: set[str] = set()
    files_seen = 0
    for item in files:
        files_seen += 1
        if not isinstance(item, dict):
            raise ValueError("CIC file entry must be an object")
        path = _normalize_source_path(item.get("path"))
        if path in seen:
            raise ValueError(f"duplicate CIC source path: {path}")
        seen.add(path)
        content = item.get("content")
        if not isinstance(content, str):
            raise ValueError(f"CIC source content must be text: {path}")
        normalized.append({"path": path, "content": content})
    normalized.sort(key=lambda item: item["path"].lower())

    imported: list[dict[str, Any]] = []
    diagnostics = 0
    for item in normalized:
        language_ir = extract_language_ir(item["path"], item["content"])
        diagnostics += len(language_ir.get("diagnostics", []))
        imported.append({
            "path": item["path"],
            "file_ref": f"FILE::{item['path']}",
            "language_ir": language_ir,
        })

    ir_document = {
        "kind": "cic_code_ir",
        "version": "0.1.0",
        "canonical_semantic_authority": False,
        "policy": {
            "maximum_extraction": True,
            "zero_semantic_guessing": True,
            "one_source_file_one_file_identity": True,
            "function_is_file_property": True,
            "call_is_property_evidence": True,
            "event_requires_explicit_trigger_evidence": True,
            "event_materialization_requires_validated_target": True,
            "solver_requires_explicit_opt_in": True,
            "stdlib_core_only": True,
            "external_parser_runtime_required": False,
            "builtin_frontends": ["python", "javascript", "html", "css"],
        },
        "files": imported,
        "skipped_binary": [],
    }

    ir_document["diagnostic_summary"] = summarize_diagnostics(imported)
    ir_document["reference_evidence"] = resolve_code_references(ir_document)
    ir_document["call_evidence"] = resolve_function_calls(ir_document)
    ir_document["event_candidates"] = [asdict(candidate) for candidate in detect_event_candidates(ir_document, event_rules)]

    solver_result = run_solver(ir_document, policy=solver_policy)
    solved_ir = solver_result.ir
    solved_ir["solver"] = solver_result.report()

    cw = _cw_document(solved_ir.get("files", []))
    if materialize_events:
        cw, event_materialization = _materialize_event_candidates(cw, solved_ir.get("event_candidates", []))
    else:
        event_materialization = []
    solved_ir["event_materialization"] = event_materialization

    return ImportBundle(
        cw=cw,
        ir=solved_ir,
        files_seen=files_seen,
        files_imported=len(imported),
        diagnostics=diagnostics,
    )


def _prepare_output_folder(source_root: Path, output_root: Path, *, force: bool) -> None:
    if source_root == output_root:
        raise ValueError("CW output folder must differ from code folder")
    if source_root in output_root.parents:
        # Output inside source is supported. It is removed before acquisition
        # when forced and created only after source acquisition completes.
        pass
    elif output_root in source_root.parents:
        raise ValueError(f"CW output folder cannot contain the code folder: {output_root}")

    if output_root.exists():
        if not output_root.is_dir():
            raise ValueError(f"CW output path exists and is not a directory: {output_root}")
        if not force:
            raise ValueError(f"CW output folder already exists: {output_root}; use --force to replace it")
        shutil.rmtree(output_root)


def import_folder(
    code_folder: str | Path,
    cw_folder: str | Path,
    *,
    excluded_dirs: frozenset[str] = DEFAULT_EXCLUDED_DIRS,
    solver_policy: SolverPolicy | None = None,
    event_rules: Iterable[EventTriggerRule | dict[str, Any]] = (),
    materialize_events: bool = True,
    force: bool = False,
) -> ImportResult:
    source_root = Path(code_folder).expanduser().resolve()
    output_root = Path(cw_folder).expanduser().resolve()
    if not source_root.is_dir():
        raise ValueError(f"code folder not found: {source_root}")
    _prepare_output_folder(source_root, output_root, force=force)

    source_paths = _walk_source_files(source_root, excluded_dirs)
    text_files: list[dict[str, str]] = []
    skipped_binary: list[str] = []
    for source_path in source_paths:
        relative = _normalize_relative(source_path, source_root)
        source = _read_text(source_path)
        if source is None:
            skipped_binary.append(relative)
            continue
        text_files.append({"path": relative, "content": source})

    bundle = import_files(
        text_files,
        solver_policy=solver_policy,
        event_rules=event_rules,
        materialize_events=materialize_events,
    )
    bundle.ir["skipped_binary"] = skipped_binary

    output_root.mkdir(parents=True, exist_ok=False)
    ir_path = output_root / "import.ir.json"
    cw_path = output_root / "model.cw"
    ir_path.write_text(json.dumps(bundle.ir, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    cw_path.write_text(json.dumps(bundle.cw, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return ImportResult(
        code_folder=source_root,
        cw_folder=output_root,
        cw_path=cw_path,
        ir_path=ir_path,
        files_seen=len(source_paths),
        files_imported=bundle.files_imported,
        diagnostics=bundle.diagnostics,
        diagnostic_summary=dict(bundle.ir.get("diagnostic_summary", {})),
    )
