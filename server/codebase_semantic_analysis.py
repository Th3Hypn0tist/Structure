from __future__ import annotations

import ast
import hashlib
import re
from pathlib import PurePosixPath
from typing import Any

from server.codebase_projection import _resolve_import

EVENT_REGISTRATION_METHODS = {
    "addEventListener", "add_event_listener", "bind", "connect", "listen", "on",
    "subscribe", "register_handler", "add_handler", "set_handler", "set_callback",
    "register_callback", "hook", "add_hook", "schedule", "add_job", "call_later",
    "call_at", "register_command", "add_command", "command", "route", "add_route",
    "register_route",
}
ROUTE_METHODS = {"get", "post", "put", "patch", "delete"}
SEMANTIC_REGISTRAR_TOKENS = (
    "event", "command", "handler", "callback", "route", "router", "dispatch",
    "signal", "hook", "schedule", "job", "layout", "gui", "ui", "message",
    "protocol", "server", "api", "http",
)
HANDLER_KEYWORDS = {
    "handler", "callback", "command", "listener", "on_click", "onclick",
    "on_change", "onchange", "on_submit", "onsubmit", "on_event", "event_handler",
}


def _file_ref(path: str) -> str:
    return f"FILE::{path}"


def _stable_id(prefix: str, *parts: str) -> str:
    digest = hashlib.sha256("|".join(parts).encode("utf-8")).hexdigest()[:20]
    return f"{prefix}::{digest}"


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


def _qualified_function_records(tree: ast.AST) -> list[dict[str, Any]]:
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
            params: list[dict[str, Any]] = []
            args = [*node.args.posonlyargs, *node.args.args]
            defaults_start = len(args) - len(node.args.defaults)
            for index, arg in enumerate(args):
                params.append({
                    "name": arg.arg,
                    "kind": "positional",
                    "annotation": _safe_unparse(arg.annotation) or "UNRESOLVED",
                    "has_default": index >= defaults_start,
                })
            if node.args.vararg:
                params.append({
                    "name": node.args.vararg.arg,
                    "kind": "vararg",
                    "annotation": _safe_unparse(node.args.vararg.annotation) or "UNRESOLVED",
                    "has_default": False,
                })
            for index, arg in enumerate(node.args.kwonlyargs):
                params.append({
                    "name": arg.arg,
                    "kind": "keyword_only",
                    "annotation": _safe_unparse(arg.annotation) or "UNRESOLVED",
                    "has_default": node.args.kw_defaults[index] is not None,
                })
            if node.args.kwarg:
                params.append({
                    "name": node.args.kwarg.arg,
                    "kind": "kwarg",
                    "annotation": _safe_unparse(node.args.kwarg.annotation) or "UNRESOLVED",
                    "has_default": False,
                })
            records.append({
                "name": node.name,
                "qualified_name": qualified,
                "line": node.lineno,
                "parameters": params,
                "return_annotation": _safe_unparse(node.returns) or "UNRESOLVED",
                "decorators": list(node.decorator_list),
                "node": node,
            })
            self.generic_visit(node)

        visit_FunctionDef = _function
        visit_AsyncFunctionDef = _function

    Visitor().visit(tree)
    return records


def _parse_python_sources(content_by_path: dict[str, str]) -> dict[str, dict[str, Any]]:
    parsed: dict[str, dict[str, Any]] = {}
    for path, text in content_by_path.items():
        if PurePosixPath(path).suffix.lower() != ".py":
            continue
        try:
            tree = ast.parse(text, filename=path)
        except SyntaxError as exc:
            parsed[path] = {"tree": None, "syntax_error": str(exc), "functions": []}
            continue
        parsed[path] = {"tree": tree, "syntax_error": None, "functions": _qualified_function_records(tree)}
    return parsed


def _surface_name(surface: dict[str, Any]) -> str:
    label = str(surface.get("label") or "").removesuffix("()")
    return label.rsplit(".", 1)[-1]


