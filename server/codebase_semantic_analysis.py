from __future__ import annotations

import ast
import re
import textwrap
from pathlib import PurePosixPath
from typing import Any

from server.codebase_projection import _resolve_import


# These names are implementation binding evidence only. They may prove that a
# function participates in an Event binding, but they never make function names,
# variables, signatures or imports into canonical CW Properties.
EVENT_REGISTRATION_METHODS = {
    "addEventListener", "add_event_listener", "bind", "connect", "listen", "on",
    "subscribe", "register_handler", "add_handler", "set_handler", "set_callback",
    "register_callback", "hook", "add_hook", "schedule", "add_job", "call_later",
    "call_at", "register_command", "add_command", "command", "route", "add_route",
    "register_route",
}
ROUTE_METHODS = {"get", "post", "put", "patch", "delete"}
HANDLER_KEYWORDS = {
    "handler", "callback", "command", "listener", "on_click", "onclick",
    "on_change", "onchange", "on_submit", "onsubmit", "on_event", "event_handler",
}


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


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


def _function_body_logic(text: str, node: ast.FunctionDef | ast.AsyncFunctionDef) -> str:
    """Return implementation behavior only, without def/decorators/docstring shell."""
    body = list(node.body)
    if body and isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str):
        body = body[1:]
    if not body:
        return ""
    first = body[0]
    last = body[-1]
    start = int(getattr(first, "lineno", node.lineno)) - 1
    end = int(getattr(last, "end_lineno", getattr(last, "lineno", node.lineno)))
    lines = text.splitlines()
    return textwrap.dedent("\n".join(lines[start:end])).strip()


def _parameter_evidence(node: ast.FunctionDef | ast.AsyncFunctionDef) -> list[dict[str, Any]]:
    """Implementation signature evidence; never canonical Node inputs/schema."""
    result: list[dict[str, Any]] = []
    positional = [*node.args.posonlyargs, *node.args.args]
    defaults_start = len(positional) - len(node.args.defaults)
    for index, arg in enumerate(positional):
        result.append({
            "name": arg.arg,
            "kind": "positional",
            "annotation": _safe_unparse(arg.annotation) or "UNRESOLVED",
            "has_default": index >= defaults_start,
        })
    if node.args.vararg:
        result.append({
            "name": node.args.vararg.arg,
            "kind": "vararg",
            "annotation": _safe_unparse(node.args.vararg.annotation) or "UNRESOLVED",
            "has_default": False,
        })
    for index, arg in enumerate(node.args.kwonlyargs):
        result.append({
            "name": arg.arg,
            "kind": "keyword_only",
            "annotation": _safe_unparse(arg.annotation) or "UNRESOLVED",
            "has_default": node.args.kw_defaults[index] is not None,
        })
    if node.args.kwarg:
        result.append({
            "name": node.args.kwarg.arg,
            "kind": "kwarg",
            "annotation": _safe_unparse(node.args.kwarg.annotation) or "UNRESOLVED",
            "has_default": False,
        })
    return result


def _python_function_records(path: str, text: str) -> tuple[list[dict[str, Any]], str | None]:
    try:
        tree = ast.parse(text, filename=path)
    except SyntaxError as exc:
        return [], str(exc)

    records: list[dict[str, Any]] = []

    class Visitor(ast.NodeVisitor):
        def __init__(self) -> None:
            self.classes: list[str] = []

        def visit_ClassDef(self, node: ast.ClassDef) -> None:
            self.classes.append(node.name)
            self.generic_visit(node)
            self.classes.pop()

        def _function(self, node: ast.FunctionDef | ast.AsyncFunctionDef) -> None:
            qualified = ".".join([*self.classes, node.name]) if self.classes else node.name
            records.append({
                "label": f"{qualified}()",
                "qualified_name": qualified,
                "name": node.name,
                "line": node.lineno,
                "end_line": getattr(node, "end_lineno", node.lineno),
                "logic": _function_body_logic(text, node),
                "logic_format": "python",
                "logic_status": "OBSERVED",
                "implementation_signature": {
                    "parameters": _parameter_evidence(node),
                    "return_annotation": _safe_unparse(node.returns) or "UNRESOLVED",
                },
                "evidence_kind": "implementation_function_body",
                "provenance": path,
                "_ast_node": node,
            })
            self.generic_visit(node)

        visit_FunctionDef = _function
        visit_AsyncFunctionDef = _function

    Visitor().visit(tree)
    records.sort(key=lambda item: (item["line"], item["label"]))
    return records, None


def _candidate_descriptions(node: dict[str, Any]) -> dict[tuple[int, str], str]:
    result: dict[tuple[int, str], str] = {}
    for surface in node.get("event_surfaces", []):
        if not isinstance(surface, dict):
            continue
        description = surface.get("description")
        line = surface.get("line")
        label = surface.get("label")
        if isinstance(description, str) and description and isinstance(line, int) and isinstance(label, str):
            result[(line, label)] = description
    return result


