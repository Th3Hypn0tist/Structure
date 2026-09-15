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


def _model_index(document: dict[str, Any]) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, dict[str, Any]]]]:
    entities: dict[str, dict[str, Any]] = {}
    properties_by_entity: dict[str, dict[str, dict[str, Any]]] = {}
    for entity in _records(document.get("entities"), "Model.entities"):
        entity_ref = entity.get("id")
        if not isinstance(entity_ref, str) or not entity_ref:
            raise CWPackageSemanticError("Model Entity id must be non-empty string")
        if entity_ref in entities:
            raise CWPackageSemanticError(f"duplicate canonical Entity identity: {entity_ref}")
        entities[entity_ref] = entity
        local: dict[str, dict[str, Any]] = {}
        for prop in _records(entity.get("properties"), f"Entity {entity_ref}.properties"):
            property_id = prop.get("id")
            if not isinstance(property_id, str) or not property_id:
                raise CWPackageSemanticError(f"Entity {entity_ref} Property id must be non-empty string")
            if property_id in local:
                raise CWPackageSemanticError(f"duplicate Property id in Entity {entity_ref}: {property_id}")
            local[property_id] = prop
        properties_by_entity[entity_ref] = local
    return entities, properties_by_entity


def _resolve_entity(entities: dict[str, dict[str, Any]], ref: Any, context: str) -> dict[str, Any]:
    if not isinstance(ref, str) or not ref:
        raise CWPackageSemanticError(f"{context} must be a non-empty Entity ref")
    target = entities.get(ref)
    if target is None:
        raise CWPackageSemanticError(f"{context} Entity does not resolve: {ref}")
    return target


def _resolve_local_property(
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    owner_entity_ref: str,
    property_id: Any,
    context: str,
    *,
    property_type: str | None = None,
) -> dict[str, Any]:
    if not isinstance(property_id, str) or not property_id:
        raise CWPackageSemanticError(f"{context} must be a non-empty local Property id")
    target = properties_by_entity.get(owner_entity_ref, {}).get(property_id)
    if target is None:
        raise CWPackageSemanticError(f"{context} does not resolve inside Entity {owner_entity_ref}: {property_id}")
    if property_type is not None and target.get("property_type_ref") != property_type:
        raise CWPackageSemanticError(
            f"{context} must resolve to {property_type} Property inside Entity {owner_entity_ref}: {property_id}"
        )
    return target


def _property_address(value: Any, context: str) -> tuple[str, str]:
    if not isinstance(value, dict):
        raise CWPackageSemanticError(
            f"{context} cross-Entity Property ref must be object with entity_ref and property_ref"
        )
    entity_ref = value.get("entity_ref")
    property_ref = value.get("property_ref")
    if not isinstance(entity_ref, str) or not entity_ref:
        raise CWPackageSemanticError(f"{context}.entity_ref must be non-empty string")
    if not isinstance(property_ref, str) or not property_ref:
        raise CWPackageSemanticError(f"{context}.property_ref must be non-empty local Property id")
    return entity_ref, property_ref


def _resolve_property_address(
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    value: Any,
    context: str,
    *,
    property_type: str | None = None,
) -> tuple[str, dict[str, Any]]:
    entity_ref, property_ref = _property_address(value, context)
    _resolve_entity(entities, entity_ref, f"{context}.entity_ref")
    return entity_ref, _resolve_local_property(
        properties_by_entity,
        entity_ref,
        property_ref,
        context,
        property_type=property_type,
    )


def _resolve_scoped_property(
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    owner_entity_ref: str,
    value: Any,
    context: str,
    *,
    property_type: str | None = None,
) -> tuple[str, dict[str, Any]]:
    if isinstance(value, str):
        return owner_entity_ref, _resolve_local_property(
            properties_by_entity,
            owner_entity_ref,
            value,
            context,
            property_type=property_type,
        )
    return _resolve_property_address(
        entities,
        properties_by_entity,
        value,
        context,
        property_type=property_type,
    )


def _resolve_endpoint(
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    owner_entity_ref: str,
    endpoint: Any,
    context: str,
) -> tuple[str, str, dict[str, Any]]:
    """Resolve one Link endpoint without any Model-wide Property-id lookup."""
    if isinstance(endpoint, dict):
        endpoint_owner, prop = _resolve_property_address(
            entities,
            properties_by_entity,
            endpoint,
            context,
        )
        return "property", endpoint_owner, prop
    if not isinstance(endpoint, str) or not endpoint:
        raise CWPackageSemanticError(f"{context} must be an Entity ref, local Property id, or Property address")
    local_prop = properties_by_entity.get(owner_entity_ref, {}).get(endpoint)
    entity = entities.get(endpoint)
    if local_prop is not None and entity is not None:
        raise CWPackageSemanticError(
            f"{context} is ambiguous inside Entity {owner_entity_ref}: {endpoint}; use explicit Property address"
        )
    if local_prop is not None:
        return "property", owner_entity_ref, local_prop
    if entity is not None:
        return "entity", endpoint, entity
    raise CWPackageSemanticError(
        f"{context} does not resolve as local Property in {owner_entity_ref} or model-global Entity: {endpoint}"
    )


