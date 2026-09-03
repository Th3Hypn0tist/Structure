from __future__ import annotations

import ast
import hashlib
from pathlib import PurePosixPath
from typing import Any

from server.relation_hierarchy_projection import apply_relation_hierarchy_projection
from server.structure_tree_identity import file_identity


class _UnresolvedLiteral(Exception):
    pass


def _stable_id(source_id: str, kind: str, *parts: str) -> str:
    digest = hashlib.sha256("|".join(parts).encode("utf-8")).hexdigest()[:20]
    return f"source:{source_id}:decl:{kind}:{digest}"


def _function_parameters(node: ast.FunctionDef | ast.AsyncFunctionDef) -> list[ast.arg]:
    return [*node.args.posonlyargs, *node.args.args]


def _helper_returns(tree: ast.AST) -> dict[str, tuple[ast.FunctionDef | ast.AsyncFunctionDef, ast.AST]]:
    result: dict[str, tuple[ast.FunctionDef | ast.AsyncFunctionDef, ast.AST]] = {}
    for node in getattr(tree, "body", []):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        body = [item for item in node.body if not isinstance(item, ast.Expr) or not isinstance(item.value, ast.Constant) or not isinstance(item.value.value, str)]
        if len(body) == 1 and isinstance(body[0], ast.Return) and body[0].value is not None:
            result[node.name] = (node, body[0].value)
    return result


def _bind_call(
    call: ast.Call,
    function: ast.FunctionDef | ast.AsyncFunctionDef,
    evaluate,
    env: dict[str, Any],
    depth: int,
) -> dict[str, Any]:
    if any(isinstance(arg, ast.Starred) for arg in call.args) or any(keyword.arg is None for keyword in call.keywords):
        raise _UnresolvedLiteral
    parameters = _function_parameters(function)
    if len(call.args) > len(parameters):
        raise _UnresolvedLiteral
    bound: dict[str, Any] = {}
    for parameter, argument in zip(parameters, call.args):
        bound[parameter.arg] = evaluate(argument, env, depth + 1)
    for keyword in call.keywords:
        if keyword.arg not in {parameter.arg for parameter in parameters}:
            raise _UnresolvedLiteral
        bound[keyword.arg] = evaluate(keyword.value, env, depth + 1)
    defaults_start = len(parameters) - len(function.args.defaults)
    for index, parameter in enumerate(parameters):
        if parameter.arg in bound:
            continue
        if index >= defaults_start:
            bound[parameter.arg] = evaluate(function.args.defaults[index - defaults_start], env, depth + 1)
            continue
        raise _UnresolvedLiteral
    return bound


def _literal_evaluator(helpers: dict[str, tuple[ast.FunctionDef | ast.AsyncFunctionDef, ast.AST]]):
    def evaluate(node: ast.AST, env: dict[str, Any] | None = None, depth: int = 0) -> Any:
        if depth > 16:
            raise _UnresolvedLiteral
        env = env or {}
        if isinstance(node, ast.Constant):
            if isinstance(node.value, (str, int, float, bool)) or node.value is None:
                return node.value
            raise _UnresolvedLiteral
        if isinstance(node, ast.Name):
            if node.id in env:
                return env[node.id]
            raise _UnresolvedLiteral
        if isinstance(node, ast.List):
            return [evaluate(item, env, depth + 1) for item in node.elts]
        if isinstance(node, ast.Tuple):
            return [evaluate(item, env, depth + 1) for item in node.elts]
        if isinstance(node, ast.Dict):
            result: dict[str, Any] = {}
            for key, value in zip(node.keys, node.values):
                if key is None:
                    raise _UnresolvedLiteral
                resolved_key = evaluate(key, env, depth + 1)
                if not isinstance(resolved_key, str):
                    raise _UnresolvedLiteral
                result[resolved_key] = evaluate(value, env, depth + 1)
            return result
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.USub, ast.UAdd)):
            value = evaluate(node.operand, env, depth + 1)
            if not isinstance(value, (int, float)):
                raise _UnresolvedLiteral
            return -value if isinstance(node.op, ast.USub) else value
        if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.Or):
            for value_node in node.values:
                value = evaluate(value_node, env, depth + 1)
                if value:
                    return value
            return value if node.values else None
        if isinstance(node, ast.IfExp):
            condition = evaluate(node.test, env, depth + 1)
            return evaluate(node.body if condition else node.orelse, env, depth + 1)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in helpers:
            function, return_value = helpers[node.func.id]
            bound = _bind_call(node, function, evaluate, env, depth)
            return evaluate(return_value, bound, depth + 1)
        raise _UnresolvedLiteral

    return evaluate