def _surface_index(node: dict[str, Any]) -> tuple[dict[str, list[dict[str, Any]]], dict[int, dict[str, Any]]]:
    by_name: dict[str, list[dict[str, Any]]] = {}
    by_line: dict[int, dict[str, Any]] = {}
    for surface in node.get("event_surfaces", []):
        if not isinstance(surface, dict):
            continue
        by_name.setdefault(_surface_name(surface), []).append(surface)
        line = surface.get("line")
        if isinstance(line, int):
            by_line[line] = surface
    return by_name, by_line


def _resolve_surface(
    by_name: dict[str, list[dict[str, Any]]],
    *,
    name: str | None = None,
    line: int | None = None,
    by_line: dict[int, dict[str, Any]] | None = None,
) -> dict[str, Any] | None:
    if line is not None and by_line and line in by_line:
        return by_line[line]
    if not name:
        return None
    matches = by_name.get(name, [])
    return matches[0] if len(matches) == 1 else None


def _python_import_bindings(
    path: str,
    tree: ast.AST,
    available: set[str],
) -> dict[str, dict[str, Any]]:
    bindings: dict[str, dict[str, Any]] = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            spec = "." * node.level + (node.module or "")
            target = _resolve_import(path, spec, available)
            for alias in node.names:
                if alias.name == "*":
                    continue
                local = alias.asname or alias.name
                bindings[local] = {
                    "kind": "from",
                    "local_name": local,
                    "symbol": alias.name,
                    "import_spec": spec,
                    "target_path": target,
                    "target_entity_ref": _file_ref(target) if target else None,
                    "line": node.lineno,
                }
        elif isinstance(node, ast.Import):
            for alias in node.names:
                target = _resolve_import(path, alias.name, available)
                local = alias.asname or alias.name.split(".", 1)[0]
                bindings[local] = {
                    "kind": "module",
                    "local_name": local,
                    "symbol": None,
                    "import_spec": alias.name,
                    "target_path": target,
                    "target_entity_ref": _file_ref(target) if target else None,
                    "line": node.lineno,
                }
    return bindings


def _call_name(node: ast.AST) -> tuple[str | None, str | None]:
    if isinstance(node, ast.Name):
        return node.id, node.id
    if isinstance(node, ast.Attribute):
        root, _ = _call_name(node.value)
        return root, node.attr
    return None, None


def _resolve_external_call(
    call: ast.Call,
    bindings: dict[str, dict[str, Any]],
) -> dict[str, Any] | None:
    if isinstance(call.func, ast.Name):
        binding = bindings.get(call.func.id)
        if binding and binding.get("kind") == "from" and binding.get("target_path"):
            return {
                "target_path": binding["target_path"],
                "target_entity_ref": binding["target_entity_ref"],
                "interface": binding["symbol"],
                "import_spec": binding["import_spec"],
            }
        return None
    if isinstance(call.func, ast.Attribute):
        root, attr = _call_name(call.func)
        binding = bindings.get(root or "")
        if binding and binding.get("target_path"):
            return {
                "target_path": binding["target_path"],
                "target_entity_ref": binding["target_entity_ref"],
                "interface": attr,
                "import_spec": binding["import_spec"],
            }
    return None