def _endpoint_owner_entity_ref(
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    link_owner_entity_ref: str,
    endpoint: Any,
    context: str,
) -> str:
    kind, resolved_owner, resolved = _resolve_endpoint(
        entities,
        properties_by_entity,
        link_owner_entity_ref,
        endpoint,
        context,
    )
    return resolved_owner if kind == "property" else str(resolved.get("id"))


def _require_property_endpoint(endpoint: tuple[str, str, dict[str, Any]], property_type: str, context: str) -> None:
    if endpoint[0] != "property" or endpoint[2].get("property_type_ref") != property_type:
        raise CWPackageSemanticError(f"{context} must resolve to {property_type} Property")


def _resolve_local_list(
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    owner_entity_ref: str,
    refs: Any,
    context: str,
    *,
    property_type: str | None = None,
) -> None:
    if refs is None:
        return
    if not isinstance(refs, list):
        raise CWPackageSemanticError(f"{context} must be an array")
    for position, ref in enumerate(refs):
        if not isinstance(ref, str):
            raise CWPackageSemanticError(
                f"{context}[{position}] must be a local Property id; cross-Entity semantics require an explicit Link"
            )
        _resolve_local_property(
            properties_by_entity,
            owner_entity_ref,
            ref,
            f"{context}[{position}]",
            property_type=property_type,
        )


def _value(prop: dict[str, Any]) -> dict[str, Any]:
    value = prop.get("value")
    if not isinstance(value, dict):
        raise CWPackageSemanticError(f"Property {prop.get('id')} value must be an object")
    return value


def _validate_rule_binding(prop: dict[str, Any], rules: dict[str, dict[str, Any]]) -> dict[str, Any]:
    property_id = prop.get("id")
    ruleset_ref = prop.get("ruleset_ref")
    if not isinstance(ruleset_ref, str) or not ruleset_ref:
        raise CWPackageSemanticError(f"Property {property_id} requires ruleset_ref")
    rule = rules.get(ruleset_ref)
    if rule is None:
        raise CWPackageSemanticError(f"Property {property_id} ruleset_ref does not resolve in package DR: {ruleset_ref}")
    property_type = prop.get("property_type_ref")
    if property_type != rule.get("property_type_ref"):
        raise CWPackageSemanticError(
            f"Property {property_id} type {property_type!r} does not match Ruleset {ruleset_ref} type {rule.get('property_type_ref')!r}"
        )
    value = _value(prop)
    required = rule.get("required_fields", [])
    if not isinstance(required, list) or any(not isinstance(field, str) or not field for field in required):
        raise CWPackageSemanticError(f"Ruleset {ruleset_ref}.required_fields must be an array of field names")
    missing = [field for field in required if field not in value]
    if missing:
        raise CWPackageSemanticError(f"Property {property_id} missing Ruleset {ruleset_ref} required fields: {missing}")
    return rule


def _validate_schema_refs(
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    owner_entity_ref: str,
    definition: Any,
    context: str,
) -> None:
    if not isinstance(definition, dict):
        return
    for field in ("schema_ref", "item_schema_ref", "value_schema_ref"):
        if field in definition:
            _resolve_scoped_property(
                entities,
                properties_by_entity,
                owner_entity_ref,
                definition[field],
                f"{context}.{field}",
                property_type="schema",
            )
    fields = definition.get("fields")
    if isinstance(fields, dict):
        for field_name, contract in fields.items():
            _validate_schema_refs(
                entities,
                properties_by_entity,
                owner_entity_ref,
                contract,
                f"{context}.fields.{field_name}",
            )
    elif isinstance(fields, list):
        for position, contract in enumerate(fields):
            _validate_schema_refs(
                entities,
                properties_by_entity,
                owner_entity_ref,
                contract,
                f"{context}.fields[{position}]",
            )


