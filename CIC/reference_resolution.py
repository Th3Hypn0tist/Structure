from __future__ import annotations

from pathlib import PurePosixPath
from typing import Any


class ReferenceResolutionError(ValueError):
    pass


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


def _module_candidates(base: PurePosixPath) -> tuple[str, str]:
    text = str(base)
    return (f"{text}.py", f"{text}/__init__.py")


def _python_import_base(source_path: str, record: dict[str, Any]) -> PurePosixPath | None:
    kind = record.get("kind")
    if kind == "import":
        module = record.get("module")
        if not isinstance(module, str) or not module:
            return None
        return PurePosixPath(*module.split("."))

    if kind != "from_import":
        return None

    module = record.get("module") or ""
    if not isinstance(module, str):
        return None
    level = record.get("level", 0)
    if not isinstance(level, int) or level < 0:
        return None

    module_parts = [part for part in module.split(".") if part]
    if level == 0:
        if not module_parts:
            return None
        return PurePosixPath(*module_parts)

    base = PurePosixPath(source_path).parent
    for _ in range(level - 1):
        if str(base) in {"", "."}:
            return None
        base = base.parent
    return base.joinpath(*module_parts) if module_parts else base


def resolve_code_references(ir: dict[str, Any]) -> list[dict[str, Any]]:
    """Resolve only exact local implementation references proven by Code IR.

    No missing target is invented. Zero local matches remain UNRESOLVED because
    the static repository alone cannot prove whether a reference is external.
    Multiple local matches remain UNRESOLVED with AMBIGUOUS_LOCAL_TARGET.
    Results are implementation evidence and never canonical CW Link authority.
    """
    if not isinstance(ir, dict) or not isinstance(ir.get("files"), list):
        raise ReferenceResolutionError("CIC Code IR requires files array")

    available: set[str] = set()
    for item in ir["files"]:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str):
            raise ReferenceResolutionError("CIC Code IR file requires path")
        available.add(item["path"])

    evidence: list[dict[str, Any]] = []
    for file_record in ir["files"]:
        source_path = file_record["path"]
        language_ir = file_record.get("language_ir")
        if not isinstance(language_ir, dict):
            continue
        language_id = language_ir.get("language_id")
        imports = language_ir.get("imports", [])
        if not isinstance(imports, list):
            raise ReferenceResolutionError(f"imports must be an array: {source_path}")

        for index, record in enumerate(imports):
            if not isinstance(record, dict):
                raise ReferenceResolutionError(f"import evidence must be an object: {source_path}")
            span = record.get("span") if isinstance(record.get("span"), dict) else {}
            target_reference = record.get("module")
            if not isinstance(target_reference, str) or not target_reference:
                if record.get("kind") == "from_import" and record.get("level"):
                    target_reference = "." * int(record.get("level", 0))
                else:
                    target_reference = repr(record)

            candidates: tuple[str, ...] = ()
            if language_id == "python":
                base = _python_import_base(source_path, record)
                if base is not None and str(base) not in {"", "."}:
                    candidates = _module_candidates(base)

            matches = tuple(candidate for candidate in candidates if candidate in available)
            if len(matches) == 1:
                resolution_status = "RESOLVED"
                resolution_reason = "EXACT_LOCAL_MODULE"
                target_path = matches[0]
            elif len(matches) > 1:
                resolution_status = "UNRESOLVED"
                resolution_reason = "AMBIGUOUS_LOCAL_TARGET"
                target_path = None
            else:
                resolution_status = "UNRESOLVED"
                resolution_reason = "NO_PROVEN_LOCAL_TARGET"
                target_path = None

            evidence.append({
                "evidence_id": f"IMPORT::{source_path}::{index}",
                "source_entity_ref": _file_ref(source_path),
                "target_entity_ref": _file_ref(target_path) if target_path else None,
                "target_reference": target_reference,
                "resolution_status": resolution_status,
                "resolution_reason": resolution_reason,
                "candidate_paths": list(candidates),
                "matched_paths": list(matches),
                "import_kind": record.get("kind"),
                "line": span.get("line"),
                "provenance": source_path,
                "evidence_kind": "implementation_import",
                "canonical_dependency_status": "UNRESOLVED",
                "canonical_semantic_authority": False,
                "cic_ir": dict(record),
            })

    return evidence