def _signature_index(parsed: dict[str, dict[str, Any]]) -> dict[tuple[str, str], dict[str, Any]]:
    result: dict[tuple[str, str], dict[str, Any]] = {}
    ambiguous: set[tuple[str, str]] = set()
    for path, info in parsed.items():
        for record in info.get("functions", []):
            key = (path, record["name"])
            if key in result:
                ambiguous.add(key)
            else:
                result[key] = record
    for key in ambiguous:
        result.pop(key, None)
    return result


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
    if not method:
        return None
    registrar_object = _safe_unparse(call.func.value) if isinstance(call.func, ast.Attribute) else None
    registrar_lower = (registrar_object or "").lower()
    route_context = method in ROUTE_METHODS and any(token in registrar_lower for token in ("route", "router", "app", "server", "api", "http"))
    method_is_registration = method in EVENT_REGISTRATION_METHODS or route_context
    handler_node: ast.AST | None = None
    handler_keyword: str | None = None

    for keyword in call.keywords:
        if keyword.arg and keyword.arg.lower() in HANDLER_KEYWORDS:
            handler_node = keyword.value
            handler_keyword = keyword.arg
            break

    if handler_node is None and method_is_registration:
        for candidate in reversed(call.args):
            if _handler_name(candidate):
                handler_node = candidate
                break

    if handler_node is None:
        return None
    if not method_is_registration and handler_keyword is None:
        return None

    target_reference: str | None = None
    if method in {"addEventListener", "add_event_listener", "bind", "connect", "listen", "on", "subscribe"}:
        target_reference = registrar_object
    elif call.args:
        first = call.args[0]
        if first is not handler_node:
            target_reference = _literal_reference(first)
    if not target_reference:
        target_reference = registrar_object or _safe_unparse(call.func) or handler_keyword or "UNRESOLVED"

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
    if not method:
        return None
    lower = method.lower()
    is_event = (
        method in EVENT_REGISTRATION_METHODS
        or method in ROUTE_METHODS
        or any(token in lower for token in ("event", "command", "handler", "callback", "route"))
    )
    if not is_event:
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


def _python_event_evidence(
    path: str,
    tree: ast.AST,
    bindings: dict[str, dict[str, Any]],
    surface_indices: dict[str, tuple[dict[str, list[dict[str, Any]]], dict[int, dict[str, Any]]]],
) -> list[tuple[str, dict[str, Any], dict[str, Any]]]:
    evidence: list[tuple[str, dict[str, Any], dict[str, Any]]] = []
    local_by_name, local_by_line = surface_indices[path]

    for node in ast.walk(tree):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        for decorator in node.decorator_list:
            descriptor = _decorator_descriptor(decorator)
            if not descriptor:
                continue
            surface = _resolve_surface(local_by_name, name=node.name, line=node.lineno, by_line=local_by_line)
            if surface:
                evidence.append((path, surface, {
                    **descriptor,
                    "kind": "decorator",
                    "provenance": path,
                    "line": node.lineno,
                }))

    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        descriptor = _registration_descriptor(node)
        if not descriptor or not descriptor.get("handler_name"):
            continue
        handler_name = descriptor["handler_name"]
        target_path = path
        target_surface: dict[str, Any] | None = None
        handler_node = descriptor["handler_node"]

        if isinstance(handler_node, ast.Name):
            binding = bindings.get(handler_node.id)
            if binding and binding.get("target_path"):
                target_path = binding["target_path"]
                target_indices = surface_indices.get(target_path)
                if target_indices:
                    target_surface = _resolve_surface(target_indices[0], name=binding.get("symbol"))
        if target_surface is None:
            target_surface = _resolve_surface(local_by_name, name=handler_name)
        if target_surface:
            evidence.append((target_path, target_surface, {
                "kind": "registration",
                "trigger_reference": descriptor["trigger_reference"],
                "target_reference": descriptor["target_reference"],
                "registrar": descriptor["registrar"],
                "provenance": path,
                "line": node.lineno,
            }))

    for node in ast.walk(tree):
        if not isinstance(node, (ast.Assign, ast.AnnAssign)):
            continue
        value = node.value
        if not isinstance(value, ast.Dict):
            continue
        target_names: list[str] = []
        if isinstance(node, ast.Assign):
            target_names = [target.id for target in node.targets if isinstance(target, ast.Name)]
        elif isinstance(node.target, ast.Name):
            target_names = [node.target.id]
        registry_name = next(
            (
                name for name in target_names
                if any(token in name.lower() for token in SEMANTIC_REGISTRAR_TOKENS)
            ),
            None,
        )
        if not registry_name:
            continue
        for key, handler in zip(value.keys, value.values):
            if key is None:
                continue
            name = _handler_name(handler)
            if not name:
                continue
            surface = _resolve_surface(local_by_name, name=name)
            if not surface:
                continue
            target_reference = _literal_reference(key) or "UNRESOLVED"
            evidence.append((path, surface, {
                "kind": "dispatch_map",
                "trigger_reference": registry_name,
                "target_reference": target_reference,
                "registrar": registry_name,
                "provenance": path,
                "line": getattr(handler, "lineno", getattr(node, "lineno", 0)),
            }))
    return evidence


