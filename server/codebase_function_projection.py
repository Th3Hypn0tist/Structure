from __future__ import annotations

import ast
import copy
import hashlib
from pathlib import PurePosixPath
from typing import Any

from server.codebase_projection import _resolve_import
from server.structure_tree_identity import file_identity


def _stable_id(source_id: str, kind: str, *parts: str) -> str:
    digest = hashlib.sha256("|".join(parts).encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:{kind}:{digest}"


def _function_ref(path: str, qualified_name: str, line: int) -> str:
    return f"IMPL_FUNCTION::{path}::{qualified_name}@L{line}"


def _content_by_path(files: Any) -> dict[str, str]:
    result: dict[str, str] = {}
    if not isinstance(files, list):
        return result
    for item in files:
        if not isinstance(item, dict):
            continue
        path = item.get("path")
        content = item.get("content")
        if isinstance(path, str) and isinstance(content, str):
            result[path.replace("\\", "/")] = content
    return result


def _safe_unparse(node: ast.AST | None) -> str | None:
    if node is None:
        return None
    try:
        return ast.unparse(node)
    except Exception:
        return None


def _source_segment(text: str, node: ast.AST | None) -> str | None:
    if node is None:
        return None
    try:
        value = ast.get_source_segment(text, node)
    except Exception:
        value = None
    if isinstance(value, str) and value:
        return value
    start = getattr(node, "lineno", None)
    end = getattr(node, "end_lineno", start)
    if not isinstance(start, int) or not isinstance(end, int):
        return None
    lines = text.splitlines()
    if start < 1 or end < start or start > len(lines):
        return None
    return "\n".join(lines[start - 1:min(end, len(lines))])


def _source_evidence(path: str, text: str, node: ast.AST | None, *, context_source: str | None = None) -> dict[str, Any]:
    start_line = getattr(node, "lineno", None) if node is not None else None
    end_line = getattr(node, "end_lineno", start_line) if node is not None else None
    start_column = getattr(node, "col_offset", None) if node is not None else None
    end_column = getattr(node, "end_col_offset", None) if node is not None else None
    result: dict[str, Any] = {
        "path": path,
        "line_start": start_line,
        "line_end": end_line,
        "column_start": start_column,
        "column_end": end_column,
        "source": _source_segment(text, node),
    }
    if isinstance(context_source, str):
        result["context_source"] = context_source
    return result


def _normalize_logic(surface: dict[str, Any]) -> dict[str, str] | None:
    """Retain implementation representation only; this is not canonical Function.logic."""
    value = surface.get("logic")
    if isinstance(value, dict):
        representation_ref = value.get("representation_ref")
        source = value.get("source")
        if isinstance(representation_ref, str) and representation_ref and isinstance(source, str):
            return {"representation_ref": representation_ref, "source": source}
        return None
    if not isinstance(value, str):
        return None
    representation = surface.get("logic_format")
    if not isinstance(representation, str) or not representation:
        representation = "source"
    return {"representation_ref": representation, "source": value}


def _function_records(model: dict[str, Any], content_by_path: dict[str, str]) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    source_id = str(model.get("source_id") or "source")
    records: list[dict[str, Any]] = []
    by_ref: dict[str, dict[str, Any]] = {}
    nodes = model.setdefault("nodes", [])
    max_order = max(
        (
            int(node.get("layout_slot", {}).get("order", 0))
            for node in nodes
            if isinstance(node, dict) and isinstance(node.get("layout_slot"), dict)
        ),
        default=0,
    )

    ast_function_by_line: dict[tuple[str, int], ast.FunctionDef | ast.AsyncFunctionDef] = {}
    for path, text in content_by_path.items():
        if PurePosixPath(path).suffix.lower() != ".py":
            continue
        try:
            tree = ast.parse(text, filename=path)
        except SyntaxError:
            continue
        for item in ast.walk(tree):
            if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                ast_function_by_line[(path, item.lineno)] = item

    for file_node in list(nodes):
        if not isinstance(file_node, dict) or file_node.get("source_kind") != "code_file":
            continue
        path = file_node.get("source_path")
        if not isinstance(path, str):
            continue
        text = content_by_path.get(path, "")
        file_ref = file_identity(path)
        functions = file_node.get("function_surfaces")
        if not isinstance(functions, list):
            continue
        for surface in functions:
            if not isinstance(surface, dict):
                continue
            qualified = surface.get("qualified_name")
            name = surface.get("name")
            line = surface.get("line")
            if not isinstance(qualified, str) or not qualified or not isinstance(name, str) or not name or not isinstance(line, int):
                continue
            ref = _function_ref(path, qualified, line)
            logic = _normalize_logic(surface)
            if logic is not None:
                surface["logic"] = logic
            surface.pop("logic_format", None)
            surface.pop("logic_status", None)
            surface["implementation_function_ref"] = ref
            surface["source_file_ref"] = file_ref
            surface["canonical_function_status"] = "UNRESOLVED"
            surface["canonical_function_reason"] = "no_explicit_canonical_function_correspondence"
            ast_node = ast_function_by_line.get((path, line))
            surface["source_evidence"] = _source_evidence(
                path,
                text,
                ast_node,
                context_source=logic.get("source") if isinstance(logic, dict) else None,
            )

            record = {
                "implementation_function_ref": ref,
                "path": path,
                "file_ref": file_ref,
                "qualified_name": qualified,
                "name": name,
                "line": line,
                "surface": surface,
            }
            records.append(record)
            by_ref[ref] = record

            max_order += 1
            nodes.append({
                "projection_id": _stable_id(source_id, "implementation-function", ref),
                "source_id": source_id,
                "source_path": path,
                "source_kind": "implementation_function",
                "canonical_ref": None,
                "identity_ref": ref,
                "implementation_function_ref": ref,
                "source_file_ref": file_ref,
                "label": surface.get("label") or f"{qualified}()",
                "structural_kind": "function",
                "semantic_status": "implementation_evidence",
                "semantic_node": False,
                "evidence_kind": "implementation_function",
                "function_logic": copy.deepcopy(logic),
                "canonical_function_status": "UNRESOLVED",
                "canonical_function_reason": "no_explicit_canonical_function_correspondence",
                "source_evidence": copy.deepcopy(surface["source_evidence"]),
                "layout_slot": {
                    "group": int(file_node.get("layout_slot", {}).get("group", 0)),
                    "depth": int(file_node.get("layout_slot", {}).get("depth", 0)) + 1,
                    "order": max_order,
                },
            })
        file_node["implementation_functions"] = [
            copy.deepcopy(surface) for surface in functions if isinstance(surface, dict)
        ]
    return records, by_ref


def _python_import_bindings(path: str, tree: ast.AST, available: set[str]) -> dict[str, dict[str, Any]]:
    bindings: dict[str, dict[str, Any]] = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            spec = "." * node.level + (node.module or "")
            target = _resolve_import(path, spec, available)
            for alias in node.names:
                if alias.name == "*":
                    continue
                bindings[alias.asname or alias.name] = {
                    "kind": "from",
                    "symbol": alias.name,
                    "target_path": target,
                }
        elif isinstance(node, ast.Import):
            for alias in node.names:
                target = _resolve_import(path, alias.name, available)
                bindings[alias.asname or alias.name.split(".", 1)[0]] = {
                    "kind": "module",
                    "symbol": None,
                    "target_path": target,
                }
    return bindings


def _record_indexes(records: list[dict[str, Any]]) -> tuple[
    dict[tuple[str, int], dict[str, Any]],
    dict[tuple[str, str], list[dict[str, Any]]],
    dict[tuple[str, str], list[dict[str, Any]]],
]:
    by_line: dict[tuple[str, int], dict[str, Any]] = {}
    by_name: dict[tuple[str, str], list[dict[str, Any]]] = {}
    by_qualified: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for record in records:
        by_line[(record["path"], record["line"])] = record
        by_name.setdefault((record["path"], record["name"]), []).append(record)
        by_qualified.setdefault((record["path"], record["qualified_name"]), []).append(record)
    return by_line, by_name, by_qualified


def _unique(index: dict[tuple[str, str], list[dict[str, Any]]], path: str, name: str) -> dict[str, Any] | None:
    matches = index.get((path, name), [])
    return matches[0] if len(matches) == 1 else None


def _call_target(
    call: ast.Call,
    *,
    path: str,
    caller: dict[str, Any],
    bindings: dict[str, dict[str, Any]],
    by_name: dict[tuple[str, str], list[dict[str, Any]]],
    by_qualified: dict[tuple[str, str], list[dict[str, Any]]],
) -> tuple[dict[str, Any] | None, str, str | None]:
    expression = _safe_unparse(call.func) or "UNRESOLVED"
    if isinstance(call.func, ast.Name):
        binding = bindings.get(call.func.id)
        if binding and binding.get("kind") == "from" and isinstance(binding.get("target_path"), str):
            target = _unique(by_name, binding["target_path"], str(binding.get("symbol") or ""))
            return target, expression, None if target else "imported_function_target_not_uniquely_resolved"
        target = _unique(by_name, path, call.func.id)
        return target, expression, None if target else "local_function_target_not_uniquely_resolved"

    if isinstance(call.func, ast.Attribute) and isinstance(call.func.value, ast.Name):
        root = call.func.value.id
        binding = bindings.get(root)
        if binding and binding.get("kind") == "module" and isinstance(binding.get("target_path"), str):
            target = _unique(by_name, binding["target_path"], call.func.attr)
            return target, expression, None if target else "module_function_target_not_uniquely_resolved"

        qualified_caller = str(caller.get("qualified_name") or "")
        class_name = qualified_caller.rsplit(".", 1)[0] if "." in qualified_caller else None
        if root in {"self", "cls"} and class_name:
            target = _unique(by_qualified, path, f"{class_name}.{call.func.attr}")
            return target, expression, None if target else "method_target_not_uniquely_resolved"
        target = _unique(by_qualified, path, f"{root}.{call.func.attr}") if root else None
        if target:
            return target, expression, None
        return None, expression, "attribute_call_target_not_exactly_resolved"
    return None, expression, "dynamic_call_target_not_exactly_resolved"


def _output_evidence(call: ast.Call, parent: ast.AST | None) -> list[str]:
    if isinstance(parent, ast.Assign) and parent.value is call:
        return [value for target in parent.targets if (value := _safe_unparse(target))]
    if isinstance(parent, ast.AnnAssign) and parent.value is call:
        value = _safe_unparse(parent.target)
        return [value] if value else []
    if isinstance(parent, ast.Return) and parent.value is call:
        return ["return"]
    return []


def _python_call_evidence(
    *,
    source_id: str,
    path: str,
    text: str,
    available: set[str],
    by_line: dict[tuple[str, int], dict[str, Any]],
    by_name: dict[tuple[str, str], list[dict[str, Any]]],
    by_qualified: dict[tuple[str, str], list[dict[str, Any]]],
) -> list[dict[str, Any]]:
    try:
        tree = ast.parse(text, filename=path)
    except SyntaxError:
        return []
    bindings = _python_import_bindings(path, tree, available)
    parent: dict[int, ast.AST] = {}
    for node in ast.walk(tree):
        for child in ast.iter_child_nodes(node):
            parent[id(child)] = node

    result: list[dict[str, Any]] = []

    class Visitor(ast.NodeVisitor):
        def __init__(self) -> None:
            self.function_stack: list[dict[str, Any]] = []

        def _visit_function(self, node: ast.FunctionDef | ast.AsyncFunctionDef) -> None:
            caller = by_line.get((path, node.lineno))
            if caller is None:
                return
            self.function_stack.append(caller)
            for statement in node.body:
                self.visit(statement)
            self.function_stack.pop()

        visit_FunctionDef = _visit_function
        visit_AsyncFunctionDef = _visit_function

        def visit_Lambda(self, node: ast.Lambda) -> None:
            return

        def visit_Call(self, node: ast.Call) -> None:
            if not self.function_stack:
                self.generic_visit(node)
                return
            caller = self.function_stack[-1]
            target, target_reference, unresolved_reason = _call_target(
                node,
                path=path,
                caller=caller,
                bindings=bindings,
                by_name=by_name,
                by_qualified=by_qualified,
            )
            line = int(getattr(node, "lineno", 0))
            column = int(getattr(node, "col_offset", 0))
            evidence_id = _stable_id(
                source_id,
                "implementation-function-call",
                path,
                caller["implementation_function_ref"],
                str(line),
                str(column),
                target_reference,
            )
            statement = parent.get(id(node))
            while statement is not None and not isinstance(statement, ast.stmt):
                statement = parent.get(id(statement))
            call_source_evidence = _source_evidence(
                path,
                text,
                node,
                context_source=_source_segment(text, statement),
            )
            result.append({
                "evidence_id": evidence_id,
                "source_function_ref": caller["implementation_function_ref"],
                "target_function_ref": target["implementation_function_ref"] if target else None,
                "target_reference": target_reference,
                "resolution_status": "RESOLVED" if target else "UNRESOLVED",
                "unresolved_reason": unresolved_reason,
                "line": line,
                "column": column,
                "input_refs": [],
                "output_refs": [],
                "argument_evidence": [
                    value for argument in node.args if (value := _safe_unparse(argument))
                ] + [
                    f"{keyword.arg}={value}" if keyword.arg else f"**{value}"
                    for keyword in node.keywords
                    if (value := _safe_unparse(keyword.value))
                ],
                "output_evidence": _output_evidence(node, parent.get(id(node))),
                "source_evidence": call_source_evidence,
                "enclosing_function_source_evidence": copy.deepcopy(caller["surface"].get("source_evidence")),
                "evidence_kind": "implementation_function_call",
                "canonical_function_call_status": "UNRESOLVED",
                "canonical_function_call_reason": "no_explicit_canonical_function_call_correspondence",
                "provenance": path,
            })
            self.generic_visit(node)

    Visitor().visit(tree)
    return result


def _function_call_hierarchy(model: dict[str, Any], evidence: list[dict[str, Any]]) -> dict[str, Any] | None:
    edges = []
    for order, item in enumerate(evidence):
        if item.get("resolution_status") != "RESOLVED":
            continue
        source_ref = item.get("source_function_ref")
        target_ref = item.get("target_function_ref")
        if not isinstance(source_ref, str) or not isinstance(target_ref, str):
            continue
        edges.append({
            "edge_id": item["evidence_id"],
            "source_ref": source_ref,
            "target_ref": target_ref,
            "order": order,
            "relation_type_ref": "function_call",
            "evidence_kind": "implementation_function_call",
            "authority": "implementation_evidence",
            "canonical_status": "UNRESOLVED",
            "source_evidence": copy.deepcopy(item.get("source_evidence")),
        })
    if not edges:
        return None
    return {
        "hierarchy_id": "implementation_function_calls",
        "label": "Implementation Function Calls",
        "kind": "relation_graph",
        "relation_type_ref": "function_call",
        "default": False,
        "derived": True,
        "maps_to_structure_tree": True,
        "authority": "implementation_evidence",
        "directed": True,
        "multi_parent": True,
        "edges": edges,
    }


def apply_codebase_function_projection(model: dict[str, Any], files: Any) -> dict[str, Any]:
    if not isinstance(model, dict) or model.get("kind") != "repository_projection_model":
        return model

    source_id = str(model.get("source_id") or "source")
    content = _content_by_path(files)
    records, _ = _function_records(model, content)
    by_line, by_name, by_qualified = _record_indexes(records)
    available = set(content)
    evidence: list[dict[str, Any]] = []
    for path, text in content.items():
        if PurePosixPath(path).suffix.lower() != ".py":
            continue
        evidence.extend(_python_call_evidence(
            source_id=source_id,
            path=path,
            text=text,
            available=available,
            by_line=by_line,
            by_name=by_name,
            by_qualified=by_qualified,
        ))

    model["implementation_function_call_evidence"] = evidence
    hierarchy = _function_call_hierarchy(model, evidence)
    if hierarchy:
        previous = [
            item for item in model.get("hierarchies", [])
            if isinstance(item, dict) and item.get("hierarchy_id") != hierarchy["hierarchy_id"]
        ]
        model["hierarchies"] = [*previous, hierarchy]

    model.setdefault("projection_policy", {}).update({
        "function_logic_is_implementation_representation_not_canonical_logic": True,
        "function_logic_does_not_define_missing_canonical_io": True,
        "implementation_call_site_is_evidence_not_canonical_link": True,
        "implementation_call_target_requires_exact_source_resolution": True,
        "function_call_input_output_refs_are_not_inferred": True,
        "implementation_function_calls_are_separate_hierarchy": True,
        "unresolved_implementation_semantics_preserve_source_evidence": True,
        "unresolved_implementation_semantics_are_not_invalid": True,
    })
    summary = model.setdefault("summary", {})
    summary["implementation_functions"] = len(records)
    summary["implementation_function_calls"] = len(evidence)
    summary["resolved_implementation_function_calls"] = sum(
        1 for item in evidence if item.get("resolution_status") == "RESOLVED"
    )
    summary["unresolved_implementation_function_calls"] = sum(
        1 for item in evidence if item.get("resolution_status") != "RESOLVED"
    )
    summary["implementation_function_calls_with_source_evidence"] = sum(
        1 for item in evidence if isinstance(item.get("source_evidence"), dict) and item["source_evidence"].get("source")
    )
    return model