def _validate_condition_fields(property_id: str, value: dict[str, Any], rule: dict[str, Any]) -> None:
    mode = value.get("condition_mode")
    supported = rule.get("supported_condition_modes", [])
    if not isinstance(mode, str) or mode not in supported:
        raise CWPackageSemanticError(f"Link {property_id}.condition_mode is not registered by its Ruleset: {mode!r}")
    mode_fields = rule.get("mode_fields", {})
    contract = mode_fields.get(mode, {}) if isinstance(mode_fields, dict) else {}
    for field in contract.get("required", []) if isinstance(contract, dict) else []:
        if field not in value:
            raise CWPackageSemanticError(f"Link {property_id} condition_mode={mode} requires field {field}")
    for field in contract.get("forbidden", []) if isinstance(contract, dict) else []:
        if field in value:
            raise CWPackageSemanticError(f"Link {property_id} condition_mode={mode} forbids field {field}")
    if mode == "value_equals":
        expected = value.get("expected_value")
        valid = isinstance(expected, (str, int, bool)) and not isinstance(expected, float)
        if not valid:
            raise CWPackageSemanticError(
                f"Link {property_id}.expected_value must be boolean, integer or string for value_equals"
            )


def _validate_link_semantics(
    *,
    owner_entity_ref: str,
    property_id: str,
    value: dict[str, Any],
    rule: dict[str, Any],
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
) -> None:
    link_type = value.get("link_type_ref")
    parent = _resolve_endpoint(
        entities,
        properties_by_entity,
        owner_entity_ref,
        value.get("parent_ref"),
        f"Link {property_id}.parent_ref",
    )
    child = _resolve_endpoint(
        entities,
        properties_by_entity,
        owner_entity_ref,
        value.get("child_ref"),
        f"Link {property_id}.child_ref",
    )

    if link_type == "dependency":
        return

    if link_type == "event_input":
        if parent[0] != "property":
            raise CWPackageSemanticError(f"Link {property_id}.parent_ref must resolve to input Property")
        _require_property_endpoint(child, "event", f"Link {property_id}.child_ref")
        return

    if link_type == "event_output":
        _require_property_endpoint(parent, "event", f"Link {property_id}.parent_ref")
        if child[0] != "property":
            raise CWPackageSemanticError(f"Link {property_id}.child_ref must resolve to output Property")
        return

    if link_type == "event_condition":
        if parent[0] != "property":
            raise CWPackageSemanticError(f"Link {property_id}.parent_ref must resolve to condition Property surface")
        _require_property_endpoint(child, "event", f"Link {property_id}.child_ref")
        _validate_condition_fields(property_id, value, rule)
        return

    if link_type == "event_handler":
        _require_property_endpoint(parent, "event", f"Link {property_id}.parent_ref")
        _require_property_endpoint(child, "function", f"Link {property_id}.child_ref")
        if parent[1] != child[1]:
            raise CWPackageSemanticError(f"Link {property_id} event_handler Event and Function must have same owner")
        return

    if link_type == "event_cause":
        _require_property_endpoint(parent, "function", f"Link {property_id}.parent_ref")
        _require_property_endpoint(child, "event", f"Link {property_id}.child_ref")
        if parent[1] != owner_entity_ref:
            raise CWPackageSemanticError(f"Link {property_id} event_cause must be owned by the causing Function owner")
        return

    if link_type == "event_effect":
        _require_property_endpoint(parent, "event", f"Link {property_id}.parent_ref")
        _require_property_endpoint(child, "effect", f"Link {property_id}.child_ref")
        return

    if link_type == "effect_target":
        _require_property_endpoint(parent, "effect", f"Link {property_id}.parent_ref")
        if child[0] == "property" and child[2].get("property_type_ref") != "data":
            raise CWPackageSemanticError(f"Link {property_id}.child_ref Property target must be Data")
        if child[0] not in {"property", "entity"}:
            raise CWPackageSemanticError(f"Link {property_id}.child_ref must resolve to Data Property or Entity")
        return

    if link_type == "function_call":
        _require_property_endpoint(parent, "function", f"Link {property_id}.parent_ref")
        _require_property_endpoint(child, "function", f"Link {property_id}.child_ref")
        if parent[1] != child[1] or parent[1] != owner_entity_ref:
            raise CWPackageSemanticError(f"Link {property_id} function_call must remain inside one owning Entity")
        _resolve_local_list(
            properties_by_entity,
            owner_entity_ref,
            value.get("input_refs"),
            f"Link {property_id}.input_refs",
            property_type="data",
        )
        _resolve_local_list(
            properties_by_entity,
            owner_entity_ref,
            value.get("output_refs"),
            f"Link {property_id}.output_refs",
            property_type="data",
        )
        return

    if link_type == "event_dispatch":
        _require_property_endpoint(parent, "function", f"Link {property_id}.parent_ref")
        if parent[1] != owner_entity_ref:
            raise CWPackageSemanticError(f"Link {property_id} event_dispatch must be owned by dispatching Function owner")
        if child[0] != "entity":
            raise CWPackageSemanticError(f"Link {property_id}.child_ref must resolve to dispatch-domain Entity")
        domain_members = [
            prop for prop in child[2].get("properties", [])
            if isinstance(prop, dict) and prop.get("property_type_ref") == "members"
        ]
        if len(domain_members) != 1:
            raise CWPackageSemanticError(
                f"Link {property_id} dispatch-domain Entity must own exactly one members Property; found {len(domain_members)}"
            )
        return