def _non_python_function_records(node: dict[str, Any], path: str) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for surface in node.get("event_surfaces", []):
        if not isinstance(surface, dict):
            continue
        record = dict(surface)
        record.update({
            "logic": None,
            "logic_format": "source",
            "logic_status": "UNRESOLVED",
            "evidence_kind": "implementation_function_signature",
            "provenance": path,
        })
        records.append(record)
    return records


def _call_name(node: ast.AST) -> tuple[str | None, str | None]:
    if isinstance(node, ast.Name):
        return node.id, node.id
    if isinstance(node, ast.Attribute):
        root, _ = _call_name(node.value)
        return root, node.attr
    return None, None


def _literal_reference(node: ast.AST | None) -> str | None:
    if node is None:
        return None
    if isinstance(node, ast.Constant) and isinstance(node.value, (str, int, float, bool)):
        return str(node.value)
    return _safe_unparse(node)


def _handler_name(node: ast.AST) -> str | None:
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        return node.attr
    return None


def _registration_descriptor(call: ast.Call) -> dict[str, Any] | None:
    _, method = _call_name(call.func)
    if method not in EVENT_REGISTRATION_METHODS and method not in ROUTE_METHODS:
        return None

    handler_node: ast.AST | None = None
    handler_keyword: str | None = None
    for keyword in call.keywords:
        if keyword.arg and keyword.arg.lower() in HANDLER_KEYWORDS:
            handler_node = keyword.value
            handler_keyword = keyword.arg
            break
    if handler_node is None:
        for candidate in reversed(call.args):
            if _handler_name(candidate):
                handler_node = candidate
                break
    if handler_node is None or not _handler_name(handler_node):
        return None

    registrar_object = _safe_unparse(call.func.value) if isinstance(call.func, ast.Attribute) else None
    target_reference: str | None = None
    if method in {"addEventListener", "add_event_listener", "bind", "connect", "listen", "on", "subscribe"}:
        target_reference = registrar_object
    elif call.args:
        first = call.args[0]
        if first is not handler_node:
            target_reference = _literal_reference(first)
    target_reference = target_reference or registrar_object or handler_keyword or "UNRESOLVED"

    trigger_reference = method
    if call.args and call.args[0] is not handler_node:
        first = _literal_reference(call.args[0])
        if first:
            trigger_reference = f"{method}:{first}"

    return {
        "handler_name": _handler_name(handler_node),
        "handler_node": handler_node,
        "trigger_reference": trigger_reference,
        "target_reference": target_reference,
        "registrar": _safe_unparse(call.func) or method,
    }


def _decorator_descriptor(decorator: ast.AST) -> dict[str, Any] | None:
    call = decorator if isinstance(decorator, ast.Call) else None
    target = call.func if call else decorator
    _, method = _call_name(target)
    if method not in EVENT_REGISTRATION_METHODS and method not in ROUTE_METHODS:
        return None
    target_reference = "UNRESOLVED"
    if call and call.args:
        target_reference = _literal_reference(call.args[0]) or "UNRESOLVED"
    elif isinstance(target, ast.Attribute):
        target_reference = _safe_unparse(target.value) or "UNRESOLVED"
    return {
        "trigger_reference": _safe_unparse(decorator) or method,
        "target_reference": target_reference,
        "registrar": _safe_unparse(target) or method,
    }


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


def _event_target(evidence: dict[str, Any]) -> dict[str, Any]:
    reference = str(evidence.get("target_reference") or "UNRESOLVED")
    return {
        "target_ref": None,
        "target_reference": reference,
        "resolution_status": "UNRESOLVED",
        "evidence": {
            "provenance": evidence.get("provenance"),
            "line": evidence.get("line"),
            "evidence_kind": "implementation_runtime_binding",
        },
    }


def _function_index(records_by_path: dict[str, list[dict[str, Any]]]) -> dict[str, dict[str, list[dict[str, Any]]]]:
    result: dict[str, dict[str, list[dict[str, Any]]]] = {}
    for path, records in records_by_path.items():
        by_name: dict[str, list[dict[str, Any]]] = {}
        for record in records:
            name = str(record.get("name") or str(record.get("label") or "").removesuffix("()").rsplit(".", 1)[-1])
            by_name.setdefault(name, []).append(record)
        result[path] = by_name
    return result


def _resolve_function(index: dict[str, dict[str, list[dict[str, Any]]]], path: str, name: str | None) -> dict[str, Any] | None:
    if not name:
        return None
    matches = index.get(path, {}).get(name, [])
    return matches[0] if len(matches) == 1 else None


