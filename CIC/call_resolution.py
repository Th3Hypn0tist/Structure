from __future__ import annotations

from collections import defaultdict
from typing import Any


class CallResolutionError(ValueError):
    pass


def _function_ref(path: str, qualified_name: str) -> str:
    return f"FUNCTION::{path}::{qualified_name}"


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


def _walk_function(symbol: dict[str, Any], path: str):
    qualified = symbol.get("qualified_name")
    if isinstance(qualified, str) and qualified:
        yield {
            "path": path,
            "name": symbol.get("name"),
            "owner": symbol.get("owner"),
            "qualified_name": qualified,
            "function_ref": _function_ref(path, qualified),
            "logic": symbol.get("logic") if isinstance(symbol.get("logic"), dict) else {},
        }
    for nested in symbol.get("nested_functions", []):
        if isinstance(nested, dict):
            yield from _walk_function(nested, path)


def _function_inventory(ir: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, list[dict[str, Any]]]]:
    functions: list[dict[str, Any]] = []
    by_file: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for file_record in ir.get("files", []):
        if not isinstance(file_record, dict) or not isinstance(file_record.get("path"), str):
            continue
        path = file_record["path"]
        language_ir = file_record.get("language_ir")
        if not isinstance(language_ir, dict):
            continue
        for symbol in language_ir.get("symbols", []):
            if not isinstance(symbol, dict):
                continue
            if symbol.get("kind") == "function":
                for item in _walk_function(symbol, path):
                    functions.append(item)
                    by_file[path].append(item)
            elif symbol.get("kind") == "class":
                for method in symbol.get("methods", []):
                    if not isinstance(method, dict):
                        continue
                    for item in _walk_function(method, path):
                        functions.append(item)
                        by_file[path].append(item)
    return functions, by_file