def _validate_property(
    prop: dict[str, Any],
    *,
    owner_entity_ref: str,
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
    rules: dict[str, dict[str, Any]],
    dr: dict[str, Any],
) -> None:
    property_id = prop.get("id")
    prop_type = prop.get("property_type_ref")
    rule = _validate_rule_binding(prop, rules)
    value = _value(prop)

    if prop_type == "link":
        link_type = value.get("link_type_ref")
        if link_type in set(dr.get("forbidden_link_types", [])):
            raise CWPackageSemanticError(f"Property {property_id} uses forbidden Link type: {link_type}")
        if link_type not in set(dr.get("link_types", [])):
            raise CWPackageSemanticError(f"Property {property_id} Link type is not registered in package DR: {link_type}")
        if link_type != rule.get("link_type_ref"):
            raise CWPackageSemanticError(
                f"Property {property_id} link_type_ref {link_type!r} does not match Ruleset {rule.get('id')} {rule.get('link_type_ref')!r}"
            )
        _validate_link_semantics(
            owner_entity_ref=owner_entity_ref,
            property_id=str(property_id),
            value=value,
            rule=rule,
            entities=entities,
            properties_by_entity=properties_by_entity,
        )
        if "required_link_ref" in value and value.get("required_link_ref") is not None:
            required_owner, required = _resolve_scoped_property(
                entities,
                properties_by_entity,
                owner_entity_ref,
                value.get("required_link_ref"),
                f"Link {property_id}.required_link_ref",
                property_type="required_link",
            )
            self_endpoint = _value(required).get("self_endpoint")
            endpoint = value.get(self_endpoint) if self_endpoint in {"parent_ref", "child_ref"} else None
            endpoint_entity_ref = _endpoint_owner_entity_ref(
                entities,
                properties_by_entity,
                owner_entity_ref,
                endpoint,
                f"Link {property_id}.{self_endpoint}",
            )
            if required_owner != endpoint_entity_ref:
                raise CWPackageSemanticError(
                    f"Link {property_id}.required_link_ref owner must equal its declared self endpoint owner"
                )
        if link_type == "event_dispatch":
            _resolve_scoped_property(
                entities,
                properties_by_entity,
                owner_entity_ref,
                value.get("selector_ref"),
                f"Link {property_id}.selector_ref",
                property_type="data",
            )
        return

    if prop_type == "members":
        refs = value.get("member_refs")
        if not isinstance(refs, list):
            raise CWPackageSemanticError(f"Property {property_id}.member_refs must be an array")
        for position, ref in enumerate(refs):
            if isinstance(ref, dict):
                _resolve_property_address(
                    entities,
                    properties_by_entity,
                    ref,
                    f"Property {property_id}.member_refs[{position}]",
                )
            else:
                _resolve_entity(entities, ref, f"Property {property_id}.member_refs[{position}]")
        return

    if prop_type == "function":
        _resolve_local_list(properties_by_entity, owner_entity_ref, value.get("input_refs"), f"Property {property_id}.input_refs")
        _resolve_local_list(properties_by_entity, owner_entity_ref, value.get("output_refs"), f"Property {property_id}.output_refs")
        return

    if prop_type == "effect":
        _resolve_local_list(properties_by_entity, owner_entity_ref, value.get("input_refs"), f"Property {property_id}.input_refs")
        effect_type_ref = value.get("effect_type_ref")
        effect_types = {
            item.get("id"): item for item in dr.get("effect_types", [])
            if isinstance(item, dict) and isinstance(item.get("id"), str)
        }
        effect_type = effect_types.get(effect_type_ref)
        if effect_type is None:
            raise CWPackageSemanticError(f"Effect {property_id}.effect_type_ref is not registered: {effect_type_ref}")
        operations = effect_type.get("operation_values")
        if isinstance(operations, list):
            operation = value.get("operation")
            if operation not in operations:
                raise CWPackageSemanticError(f"Effect {property_id}.operation is not registered for {effect_type_ref}: {operation!r}")
        return

    if prop_type == "data":
        if value.get("schema_ref") is not None:
            _resolve_scoped_property(
                entities,
                properties_by_entity,
                owner_entity_ref,
                value.get("schema_ref"),
                f"Property {property_id}.schema_ref",
                property_type="schema",
            )
        return

    if prop_type == "schema":
        schema_type_ref = value.get("schema_type_ref")
        if schema_type_ref not in set(dr.get("schema_types", [])):
            raise CWPackageSemanticError(f"Schema {property_id}.schema_type_ref is not registered: {schema_type_ref}")
        _validate_schema_refs(
            entities,
            properties_by_entity,
            owner_entity_ref,
            value.get("definition"),
            f"Property {property_id}.definition",
        )
        return

    if prop_type == "required_link":
        link_type = value.get("link_type_ref")
        if link_type not in set(dr.get("link_types", [])):
            raise CWPackageSemanticError(f"Required Link {property_id} link_type_ref is not registered: {link_type}")
        self_endpoint = value.get("self_endpoint")
        if self_endpoint not in {"parent_ref", "child_ref"}:
            raise CWPackageSemanticError(f"Required Link {property_id}.self_endpoint must be parent_ref or child_ref")
        minimum = value.get("min")
        maximum = value.get("max")
        if not isinstance(minimum, int) or isinstance(minimum, bool) or minimum < 0:
            raise CWPackageSemanticError(f"Required Link {property_id}.min must be non-negative integer")
        if maximum is not None and (
            not isinstance(maximum, int) or isinstance(maximum, bool) or maximum < minimum
        ):
            raise CWPackageSemanticError(f"Required Link {property_id}.max must be integer >= min")
        return