_JS_REGISTRATION_RE = re.compile(
    r"(?P<target>[A-Za-z_$][\w$.\[\]]*)\s*\.\s*"
    r"(?P<method>addEventListener|on|bind|connect|subscribe|listen|register|registerCommand|register_command|route|get|post|put|patch|delete)"
    r"\s*\(\s*(?:(?P<quote>['\"])(?P<trigger>.*?)(?P=quote)\s*,\s*)?"
    r"(?P<handler>[A-Za-z_$][\w$]*)",
    re.MULTILINE,
)


def _javascript_event_evidence(
    path: str,
    text: str,
    surface_indices: dict[str, tuple[dict[str, list[dict[str, Any]]], dict[int, dict[str, Any]]]],
) -> list[tuple[str, dict[str, Any], dict[str, Any]]]:
    evidence: list[tuple[str, dict[str, Any], dict[str, Any]]] = []
    by_name, _ = surface_indices[path]
    for match in _JS_REGISTRATION_RE.finditer(text):
        surface = _resolve_surface(by_name, name=match.group("handler"))
        if not surface:
            continue
        method = match.group("method")
        trigger = match.group("trigger")
        target = match.group("target")
        target_reference = target if method in {"addEventListener", "on", "bind", "connect", "subscribe", "listen"} else (trigger or target)
        evidence.append((path, surface, {
            "kind": "registration",
            "trigger_reference": f"{method}:{trigger}" if trigger else method,
            "target_reference": target_reference,
            "registrar": f"{target}.{method}",
            "provenance": path,
            "line": text.count("\n", 0, match.start()) + 1,
        }))
    return evidence


def _event_target(evidence: dict[str, Any]) -> dict[str, Any]:
    reference = str(evidence.get("target_reference") or "UNRESOLVED")
    return {
        "target_ref": None,
        "target_reference": reference,
        "resolution_status": "UNRESOLVED",
        "evidence": {
            "provenance": evidence.get("provenance"),
            "line": evidence.get("line"),
        },
    }


def _build_dependency_closure(model: dict[str, Any]) -> list[dict[str, Any]]:
    adjacency: dict[str, set[str]] = {}
    entities: set[str] = set()
    for node in model.get("nodes", []):
        if isinstance(node, dict) and node.get("semantic_node") and isinstance(node.get("canonical_ref"), str):
            entities.add(node["canonical_ref"])
    for link in model.get("links", []):
        if not isinstance(link, dict) or link.get("link_kind") != "dependency":
            continue
        source = link.get("source_entity_ref")
        target = link.get("target_entity_ref")
        if isinstance(source, str) and isinstance(target, str):
            adjacency.setdefault(source, set()).add(target)

    closure: list[dict[str, Any]] = []
    for source in sorted(entities):
        seen: set[str] = set()
        stack = list(adjacency.get(source, ()))
        while stack:
            target = stack.pop()
            if target == source or target in seen:
                continue
            seen.add(target)
            stack.extend(adjacency.get(target, ()))
        closure.append({
            "source_entity_ref": source,
            "reachable_entity_refs": sorted(seen),
            "transitive_count": len(seen),
        })
    return closure


