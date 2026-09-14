from __future__ import annotations

from typing import Any


class CWPackageSemanticError(ValueError):
    pass


def _records(value: Any, label: str) -> list[dict[str, Any]]:
    if not isinstance(value, list):
        raise CWPackageSemanticError(f"{label} must be an array")
    if any(not isinstance(item, dict) for item in value):
        raise CWPackageSemanticError(f"{label} entries must be objects")
    return value


def _rule_index(dr: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for collection in ("property_rulesets", "link_rulesets"):
        for rule in _records(dr.get(collection), f"DR.{collection}"):
            rule_id = rule.get("id")
            if not isinstance(rule_id, str) or not rule_id:
                raise CWPackageSemanticError(f"DR.{collection} rule id must be non-empty string")
            if rule_id in result:
                raise CWPackageSemanticError(f"duplicate DR ruleset id: {rule_id}")
            result[rule_id] = rule
    return result


def _canonical_index(document: dict[str, Any]) -> tuple[dict[str, dict[str, Any]], dict[str, str]]:
    index: dict[str, dict[str, Any]] = {}
    owner: dict[str, str] = {}
    for entity in _records(document.get("entities"), "Model.entities"):
        entity_ref = entity.get("id")
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWPackageSemanticError("Model Entity id must be non-empty string")
        if entity_ref in index:
            raise CWPackageSemanticError(f"duplicate canonical identity: {entity_ref}")
        index[entity_ref] = {"kind": "entity", "object": entity}
        for prop in _records(entity.get("properties"), f"Entity {entity_ref}.properties"):
            prop_ref = prop.get("id")
            if not isinstance(prop_ref, str) or not prop_ref:
                raise CWPackageSemanticError(f"Entity {entity_ref} Property id must be non-empty string")
            if prop_ref in index:
                raise CWPackageSemanticError(f"duplicate canonical identity: {prop_ref}")
            index[prop_ref] = {"kind": "property", "object": prop}
            owner[prop_ref] = entity_ref
    return index, owner


def _resolve(index: dict[str, dict[str, Any]], ref: Any, context: str, *, kind: str | None = None, property_type: str | None = None) -> dict[str, Any]:
    if not isinstance(ref, str) or not ref:
        raise CWPackageSemanticError(f"{context} must be a non-empty canonical ref")
    target = index.get(ref)
    if target is None:
        raise CWPackageSemanticError(f"{context} does not resolve: {ref}")
    if kind is not None and target["kind"] != kind:
        raise CWPackageSemanticError(f"{context} must resolve to {kind}: {ref}")
    if property_type is not None:
        if target["kind"] != "property" or target["object"].get("property_type_ref") != property_type:
            raise CWPackageSemanticError(f"{context} must resolve to {property_type} Property: {ref}")
    return target


def _resolve_list(index: dict[str, dict[str, Any]], refs: Any, context: str, *, kind: str | None = None, property_type: str | None = None) -> None:
    if refs is None:
        return
    if not isinstance(refs, list):
        raise CWPackageSemanticError(f"{context} must be an array")
    for position, ref in enumerate(refs):
        _resolve(index, ref, f"{context}[{position}]", kind=kind, property_type=property_type)


def _value(prop: dict[str, Any]) -> dict[str, Any]:
    value = prop.get("value")
    if not isinstance(value, dict):
        raise CWPackageSemanticError(f"Property {prop.get('id')} value must be an object")
    return value


def _validate_rule_binding(prop: dict[str, Any], rules: dict[str, dict[str, Any]]) -> dict[str, Any]:
    prop_ref = prop.get("id")
    ruleset_ref = prop.get("ruleset_ref")
    if not isinstance(ruleset_ref, str) or not ruleset_ref:
        raise CWPackageSemanticError(f"Property {prop_ref} requires ruleset_ref")
    rule = rules.get(ruleset_ref)
    if rule is None:
        raise CWPackageSemanticError(f"Property {prop_ref} ruleset_ref does not resolve in package DR: {ruleset_ref}")
    property_type = prop.get("property_type_ref")
    if property_type != rule.get("property_type_ref"):
        raise CWPackageSemanticError(
            f"Property {prop_ref} type {property_type!r} does not match Ruleset {ruleset_ref} type {rule.get('property_type_ref')!r}"
        )
    value = _value(prop)
    required = rule.get("required_fields", [])
    if not isinstance(required, list) or any(not isinstance(field, str) or not field for field in required):
        raise CWPackageSemanticError(f"Ruleset {ruleset_ref}.required_fields must be an array of field names")
    missing = [field for field in required if field not in value]
    if missing:
        raise CWPackageSemanticError(f"Property {prop_ref} missing Ruleset {ruleset_ref} required fields: {missing}")
    return rule


def _validate_schema_refs(index: dict[str, dict[str, Any]], definition: Any, context: str) -> None:
    if not isinstance(definition, dict):
        return
    for field in ("schema_ref", "item_schema_ref", "value_schema_ref"):
        if field in definition:
            _resolve(index, definition[field], f"{context}.{field}", property_type="schema")
    fields = definition.get("fields")
    if isinstance(fields, dict):
        for field_name, contract in fields.items():
            _validate_schema_refs(index, contract, f"{context}.fields.{field_name}")
    elif isinstance(fields, list):
        for position, contract in enumerate(fields):
            _validate_schema_refs(index, contract, f"{context}.fields[{position}]")


def _validate_property(
    prop: dict[str, Any],
    *,
    index: dict[str, dict[str, Any]],
    owner: dict[str, str],
    rules: dict[str, dict[str, Any]],
    dr: dict[str, Any],
) -> None:
    prop_ref = prop.get("id")
    prop_type = prop.get("property_type_ref")
    rule = _validate_rule_binding(prop, rules)
    value = _value(prop)

    if prop_type == "link":
        link_type = value.get("link_type_ref")
        if link_type in set(dr.get("forbidden_link_types", [])):
            raise CWPackageSemanticError(f"Property {prop_ref} uses forbidden Link type: {link_type}")
        if link_type not in set(dr.get("link_types", [])):
            raise CWPackageSemanticError(f"Property {prop_ref} Link type is not registered in package DR: {link_type}")
        if link_type != rule.get("link_type_ref"):
            raise CWPackageSemanticError(
                f"Property {prop_ref} link_type_ref {link_type!r} does not match Ruleset {rule.get('id')} {rule.get('link_type_ref')!r}"
            )
        _resolve(index, value.get("parent_ref"), f"Link {prop_ref}.parent_ref")
        _resolve(index, value.get("child_ref"), f"Link {prop_ref}.child_ref")
        if "required_link_ref" in value and value.get("required_link_ref") is not None:
            required = _resolve(index, value.get("required_link_ref"), f"Link {prop_ref}.required_link_ref", property_type="required_link")
            required_owner = owner.get(required["object"].get("id"))
            self_endpoint = _value(required["object"]).get("self_endpoint")
            endpoint_ref = value.get(self_endpoint) if self_endpoint in {"parent_ref", "child_ref"} else None
            if required_owner != endpoint_ref:
                raise CWPackageSemanticError(
                    f"Link {prop_ref}.required_link_ref owner must equal its declared self endpoint"
                )
        if link_type == "event_dispatch":
            _resolve(index, value.get("selector_ref"), f"Link {prop_ref}.selector_ref", property_type="data")
        return

    if prop_type == "members":
        _resolve_list(index, value.get("member_refs"), f"Property {prop_ref}.member_refs", kind="entity")
        return

    if prop_type == "function":
        _resolve_list(index, value.get("input_refs"), f"Property {prop_ref}.input_refs", kind="property")
        _resolve_list(index, value.get("output_refs"), f"Property {prop_ref}.output_refs", kind="property")
        return

    if prop_type == "effect":
        _resolve_list(index, value.get("input_refs"), f"Property {prop_ref}.input_refs", kind="property")
        return

    if prop_type == "data":
        if value.get("schema_ref") is not None:
            _resolve(index, value.get("schema_ref"), f"Property {prop_ref}.schema_ref", property_type="schema")
        return

    if prop_type == "schema":
        _validate_schema_refs(index, value.get("definition"), f"Property {prop_ref}.definition")
        return

    if prop_type == "required_link":
        link_type = value.get("link_type_ref")
        if link_type not in set(dr.get("link_types", [])):
            raise CWPackageSemanticError(f"Required Link {prop_ref} link_type_ref is not registered: {link_type}")
        self_endpoint = value.get("self_endpoint")
        if self_endpoint not in {"parent_ref", "child_ref"}:
            raise CWPackageSemanticError(f"Required Link {prop_ref}.self_endpoint must be parent_ref or child_ref")
        minimum = value.get("min")
        maximum = value.get("max")
        if not isinstance(minimum, int) or isinstance(minimum, bool) or minimum < 0:
            raise CWPackageSemanticError(f"Required Link {prop_ref}.min must be non-negative integer")
        if maximum is not None and (not isinstance(maximum, int) or isinstance(maximum, bool) or maximum < minimum):
            raise CWPackageSemanticError(f"Required Link {prop_ref}.max must be integer >= min")
        return


def _validate_required_link_cardinality(
    document: dict[str, Any],
    *,
    owner: dict[str, str],
    index: dict[str, dict[str, Any]],
) -> None:
    links: list[dict[str, Any]] = []
    required_links: list[dict[str, Any]] = []
    for entity in document.get("entities", []):
        for prop in entity.get("properties", []):
            if prop.get("property_type_ref") == "link":
                links.append(prop)
            elif prop.get("property_type_ref") == "required_link":
                required_links.append(prop)

    for required in required_links:
        required_ref = required["id"]
        spec = _value(required)
        entity_ref = owner[required_ref]
        self_endpoint = spec["self_endpoint"]
        matching = []
        for link in links:
            value = _value(link)
            if value.get("link_type_ref") != spec.get("link_type_ref"):
                continue
            if value.get(self_endpoint) != entity_ref:
                continue
            if value.get("required_link_ref") != required_ref:
                continue
            matching.append(link)
        minimum = spec["min"]
        maximum = spec.get("max")
        if len(matching) < minimum:
            raise CWPackageSemanticError(
                f"Required Link {required_ref} requires at least {minimum} matching Links; found {len(matching)}"
            )
        if maximum is not None and len(matching) > maximum:
            raise CWPackageSemanticError(
                f"Required Link {required_ref} allows at most {maximum} matching Links; found {len(matching)}"
            )


def validate_package_semantics(document: dict[str, Any], dr: dict[str, Any]) -> None:
    """Evaluate package-local DR invariants that are machine-readable at package ingress.

    This is not a second Ruleset registry. Rules, Link types and required fields are
    read from the package's pinned Format/DR.json; the active Model closure supplies
    the canonical reference universe.
    """
    rules = _rule_index(dr)
    index, owner = _canonical_index(document)
    for entity in document.get("entities", []):
        for prop in entity.get("properties", []):
            _validate_property(prop, index=index, owner=owner, rules=rules, dr=dr)
    _validate_required_link_cardinality(document, owner=owner, index=index)