def _required_ref_matches(value: Any, *, owner_entity_ref: str, property_id: str) -> bool:
    if isinstance(value, str):
        return value == property_id
    if isinstance(value, dict):
        return value.get("entity_ref") == owner_entity_ref and value.get("property_ref") == property_id
    return False


def _validate_required_link_cardinality(
    document: dict[str, Any],
    entities: dict[str, dict[str, Any]],
    properties_by_entity: dict[str, dict[str, dict[str, Any]]],
) -> None:
    links: list[tuple[str, dict[str, Any]]] = []
    required_links: list[tuple[str, dict[str, Any]]] = []
    for entity in document.get("entities", []):
        entity_ref = entity.get("id")
        for prop in entity.get("properties", []):
            if not isinstance(prop, dict):
                continue
            if prop.get("property_type_ref") == "link":
                links.append((entity_ref, prop))
            elif prop.get("property_type_ref") == "required_link":
                required_links.append((entity_ref, prop))

    for required_owner, required in required_links:
        property_id = required["id"]
        spec = _value(required)
        self_endpoint = spec["self_endpoint"]
        matching = []
        for link_owner, link in links:
            value = _value(link)
            if value.get("link_type_ref") != spec.get("link_type_ref"):
                continue
            try:
                endpoint_owner = _endpoint_owner_entity_ref(
                    entities,
                    properties_by_entity,
                    link_owner,
                    value.get(self_endpoint),
                    f"Link {link.get('id')}.{self_endpoint}",
                )
            except CWPackageSemanticError:
                continue
            if endpoint_owner != required_owner:
                continue
            if not _required_ref_matches(
                value.get("required_link_ref"),
                owner_entity_ref=required_owner,
                property_id=property_id,
            ):
                continue
            matching.append((link_owner, link))
        minimum = spec["min"]
        maximum = spec.get("max")
        if len(matching) < minimum:
            raise CWPackageSemanticError(
                f"Required Link {required_owner}/{property_id} requires at least {minimum} matching Links; found {len(matching)}"
            )
        if maximum is not None and len(matching) > maximum:
            raise CWPackageSemanticError(
                f"Required Link {required_owner}/{property_id} allows at most {maximum} matching Links; found {len(matching)}"
            )


def validate_package_semantics(document: dict[str, Any], dr: dict[str, Any]) -> None:
    """Evaluate package-local DR semantics with model-global Entity and owner-local Property identity."""
    rules = _rule_index(dr)
    entities, properties_by_entity = _model_index(document)
    for entity_ref, entity in entities.items():
        for prop in entity.get("properties", []):
            _validate_property(
                prop,
                owner_entity_ref=entity_ref,
                entities=entities,
                properties_by_entity=properties_by_entity,
                rules=rules,
                dr=dr,
            )
    _validate_required_link_cardinality(document, entities, properties_by_entity)