def _python_semantics(
    content_by_path: dict[str, str],
    parsed: dict[str, dict[str, Any]],
    nodes_by_path: dict[str, dict[str, Any]],
    surface_indices: dict[str, tuple[dict[str, list[dict[str, Any]]], dict[int, dict[str, Any]]]],
) -> tuple[list[tuple[str, dict[str, Any], dict[str, Any]]], int]:
    available = set(nodes_by_path)
    signatures = _signature_index(parsed)
    event_evidence: list[tuple[str, dict[str, Any], dict[str, Any]]] = []
    flow_count = 0
    imported_by_target: dict[tuple[str, str], set[str]] = {}

    for path, info in parsed.items():
        tree = info.get("tree")
        node = nodes_by_path[path]
        node.setdefault("interfaces", [])
        node.setdefault("interface_requirements", [])
        node.setdefault("external_calls", [])
        node.setdefault("data_flow", [])
        node.setdefault("schemas", [])
        node.setdefault("effects", [])
        node.setdefault("constraints", [])
        node.setdefault("required_links", [])
        node.setdefault("references", [])
        if tree is None:
            node.setdefault("evidence_state", {})["syntax"] = {
                "status": "UNRESOLVED",
                "reason": info.get("syntax_error"),
            }
            continue

        bindings = _python_import_bindings(path, tree, available)
        for binding in bindings.values():
            target_path = binding.get("target_path")
            symbol = binding.get("symbol")
            if target_path and symbol:
                imported_by_target.setdefault((target_path, symbol), set()).add(path)
                node["interface_requirements"].append({
                    "requirement_id": _stable_id("INTERFACE_REQ", path, target_path, symbol, str(binding["line"])),
                    "target_entity_ref": _file_ref(target_path),
                    "interface": symbol,
                    "evidence_kind": "import",
                    "line": binding["line"],
                    "provenance": path,
                })

        for record in info.get("functions", []):
            node["schemas"].append({
                "schema_id": _stable_id("CALLABLE_SCHEMA", path, record["qualified_name"], str(record["line"])),
                "surface": f"{record['qualified_name']}()",
                "parameters": record["parameters"],
                "return_annotation": record["return_annotation"],
                "evidence_kind": "python_signature",
                "line": record["line"],
                "provenance": path,
            })

        assigned_producers: dict[str, dict[str, Any]] = {}
        for candidate in ast.walk(tree):
            value: ast.AST | None = None
            targets: list[str] = []
            if isinstance(candidate, ast.Assign):
                value = candidate.value
                for target in candidate.targets:
                    if isinstance(target, ast.Name):
                        targets.append(target.id)
            elif isinstance(candidate, ast.AnnAssign) and isinstance(candidate.target, ast.Name):
                value = candidate.value
                targets.append(candidate.target.id)
            if not isinstance(value, ast.Call) or not targets:
                continue
            resolved = _resolve_external_call(value, bindings)
            if not resolved:
                continue
            signature = signatures.get((resolved["target_path"], resolved["interface"]))
            producer = {
                "source_entity_ref": resolved["target_entity_ref"],
                "source_interface": resolved["interface"],
                "return_schema": signature["return_annotation"] if signature else "UNRESOLVED",
                "line": getattr(value, "lineno", getattr(candidate, "lineno", 0)),
            }
            for target in targets:
                assigned_producers[target] = producer

        seen_calls: set[tuple[int, str, str]] = set()
        for call in [item for item in ast.walk(tree) if isinstance(item, ast.Call)]:
            resolved = _resolve_external_call(call, bindings)
            if not resolved:
                continue
            call_key = (call.lineno, resolved["target_path"], resolved["interface"])
            if call_key in seen_calls:
                continue
            seen_calls.add(call_key)
            signature = signatures.get((resolved["target_path"], resolved["interface"]))
            parameter_names = [p["name"] for p in signature["parameters"] if p["kind"] == "positional"] if signature else []
            args: list[dict[str, Any]] = []
            for index, arg in enumerate(call.args):
                param = parameter_names[index] if index < len(parameter_names) else "UNRESOLVED"
                schema = "UNRESOLVED"
                if signature and index < len(signature["parameters"]):
                    schema = signature["parameters"][index].get("annotation", "UNRESOLVED")
                args.append({
                    "position": index,
                    "target_parameter": param,
                    "expression": _safe_unparse(arg) or "UNRESOLVED",
                    "schema": schema,
                })
            for keyword in call.keywords:
                args.append({
                    "position": None,
                    "target_parameter": keyword.arg or "UNRESOLVED",
                    "expression": _safe_unparse(keyword.value) or "UNRESOLVED",
                    "schema": next(
                        (p["annotation"] for p in signature["parameters"] if p["name"] == keyword.arg),
                        "UNRESOLVED",
                    ) if signature else "UNRESOLVED",
                })
            node["external_calls"].append({
                "call_id": _stable_id("EXTERNAL_CALL", path, resolved["target_path"], resolved["interface"], str(call.lineno)),
                "target_entity_ref": resolved["target_entity_ref"],
                "interface": resolved["interface"],
                "arguments": args,
                "return_schema": signature["return_annotation"] if signature else "UNRESOLVED",
                "line": call.lineno,
                "provenance": path,
            })
            node["interface_requirements"].append({
                "requirement_id": _stable_id("INTERFACE_CALL_REQ", path, resolved["target_path"], resolved["interface"], str(call.lineno)),
                "target_entity_ref": resolved["target_entity_ref"],
                "interface": resolved["interface"],
                "evidence_kind": "call",
                "line": call.lineno,
                "provenance": path,
            })

            for index, arg in enumerate(call.args):
                producer: dict[str, Any] | None = None
                local_ref: str | None = None
                if isinstance(arg, ast.Name):
                    producer = assigned_producers.get(arg.id)
                    local_ref = arg.id
                elif isinstance(arg, ast.Call):
                    direct = _resolve_external_call(arg, bindings)
                    if direct:
                        source_signature = signatures.get((direct["target_path"], direct["interface"]))
                        producer = {
                            "source_entity_ref": direct["target_entity_ref"],
                            "source_interface": direct["interface"],
                            "return_schema": source_signature["return_annotation"] if source_signature else "UNRESOLVED",
                            "line": arg.lineno,
                        }
                if not producer:
                    continue
                target_parameter = parameter_names[index] if index < len(parameter_names) else "UNRESOLVED"
                node["data_flow"].append({
                    "flow_id": _stable_id(
                        "DATA_FLOW", path, str(producer["source_entity_ref"]), str(producer["source_interface"]),
                        resolved["target_path"], resolved["interface"], str(call.lineno), str(index),
                    ),
                    "via_entity_ref": _file_ref(path),
                    "source_entity_ref": producer["source_entity_ref"],
                    "source_interface": producer["source_interface"],
                    "local_value_ref": local_ref,
                    "target_entity_ref": resolved["target_entity_ref"],
                    "target_interface": resolved["interface"],
                    "target_parameter": target_parameter,
                    "schema": producer["return_schema"],
                    "evidence": {
                        "producer_line": producer["line"],
                        "consumer_line": call.lineno,
                        "provenance": path,
                    },
                })
                flow_count += 1

        dedup: dict[tuple[str, str, str, int], dict[str, Any]] = {}
        for req in node["interface_requirements"]:
            key = (
                req["target_entity_ref"],
                req["interface"],
                req["evidence_kind"],
                req["line"],
            )
            dedup[key] = req
        node["interface_requirements"] = list(dedup.values())
        event_evidence.extend(_python_event_evidence(path, tree, bindings, surface_indices))

    for (target_path, symbol), callers in imported_by_target.items():
        target_node = nodes_by_path.get(target_path)
        if not target_node:
            continue
        by_name, _ = surface_indices[target_path]
        surface = _resolve_surface(by_name, name=symbol)
        if not surface:
            continue
        target_node.setdefault("_callable_evidence", {}).setdefault(id(surface), {
            "surface": surface,
            "external_callers": set(),
        })["external_callers"].update(_file_ref(caller) for caller in callers)

    return event_evidence, flow_count