def _reference_by_source(ir: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for item in ir.get("reference_evidence", []):
        if isinstance(item, dict) and isinstance(item.get("provenance"), str):
            grouped[item["provenance"]].append(item)
    for items in grouped.values():
        items.sort(key=lambda item: str(item.get("evidence_id") or ""))
    return grouped


def _imports_by_path(ir: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    result: dict[str, list[dict[str, Any]]] = {}
    for file_record in ir.get("files", []):
        if not isinstance(file_record, dict) or not isinstance(file_record.get("path"), str):
            continue
        language_ir = file_record.get("language_ir")
        if isinstance(language_ir, dict) and isinstance(language_ir.get("imports"), list):
            result[file_record["path"]] = [item for item in language_ir["imports"] if isinstance(item, dict)]
    return result


def _resolved_import_bindings(
    path: str,
    language_id: str,
    imports: list[dict[str, Any]],
    references: list[dict[str, Any]],
) -> tuple[dict[str, tuple[str, str]], dict[str, str]]:
    """Return local-symbol and namespace bindings proven by resolved imports.

    symbol binding value = (target_file_path, target_function_name)
    namespace binding value = target_file_path
    """
    symbols: dict[str, tuple[str, str]] = {}
    namespaces: dict[str, str] = {}
    ref_by_index = {
        int(str(item.get("evidence_id")).rsplit("::", 1)[1]): item
        for item in references
        if isinstance(item.get("evidence_id"), str)
        and str(item.get("evidence_id")).rsplit("::", 1)[-1].isdigit()
    }

    for index, record in enumerate(imports):
        reference = ref_by_index.get(index)
        if not reference or reference.get("resolution_status") != "RESOLVED":
            continue
        target_file_ref = reference.get("target_entity_ref")
        if not isinstance(target_file_ref, str) or not target_file_ref.startswith("FILE::"):
            continue
        target_path = target_file_ref.removeprefix("FILE::")

        if language_id == "python":
            if record.get("kind") == "import":
                module = record.get("module")
                alias = record.get("alias")
                if isinstance(alias, str) and alias:
                    namespaces[alias] = target_path
                elif isinstance(module, str) and module:
                    namespaces[module] = target_path
            elif record.get("kind") == "from_import":
                for name_record in record.get("names", []):
                    if not isinstance(name_record, dict):
                        continue
                    imported = name_record.get("name")
                    local = name_record.get("alias") or imported
                    if isinstance(imported, str) and imported and isinstance(local, str) and local:
                        symbols[local] = (target_path, imported)

        elif language_id in {"javascript", "typescript"} and record.get("kind") == "import":
            for name_record in record.get("names", []):
                if not isinstance(name_record, dict):
                    continue
                local = name_record.get("local")
                imported = name_record.get("imported")
                kind = name_record.get("kind")
                if not isinstance(local, str) or not local:
                    continue
                if kind == "ImportNamespaceSpecifier":
                    namespaces[local] = target_path
                elif kind == "ImportSpecifier" and isinstance(imported, str) and imported:
                    symbols[local] = (target_path, imported)
                # Default imports are intentionally unresolved until export
                # identity/default-export semantics are modeled explicitly.

    return symbols, namespaces


def _same_file_candidates(source: dict[str, Any], target: str, by_file: dict[str, list[dict[str, Any]]]) -> list[dict[str, Any]]:
    functions = by_file.get(source["path"], [])
    qualified: list[str] = []

    if "." not in target:
        owner = source.get("owner")
        if isinstance(owner, str) and owner:
            qualified.append(f"{owner}.{target}")
        qualified.append(f"{source['qualified_name']}.<locals>.{target}")
        qualified.append(target)
    elif target.startswith("self.") or target.startswith("this."):
        owner = source.get("owner")
        method = target.split(".", 1)[1]
        if isinstance(owner, str) and owner and ".<locals>" not in owner:
            qualified.append(f"{owner}.{method}")

    result: list[dict[str, Any]] = []
    seen: set[str] = set()
    for candidate_name in qualified:
        for function in functions:
            if function["qualified_name"] == candidate_name and function["function_ref"] not in seen:
                result.append(function)
                seen.add(function["function_ref"])
    return result


def _import_candidates(
    target: str,
    symbol_bindings: dict[str, tuple[str, str]],
    namespace_bindings: dict[str, str],
    by_file: dict[str, list[dict[str, Any]]],
) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    seen: set[str] = set()

    direct = symbol_bindings.get(target)
    if direct:
        path, target_name = direct
        for function in by_file.get(path, []):
            if function["qualified_name"] == target_name and function["function_ref"] not in seen:
                result.append(function)
                seen.add(function["function_ref"])

    # Longest namespace first so `pkg.service.run` binds to `pkg.service`
    # rather than a shorter prefix if both happen to exist.
    for namespace in sorted(namespace_bindings, key=len, reverse=True):
        prefix = f"{namespace}."
        if not target.startswith(prefix):
            continue
        target_name = target[len(prefix):]
        path = namespace_bindings[namespace]
        for function in by_file.get(path, []):
            if function["qualified_name"] == target_name and function["function_ref"] not in seen:
                result.append(function)
                seen.add(function["function_ref"])
        if result:
            break
    return result


def resolve_function_calls(ir: dict[str, Any]) -> list[dict[str, Any]]:
    """Resolve provable Function Property call targets from deterministic IR.

    This is implementation evidence only. Functions remain FILE-owned Properties;
    calls do not become Entities or canonical Link Properties. Dynamic dispatch,
    defaults, aliases without exact import evidence, and ambiguous targets remain
    explicit UNRESOLVED evidence.
    """
    if not isinstance(ir, dict) or not isinstance(ir.get("files"), list):
        raise CallResolutionError("CIC Code IR requires files array")

    functions, by_file = _function_inventory(ir)
    references = _reference_by_source(ir)
    imports_by_path = _imports_by_path(ir)
    language_by_path = {
        item["path"]: item.get("language_ir", {}).get("language_id")
        for item in ir["files"]
        if isinstance(item, dict) and isinstance(item.get("path"), str) and isinstance(item.get("language_ir"), dict)
    }

    evidence: list[dict[str, Any]] = []
    for source in functions:
        path = source["path"]
        calls = source.get("logic", {}).get("calls", [])
        if not isinstance(calls, list):
            continue
        symbol_bindings, namespace_bindings = _resolved_import_bindings(
            path,
            str(language_by_path.get(path) or ""),
            imports_by_path.get(path, []),
            references.get(path, []),
        )

        for index, call in enumerate(calls):
            if not isinstance(call, dict):
                continue
            target = call.get("target")
            target_text = target if isinstance(target, str) and target else None
            candidates: list[dict[str, Any]] = []
            if target_text:
                candidates.extend(_same_file_candidates(source, target_text, by_file))
                for candidate in _import_candidates(target_text, symbol_bindings, namespace_bindings, by_file):
                    if all(existing["function_ref"] != candidate["function_ref"] for existing in candidates):
                        candidates.append(candidate)

            if len(candidates) == 1:
                status = "RESOLVED"
                reason = "EXACT_FUNCTION_SURFACE"
                resolved = candidates[0]
            elif len(candidates) > 1:
                status = "UNRESOLVED"
                reason = "AMBIGUOUS_FUNCTION_SURFACE"
                resolved = None
            else:
                status = "UNRESOLVED"
                reason = "NO_PROVEN_FUNCTION_SURFACE"
                resolved = None

            span = call.get("span") if isinstance(call.get("span"), dict) else {}
            evidence.append({
                "call_id": f"CALL::{path}::{source['qualified_name']}::{index}",
                "source_file_ref": _file_ref(path),
                "source_function_ref": source["function_ref"],
                "target_file_ref": _file_ref(resolved["path"]) if resolved else None,
                "target_function_ref": resolved["function_ref"] if resolved else None,
                "target_expression": target_text,
                "resolution_status": status,
                "resolution_reason": reason,
                "candidate_function_refs": [item["function_ref"] for item in candidates],
                "function_property_scope": "FILE",
                "function_refs_are_property_refs": True,
                "canonical_link_status": "UNRESOLVED",
                "canonical_semantic_authority": False,
                "line": span.get("line"),
                "provenance": path,
                "evidence_kind": "implementation_function_call",
                "cic_ir": dict(call),
            })

    return evidence
