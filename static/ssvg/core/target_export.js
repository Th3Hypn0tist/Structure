import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { FlowReadiness } from './flow_readiness.js';
import { RuntimeState } from './runtime_state.js';
import { ProjectionRegistry } from '../projections/index.js';

function diagnostic(code, message, extra = {}) {
  return {
    code,
    severity: 'error',
    message,
    ...extra,
  };
}

function canonicalLinkProperties(document) {
  const result = [];
  for (const entity of document.cw?.entities ?? []) {
    for (const property of entity.properties ?? []) {
      if (property.property_type_ref !== 'link') continue;
      result.push({
        owner_entity_ref: entity.id,
        property,
      });
    }
  }
  return result;
}

function schemaVariables(document) {
  const result = [];
  for (const entity of document.cw?.entities ?? []) {
    if (entity.entity_type_ref !== 'schema') continue;
    for (const property of entity.properties ?? []) {
      if (property.property_type_ref !== 'data') continue;
      const hasValue = RuntimeState.has(document, entity.id, property.id);
      result.push({
        source: {
          entity_ref: entity.id,
          property_ref: property.id,
        },
        logical_name: property.id,
        type_ref: property.value?.data_type_ref ?? null,
        has_initial_value: hasValue,
        ...(hasValue ? { initial_value: RuntimeState.get(document, entity.id, property.id) } : {}),
      });
    }
  }
  return result;
}

function stateBindings(document) {
  return canonicalLinkProperties(document)
    .filter(({ property }) => property.value?.link_type_ref === 'state_bind')
    .map(({ owner_entity_ref: ownerEntityRef, property }) => ({
      link_ref: property.id,
      canonical_owner_ref: ownerEntityRef,
      source_ref: structuredClone(property.value?.parent_ref ?? null),
      target_ref: structuredClone(property.value?.child_ref ?? null),
    }));
}

function flowBehaviors(document) {
  const result = new Set();
  for (const projection of document.projections ?? []) {
    if (projection.type !== 'flowchart') continue;
    const grammar = ProjectionRegistry.get(projection.type);
    for (const record of document.items.filter(item => item.projection_ref === projection.id)) {
      const definition = grammar?.item_types?.[record.item_type] ?? null;
      if (!definition || definition.node_class === 'state') continue;
      result.add(record.data?.behavior ?? definition.behavior ?? record.item_type);
    }
  }
  return [...result].sort();
}

function requiredCapabilities(document) {
  const result = new Set();
  const variables = schemaVariables(document);
  const bindings = stateBindings(document);

  if (variables.length) result.add('schema_variables');
  if (variables.some(variable => variable.has_initial_value)) result.add('runtime_value_initialization');
  if (bindings.length) result.add('state_bind');

  for (const behavior of flowBehaviors(document)) {
    result.add(`flow:${behavior}`);
    if (behavior === 'decision') result.add('decision_predicate_ast');
    if (behavior === 'fork') result.add('fork_all_outputs');
    if (behavior === 'join') result.add('join_all_inputs');
    if (behavior === 'merge') result.add('merge_any_input');
  }

  for (const { property } of canonicalLinkProperties(document)) {
    const type = property.value?.link_type_ref;
    if (!type || type === 'state_bind' || type === 'flow') continue;
    result.add(`link:${type}`);
  }

  return [...result].sort();
}

function semanticDiagnostics(document) {
  const diagnostics = [];

  for (const binding of stateBindings(document)) {
    const target = binding.target_ref;
    if (
      !target
      || typeof target !== 'object'
      || Array.isArray(target)
      || typeof target.entity_ref !== 'string'
      || typeof target.property_ref !== 'string'
    ) {
      diagnostics.push(diagnostic(
        'STATE_BIND_TARGET_NOT_EXACT_PROPERTY',
        `StateBind ${binding.link_ref} does not target an exact Schema Property address`,
        { link_ref: binding.link_ref },
      ));
      continue;
    }
    const property = document.cw?.entities
      ?.find(entity => entity.id === target.entity_ref)
      ?.properties?.find(candidate => candidate.id === target.property_ref) ?? null;
    if (!property) {
      diagnostics.push(diagnostic(
        'STATE_BIND_TARGET_UNRESOLVED',
        `StateBind ${binding.link_ref} target does not resolve: ${target.entity_ref}/${target.property_ref}`,
        { link_ref: binding.link_ref, target_ref: target },
      ));
    }
  }

  for (const key of Object.keys(RuntimeState.ensure(document))) {
    const address = RuntimeState.parseKey(key);
    if (!address) {
      diagnostics.push(diagnostic('RUNTIME_VALUE_KEY_INVALID', `Invalid runtime VALUE key: ${key}`));
      continue;
    }
    const property = document.cw?.entities
      ?.find(entity => entity.id === address.entity_ref)
      ?.properties?.find(candidate => candidate.id === address.property_ref) ?? null;
    if (!property) {
      diagnostics.push(diagnostic(
        'RUNTIME_VALUE_TARGET_UNRESOLVED',
        `Runtime VALUE target does not resolve: ${address.entity_ref}/${address.property_ref}`,
        { target_ref: address },
      ));
    }
  }

  for (const projection of document.projections ?? []) {
    if (projection.type !== 'flowchart') continue;
    const grammar = ProjectionRegistry.get(projection.type);
    for (const record of document.items.filter(item => item.projection_ref === projection.id)) {
      const readiness = FlowReadiness.evaluateNode(document, grammar, record);
      if (readiness.ready) continue;
      for (const item of readiness.diagnostics) {
        diagnostics.push(diagnostic(
          'FLOW_SEMANTICS_INCOMPLETE',
          `${record.label ?? record.id}: ${item}`,
          { record_ref: record.id },
        ));
      }
    }
  }

  return diagnostics;
}

