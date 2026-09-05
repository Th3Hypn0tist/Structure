from __future__ import annotations

from collections import Counter
from pathlib import Path
from typing import Any

from CIC.api import DEFAULT_EXCLUDED_DIRS, _normalize_relative, _read_text, _walk_source_files, import_files
from CIC.cw import CWValidationError, validate_cw


def _function_properties(cw: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        prop
        for entity in cw.get("entities", [])
        if isinstance(entity, dict)
        for prop in entity.get("properties", [])
        if isinstance(prop, dict) and prop.get("property_type_ref") == "function"
    ]


def scan_folder(
    code_folder: str | Path,
    *,
    excluded_dirs: frozenset[str] = DEFAULT_EXCLUDED_DIRS,
) -> dict[str, Any]:
    """Scan a real corpus through the same CIC importer without writing artifacts."""
    root = Path(code_folder).expanduser().resolve()
    if not root.is_dir():
        raise ValueError(f"code folder not found: {root}")

    source_paths = _walk_source_files(root, excluded_dirs)
    text_files: list[dict[str, str]] = []
    skipped_binary: list[str] = []
    for source_path in source_paths:
        relative = _normalize_relative(source_path, root)
        source = _read_text(source_path)
        if source is None:
            skipped_binary.append(relative)
            continue
        text_files.append({"path": relative, "content": source})

    bundle = import_files(text_files)
    languages: Counter[str] = Counter()
    parser_status: Counter[str] = Counter()
    diagnostic_codes: Counter[str] = Counter()
    imports = 0

    for file_record in bundle.ir.get("files", []):
        language_ir = file_record.get("language_ir") if isinstance(file_record, dict) else None
        if not isinstance(language_ir, dict):
            continue
        languages[str(language_ir.get("language_id") or "unclassified")] += 1
        parser_status["available" if language_ir.get("parser_available") else "unavailable"] += 1
        imports += len(language_ir.get("imports", [])) if isinstance(language_ir.get("imports"), list) else 0
        for diagnostic in language_ir.get("diagnostics", []):
            if isinstance(diagnostic, dict):
                diagnostic_codes[str(diagnostic.get("code") or "UNKNOWN")] += 1

    functions = _function_properties(bundle.cw)
    nested_functions = 0
    partial_functions = 0
    for prop in functions:
        value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        details = value.get("properties") if isinstance(value.get("properties"), dict) else {}
        owner = details.get("owner")
        if isinstance(owner, str) and "<locals>" in owner:
            nested_functions += 1
        if details.get("decomposition_state") != "full":
            partial_functions += 1

    gate_b_status = "PASS"
    gate_b_error = None
    try:
        validate_cw(bundle.cw)
    except CWValidationError as exc:
        gate_b_status = "FAIL"
        gate_b_error = str(exc)

    return {
        "kind": "cic_corpus_scan",
        "version": "0.1.0",
        "root": str(root),
        "files": {
            "seen": len(source_paths),
            "text_imported": bundle.files_imported,
            "binary_skipped": len(skipped_binary),
            "file_entities": len(bundle.cw.get("entities", [])),
        },
        "languages": dict(sorted(languages.items())),
        "parsers": dict(sorted(parser_status.items())),
        "functions": {
            "properties": len(functions),
            "nested": nested_functions,
            "not_fully_decomposed": partial_functions,
        },
        "imports": imports,
        "diagnostics": {
            "total": bundle.diagnostics,
            "by_code": dict(sorted(diagnostic_codes.items())),
        },
        "cw_gate_b": {
            "status": gate_b_status,
            "error": gate_b_error,
        },
        "skipped_binary": skipped_binary,
        "policy": {
            "same_import_chain_as_import_folder": True,
            "maximum_extraction": True,
            "zero_semantic_guessing": True,
            "scan_is_not_canonical_authority": True,
        },
    }