def _python_event_evidence(
    path: str,
    text: str,
    available: set[str],
    function_index: dict[str, dict[str, list[dict[str, Any]]]],
) -> list[tuple[str, dict[str, Any], dict[str, Any]]]:
    try:
        tree = ast.parse(text, filename=path)
    except SyntaxError:
        return []
    bindings = _python_import_bindings(path, tree, available)
    evidence: list[tuple[str, dict[str, Any], dict[str, Any]]] = []

    for node in ast.walk(tree):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        for decorator in node.decorator_list:
            descriptor = _decorator_descriptor(decorator)
            if not descriptor:
                continue
            surface = _resolve_function(function_index, path, node.name)
            if surface:
                evidence.append((path, surface, {
                    **descriptor,
                    "kind": "decorator_binding",
                    "provenance": path,
                    "line": node.lineno,
                }))

    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        descriptor = _registration_descriptor(node)
        if not descriptor:
            continue
        handler_name = descriptor["handler_name"]
        target_path = path
        target_surface = None
        handler_node = descriptor["handler_node"]
        if isinstance(handler_node, ast.Name):
            binding = bindings.get(handler_node.id)
            if binding and binding.get("kind") == "from" and binding.get("target_path"):
                target_path = str(binding["target_path"])
                target_surface = _resolve_function(function_index, target_path, str(binding.get("symbol") or ""))
        if target_surface is None:
            target_surface = _resolve_function(function_index, path, handler_name)
        if target_surface:
            evidence.append((target_path, target_surface, {
                "kind": "registration_binding",
                "trigger_reference": descriptor["trigger_reference"],
                "target_reference": descriptor["target_reference"],
                "registrar": descriptor["registrar"],
                "provenance": path,
                "line": node.lineno,
            }))
    return evidence


_JS_REGISTRATION_RE = re.compile(
    r"(?P<target>[A-Za-z_$][\w$.\[\]]*)\s*\.\s*"
    r"(?P<method>addEventListener|on|bind|connect|subscribe|listen|registerCommand|register_command|route|get|post|put|patch|delete)"
    r"\s*\(\s*(?:(?P<quote>['\"])(?P<trigger>.*?)(?P=quote)\s*,\s*)?"
    r"(?P<handler>[A-Za-z_$][\w$]*)",
    re.MULTILINE,
)


def _javascript_event_evidence(
    path: str,
    text: str,
    function_index: dict[str, dict[str, list[dict[str, Any]]]],
) -> list[tuple[str, dict[str, Any], dict[str, Any]]]:
    evidence: list[tuple[str, dict[str, Any], dict[str, Any]]] = []
    for match in _JS_REGISTRATION_RE.finditer(text):
        surface = _resolve_function(function_index, path, match.group("handler"))
        if not surface:
            continue
        method = match.group("method")
        trigger = match.group("trigger")
        target = match.group("target")
        target_reference = target if method in {"addEventListener", "on", "bind", "connect", "subscribe", "listen"} else (trigger or target)
        evidence.append((path, surface, {
            "kind": "registration_binding",
            "trigger_reference": f"{method}:{trigger}" if trigger else method,
            "target_reference": target_reference,
            "registrar": f"{target}.{method}",
            "provenance": path,
            "line": text.count("\n", 0, match.start()) + 1,
        }))
    return evidence


def _copy_public_surface(record: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in record.items() if not key.startswith("_")}