function normalizeAdapter(adapter) {
  if (!adapter || typeof adapter !== 'object') throw new Error('target adapter must be an object');
  const id = String(adapter.id ?? '').trim();
  const version = String(adapter.version ?? '').trim();
  if (!id) throw new Error('target adapter id is required');
  if (!version) throw new Error('target adapter version is required');
  if (!Array.isArray(adapter.capabilities)) throw new Error('target adapter capabilities must be an array');
  if (typeof adapter.materialize !== 'function') throw new Error('target adapter materialize() is required');
  return Object.freeze({
    ...adapter,
    id,
    version,
    capabilities: Object.freeze([...new Set(adapter.capabilities.map(value => String(value)))]),
  });
}

export class TargetAdapterRegistry {
  constructor() {
    this.adapters = new Map();
  }

  register(adapter) {
    const normalized = normalizeAdapter(adapter);
    if (this.adapters.has(normalized.id)) {
      throw new Error(`target adapter already registered: ${normalized.id}`);
    }
    this.adapters.set(normalized.id, normalized);
    return normalized;
  }

  unregister(id) {
    return this.adapters.delete(String(id));
  }

  get(id) {
    return this.adapters.get(String(id)) ?? null;
  }

  list() {
    return [...this.adapters.values()].map(adapter => ({
      id: adapter.id,
      version: adapter.version,
      capabilities: [...adapter.capabilities],
    }));
  }

  readiness(document, targetId, targetConfiguration = {}) {
    const adapter = this.get(targetId);
    if (!adapter) {
      return {
        target_ref: String(targetId),
        semantic_ready: false,
        target_ready: false,
        required_capabilities: requiredCapabilities(document),
        diagnostics: [diagnostic('TARGET_ADAPTER_NOT_FOUND', `Target adapter not registered: ${targetId}`)],
      };
    }

    const semantics = semanticDiagnostics(document);
    const required = requiredCapabilities(document);
    const supported = new Set(adapter.capabilities);
    const targetDiagnostics = required
      .filter(capability => !supported.has(capability))
      .map(capability => diagnostic(
        'UNSUPPORTED_TARGET_CAPABILITY',
        `Target ${adapter.id} does not support required capability: ${capability}`,
        { capability },
      ));

    if (typeof adapter.validate === 'function') {
      const findings = adapter.validate({
        document,
        target_configuration: structuredClone(targetConfiguration),
        required_capabilities: [...required],
      }) ?? [];
      for (const finding of findings) {
        targetDiagnostics.push({
          severity: 'error',
          ...structuredClone(finding),
        });
      }
    }

    const semanticReady = semantics.length === 0;
    const targetReady = semanticReady && targetDiagnostics.length === 0;
    return {
      target_ref: adapter.id,
      target_version: adapter.version,
      semantic_ready: semanticReady,
      target_ready: targetReady,
      required_capabilities: required,
      supported_capabilities: [...adapter.capabilities],
      diagnostics: [...semantics, ...targetDiagnostics],
    };
  }

  materialize(document, targetId, targetConfiguration = {}) {
    const adapter = this.get(targetId);
    if (!adapter) throw new Error(`Target adapter not registered: ${targetId}`);
    const readiness = this.readiness(document, targetId, targetConfiguration);
    if (!readiness.target_ready) {
      const error = new Error(`Target export not ready: ${targetId}`);
      error.code = 'TARGET_EXPORT_NOT_READY';
      error.readiness = readiness;
      throw error;
    }

    const canonicalBefore = structuredClone(document.cw);
    const variables = schemaVariables(document);
    const bindings = stateBindings(document);
    const result = adapter.materialize({
      canonical_design: structuredClone(document.cw),
      variables: structuredClone(variables),
      state_bindings: structuredClone(bindings),
      target_configuration: structuredClone(targetConfiguration),
      provenance: {
        target_adapter: {
          id: adapter.id,
          version: adapter.version,
        },
      },
    });

    if (JSON.stringify(document.cw) !== JSON.stringify(canonicalBefore)) {
      throw new Error('target adapter mutated canonical CW during materialization');
    }
    const artifacts = Array.isArray(result?.artifacts) ? result.artifacts : [];
    if (!artifacts.length) throw new Error('target adapter produced no artifacts');

    return {
      target_ref: adapter.id,
      target_version: adapter.version,
      semantic_ready: true,
      target_ready: true,
      diagnostics: [],
      artifacts: structuredClone(artifacts),
      provenance: {
        target_adapter: {
          id: adapter.id,
          version: adapter.version,
        },
        generated_artifact_canonical: false,
        generated_artifact_rebuildable: true,
        export_executes_target: false,
      },
    };
  }
}

export const TargetExport = Object.freeze({
  canonicalLinkProperties,
  schemaVariables,
  stateBindings,
  flowBehaviors,
  requiredCapabilities,
  semanticDiagnostics,
});