def _classify_surfaces(
    nodes_by_path: dict[str, dict[str, Any]],
    event_evidence: list[tuple[str, dict[str, Any], dict[str, Any]]],
) -> tuple[int, int, int]:
    event_by_surface: dict[tuple[str, int], list[dict[str, Any]]] = {}
    for path, surface, evidence in event_evidence:
        event_by_surface.setdefault((path, id(surface)), []).append(evidence)

    event_count = 0
    callable_count = 0
    implementation_count = 0

    for path, node in nodes_by_path.items():
        candidates = [surface for surface in node.get("event_surfaces", []) if isinstance(surface, dict)]
        node["function_surfaces"] = []
        node["callable_surfaces"] = []
        node["implementation_functions"] = []
        actual_events: list[dict[str, Any]] = []

        callable_evidence = node.pop("_callable_evidence", {})
        for surface in candidates:
            base = dict(surface)
            base["classification"] = "candidate"
            node["function_surfaces"].append(base)

            evidences = event_by_surface.get((path, id(surface)), [])
            if evidences:
                event_surface = dict(surface)
                event_surface["classification"] = "event"
                event_surface["trigger_evidence"] = [
                    {
                        "kind": evidence["kind"],
                        "trigger_reference": evidence["trigger_reference"],
                        "registrar": evidence["registrar"],
                        "provenance": evidence["provenance"],
                        "line": evidence["line"],
                    }
                    for evidence in evidences
                ]
                event_surface["target"] = _event_target(evidences[0])
                event_surface["owner_entity_ref"] = node["canonical_ref"]
                actual_events.append(event_surface)
                event_count += 1
                continue

            callable_record = callable_evidence.get(id(surface))
            if callable_record:
                callable_surface = dict(surface)
                callable_surface["classification"] = "callable_interface"
                callable_surface["external_callers"] = sorted(callable_record["external_callers"])
                node["callable_surfaces"].append(callable_surface)
                callable_count += 1
            else:
                impl = dict(surface)
                impl["classification"] = "implementation"
                node["implementation_functions"].append(impl)
                implementation_count += 1

        node["event_surfaces"] = actual_events
        if actual_events:
            node["event_coverage"] = "MATERIALIZED"
        else:
            node.pop("event_coverage", None)

    return event_count, callable_count, implementation_count