def apply_codebase_semantic_analysis(model: dict[str, Any], files: Any) -> dict[str, Any]:
    """Extract implementation behavior without manufacturing canonical semantics.

    Canonical CW ownership is strict:
    - function syntax/body may describe operational implementation behavior;
    - signatures do not create schema/inputs/outputs;
    - assignments/variable names do not create data-flow Links;
    - imports/calls do not create canonical interface Properties;
    - function names do not create Events;
    - only explicit runtime/registration binding is retained as Event evidence.
    """
    if not isinstance(model, dict) or model.get("adapter") != "pure-codebase":
        return model

    content_by_path = _content_by_path(files)
    nodes_by_path = {
        node["source_path"]: node
        for node in model.get("nodes", [])
        if isinstance(node, dict)
        and node.get("source_kind") == "code_file"
        and isinstance(node.get("source_path"), str)
    }
    available = set(nodes_by_path)
    records_by_path: dict[str, list[dict[str, Any]]] = {}
    syntax_errors = 0

    for path, node in nodes_by_path.items():
        text = content_by_path.get(path, "")
        suffix = PurePosixPath(path).suffix.lower()
        descriptions = _candidate_descriptions(node)
        if suffix == ".py":
            records, syntax_error = _python_function_records(path, text)
            if syntax_error:
                syntax_errors += 1
                node.setdefault("evidence_state", {})["syntax"] = {
                    "status": "UNRESOLVED",
                    "reason": syntax_error,
                }
            for record in records:
                for (line, label), description in descriptions.items():
                    if line == record["line"] and (label == record["label"] or label.endswith(record["label"])):
                        record["description"] = description
                        break
        else:
            records = _non_python_function_records(node, path)
        records_by_path[path] = records

    function_index = _function_index(records_by_path)
    event_evidence: list[tuple[str, dict[str, Any], dict[str, Any]]] = []
    for path, text in content_by_path.items():
        if path not in nodes_by_path:
            continue
        suffix = PurePosixPath(path).suffix.lower()
        if suffix == ".py":
            event_evidence.extend(_python_event_evidence(path, text, available, function_index))
        elif suffix in {".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"}:
            event_evidence.extend(_javascript_event_evidence(path, text, function_index))

    event_by_surface: dict[tuple[str, int, str], list[dict[str, Any]]] = {}
    for path, surface, evidence in event_evidence:
        key = (path, int(surface.get("line") or 0), str(surface.get("label") or ""))
        event_by_surface.setdefault(key, []).append(evidence)

    event_count = 0
    function_count = 0
    for path, node in nodes_by_path.items():
        functions = [_copy_public_surface(record) for record in records_by_path.get(path, [])]
        node["function_surfaces"] = functions
        node["implementation_functions"] = [dict(item) for item in functions]
        node["callable_surfaces"] = []
        node["event_surfaces"] = []
        function_count += len(functions)

        # Remove old cross-layer inference fields. Exact evidence can be retained
        # later under implementation_evidence, never as canonical Property truth.
        for field in (
            "schemas", "interfaces", "interface_requirements", "external_calls",
            "data_flow", "required_links", "references",
        ):
            node.pop(field, None)

        for function in functions:
            key = (path, int(function.get("line") or 0), str(function.get("label") or ""))
            evidences = event_by_surface.get(key, [])
            if not evidences:
                continue
            event = dict(function)
            event["classification"] = "event_evidence"
            event["trigger_evidence"] = [
                {
                    "kind": evidence["kind"],
                    "trigger_reference": evidence["trigger_reference"],
                    "registrar": evidence["registrar"],
                    "provenance": evidence["provenance"],
                    "line": evidence["line"],
                }
                for evidence in evidences
            ]
            event["target"] = _event_target(evidences[0])
            event["owner_entity_ref"] = node.get("canonical_ref") or _file_ref(path)
            node["event_surfaces"].append(event)
            event_count += 1

    # Dependency closure and inferred data flow are deliberately absent. Imports
    # remain implementation evidence and are normalized by the SSOT projection.
    model.pop("dependency_closure", None)
    model["available_hierarchies"] = [
        {
            "hierarchy_id": hierarchy.get("hierarchy_id"),
            "label": hierarchy.get("label") or str(hierarchy.get("hierarchy_id") or ""),
            "kind": hierarchy.get("kind"),
            "default": bool(hierarchy.get("default")),
        }
        for hierarchy in model.get("hierarchies", [])
        if isinstance(hierarchy, dict) and hierarchy.get("hierarchy_id")
    ]

    for record in model.get("files", []):
        if not isinstance(record, dict):
            continue
        node = nodes_by_path.get(record.get("path"))
        if not node:
            continue
        record["detected_functions"] = len(node.get("function_surfaces", []))
        record["event_surfaces"] = len(node.get("event_surfaces", []))
        record["function_events"] = len(node.get("event_surfaces", []))
        record.pop("callable_surfaces", None)
        record.pop("data_flows", None)

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "function_is_event_property": False,
        "functions_are_operational_behavior_evidence": True,
        "function_body_excludes_projection_shell": True,
        "function_signature_does_not_define_schema": True,
        "function_signature_does_not_define_node_inputs": True,
        "function_signature_does_not_define_node_outputs": True,
        "function_variables_do_not_define_data_identity": True,
        "function_assignments_do_not_define_data_flow_links": True,
        "function_names_do_not_define_events": True,
        "event_requires_explicit_binding_evidence": True,
        "event_target_required": True,
        "event_unresolved_target_preserved": True,
        "imports_do_not_define_canonical_dependency_properties": True,
        "unknown_canonical_property_is_unresolved": True,
        "available_hierarchies_are_dynamic": True,
    })

    summary = model.setdefault("summary", {})
    summary["detected_functions"] = function_count
    summary["event_surfaces"] = event_count
    summary["callable_interfaces"] = 0
    summary["data_flows"] = 0
    summary["syntax_unresolved_files"] = syntax_errors
    summary.pop("dependency_closure_sources", None)
    summary.pop("transitive_dependency_pairs", None)
    summary["available_hierarchies"] = len(model["available_hierarchies"])
    return model