def _entity_record(value: Any) -> bool:
    if not isinstance(value, dict):
        return False
    entity_id = value.get("id")
    properties = value.get("properties")
    return (
        isinstance(entity_id, str)
        and bool(entity_id)
        and isinstance(properties, list)
        and ("name" in value or "entity_type_ref" in value or "position" in value)
    )


def _literal_entity_calls(tree: ast.AST) -> list[tuple[ast.Call, dict[str, Any]]]:
    helpers = _helper_returns(tree)
    evaluate = _literal_evaluator(helpers)
    result: list[tuple[ast.Call, dict[str, Any]]] = []
    seen: set[tuple[int, int, str]] = set()
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Name) or node.func.id not in helpers:
            continue
        try:
            value = evaluate(node)
        except _UnresolvedLiteral:
            continue
        if not _entity_record(value):
            continue
        key = (getattr(node, "lineno", 0), getattr(node, "col_offset", 0), value["id"])
        if key in seen:
            continue
        seen.add(key)
        result.append((node, value))
    result.sort(key=lambda item: (getattr(item[0], "lineno", 0), item[1]["id"]))
    return result


def _declared_link_properties(value: dict[str, Any]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for prop in value.get("properties", []):
        if not isinstance(prop, dict) or prop.get("property_type_ref") != "link":
            continue
        link_value = prop.get("value")
        if not isinstance(link_value, dict):
            continue
        parent_ref = link_value.get("parent_ref")
        child_ref = link_value.get("child_ref")
        link_type = link_value.get("link_type_ref")
        if not all(isinstance(item, str) and item for item in (parent_ref, child_ref, link_type)):
            continue
        result.append(prop)
    return result


def _surface_properties(value: dict[str, Any], path: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    events: list[dict[str, Any]] = []
    effects: list[dict[str, Any]] = []
    properties: list[dict[str, Any]] = []
    for prop in value.get("properties", []):
        if not isinstance(prop, dict):
            continue
        prop_type = prop.get("property_type_ref")
        prop_value = prop.get("value") if isinstance(prop.get("value"), dict) else {}
        surface = {
            "id": prop.get("id"),
            "property_type_ref": prop_type,
            "ruleset_ref": prop.get("ruleset_ref"),
            "provenance": path,
            "evidence_kind": "explicit_literal_constructor",
        }
        if prop_type == "event":
            surface.update({"label": prop_value.get("event_type_ref") or prop.get("id"), "event_type_ref": prop_value.get("event_type_ref")})
            events.append(surface)
        elif prop_type == "effect":
            surface.update({"label": prop_value.get("effect_type_ref") or prop.get("id"), "effect_type_ref": prop_value.get("effect_type_ref")})
            effects.append(surface)
        elif prop_type != "link":
            surface.update({"label": prop.get("id") or str(prop_type or "property")})
            properties.append(surface)
    return events, effects, properties


def apply_codebase_literal_entity_projection(model: dict[str, Any], files: Any) -> dict[str, Any]:
    """Materialize explicit code-authored Entity data into StructureTree.

    This pass never infers Entity identity from names, filenames or prose. It only
    accepts local constructor calls whose return value can be resolved statically
    to an Entity-shaped literal record with an explicit string `id`.
    """
    if not isinstance(model, dict) or model.get("kind") != "repository_projection_model" or not isinstance(files, list):
        return model
    hierarchy = next((item for item in model.get("hierarchies", []) if isinstance(item, dict) and item.get("default")), None)
    if hierarchy is None:
        hierarchy = next((item for item in model.get("hierarchies", []) if isinstance(item, dict)), None)
    if hierarchy is None:
        return model

    source_id = str(model.get("source_id") or "source")
    nodes = model.setdefault("nodes", [])
    links = model.setdefault("links", [])
    memberships = hierarchy.setdefault("memberships", [])
    projection_by_identity = {
        node.get("canonical_ref"): node.get("projection_id")
        for node in nodes
        if isinstance(node, dict) and isinstance(node.get("canonical_ref"), str) and node.get("projection_id")
    }
    observed_ids: set[str] = set(projection_by_identity)
    declaration_records: list[dict[str, Any]] = []
    pending_links: list[tuple[str, dict[str, Any]]] = []
    order = max((int(item.get("order", 0)) for item in memberships if isinstance(item, dict)), default=-1) + 1

    for item in files:
        if not isinstance(item, dict):
            continue
        path = item.get("path")
        content = item.get("content")
        if not isinstance(path, str) or not isinstance(content, str) or PurePosixPath(path).suffix.lower() != ".py":
            continue
        try:
            tree = ast.parse(content, filename=path)
        except SyntaxError:
            continue
        file_ref = file_identity(path)
        file_projection = next(
            (
                node.get("projection_id") for node in nodes
                if isinstance(node, dict) and node.get("structural_ref") == file_ref and node.get("projection_id")
            ),
            None,
        )
        if not file_projection:
            continue
        for call, value in _literal_entity_calls(tree):
            entity_id = value["id"]
            if entity_id in observed_ids:
                continue
            observed_ids.add(entity_id)
            projection_id = _stable_id(source_id, "entity", path, entity_id, str(getattr(call, "lineno", 0)))
            events, effects, property_surfaces = _surface_properties(value, path)
            node = {
                "projection_id": projection_id,
                "source_id": source_id,
                "source_path": path,
                "source_kind": "code_declared_entity",
                "canonical_ref": entity_id,
                "entity_id": entity_id,
                "canonical_binding_ref": entity_id,
                "canonical_binding_state": "CONFIRMED",
                "label": value.get("name") or entity_id,
                "entity_type_ref": value.get("entity_type_ref"),
                "structural_kind": "entity",
                "semantic_status": "code_declared",
                "semantic_node": True,
                "declaration_file_ref": file_ref,
                "declaration_line": getattr(call, "lineno", 0),
                "declaration_evidence": "explicit_literal_constructor",
                "structure_tree_member_refs": [file_ref],
                "event_surfaces": events,
                "effect_surfaces": effects,
                "property_surfaces": property_surfaces,
                "layout_slot": {"group": 0, "depth": len(PurePosixPath(path).parts) + 1, "order": order},
            }
            nodes.append(node)
            projection_by_identity[entity_id] = projection_id
            memberships.append({
                "membership_id": f"{hierarchy.get('hierarchy_id')}::DECL::{path}::{entity_id}",
                "member_ref": entity_id,
                "member_kind": "entity",
                "parent_ref": file_ref,
                "order": order,
            })
            order += 1
            links.append({
                "projection_id": _stable_id(source_id, "hierarchy", file_ref, entity_id),
                "source_id": source_id,
                "source_projection_id": file_projection,
                "target_projection_id": projection_id,
                "link_kind": "hierarchy",
                "hierarchy_id": hierarchy.get("hierarchy_id"),
                "relation_type": "file_declares_entity",
                "semantic_status": "structural",
            })
            declaration_records.append({
                "entity_ref": entity_id,
                "file_ref": file_ref,
                "source_path": path,
                "line": getattr(call, "lineno", 0),
            })
            for prop in _declared_link_properties(value):
                pending_links.append((entity_id, prop))

    seen_links: set[tuple[str, str, str, str]] = set()
    for owner_ref, prop in pending_links:
        value = prop["value"]
        parent_ref = value["parent_ref"]
        child_ref = value["child_ref"]
        link_type = value["link_type_ref"]
        source_projection = projection_by_identity.get(child_ref)
        target_projection = projection_by_identity.get(parent_ref)
        if not source_projection or not target_projection:
            continue
        key = (str(prop.get("id") or ""), link_type, child_ref, parent_ref)
        if key in seen_links:
            continue
        seen_links.add(key)
        links.append({
            "projection_id": _stable_id(source_id, "declared-link", *key),
            "source_id": source_id,
            "source_projection_id": source_projection,
            "target_projection_id": target_projection,
            "link_kind": link_type,
            "ruleset_ref": prop.get("ruleset_ref"),
            "semantic_status": "code_declared",
            "declared_property_id": prop.get("id"),
            "declared_owner_ref": owner_ref,
            "parent_ref": parent_ref,
            "child_ref": child_ref,
            "evidence_kind": "explicit_literal_constructor",
        })

    if declaration_records:
        model["code_declared_entities"] = declaration_records
        model.setdefault("projection_policy", {}).update({
            "explicit_code_entity_declarations_are_structure_tree_members": True,
            "code_entity_identity_requires_explicit_literal_id": True,
            "code_entity_identity_is_not_filename_inference": True,
        })
        summary = model.setdefault("summary", {})
        summary["code_declared_entities"] = len(declaration_records)
        summary["projected_nodes"] = len(nodes)
        summary["rendered_objects"] = len(nodes)
    return apply_relation_hierarchy_projection(model)