def apply_codebase_semantic_analysis(model: dict[str, Any], files: Any) -> dict[str, Any]:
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
    parsed = _parse_python_sources(content_by_path)
    surface_indices = {path: _surface_index(node) for path, node in nodes_by_path.items()}

    event_evidence, flow_count = _python_semantics(
        content_by_path, parsed, nodes_by_path, surface_indices
    )
    for path, text in content_by_path.items():
        if path not in surface_indices:
            continue
        if PurePosixPath(path).suffix.lower() in {".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"}:
            event_evidence.extend(_javascript_event_evidence(path, text, surface_indices))

    event_count, callable_count, implementation_count = _classify_surfaces(
        nodes_by_path, event_evidence
    )

    closure = _build_dependency_closure(model)
    model["dependency_closure"] = closure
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
        record["callable_surfaces"] = len(node.get("callable_surfaces", []))
        record["data_flows"] = len(node.get("data_flow", []))
        record["function_events"] = len(node.get("event_surfaces", []))

    policy = model.setdefault("projection_policy", {})
    policy.update({
        "function_is_event_property": False,
        "functions_are_behavior_candidates": True,
        "event_requires_trigger_evidence": True,
        "event_target_required": True,
        "event_unresolved_target_preserved": True,
        "public_or_exported_does_not_imply_event": True,
        "callable_interface_is_not_event_by_default": True,
        "whole_codebase_inventory_precedes_semantic_analysis": True,
        "transitive_dependency_analysis": True,
        "data_flow_is_evidence_only": True,
        "unknown_schema_is_unresolved": True,
        "available_hierarchies_are_dynamic": True,
    })

    summary = model.setdefault("summary", {})
    detected_count = sum(len(node.get("function_surfaces", [])) for node in nodes_by_path.values())
    summary["detected_functions"] = detected_count
    summary["event_surfaces"] = event_count
    summary["callable_interfaces"] = callable_count
    summary["implementation_functions"] = implementation_count
    summary["data_flows"] = flow_count
    summary["dependency_closure_sources"] = len(closure)
    summary["transitive_dependency_pairs"] = sum(item["transitive_count"] for item in closure)
    summary["available_hierarchies"] = len(model["available_hierarchies"])
    return model
