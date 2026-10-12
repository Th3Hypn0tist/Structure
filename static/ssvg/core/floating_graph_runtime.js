// FloatingGraph runtime traversal foundation.
//
// This module deliberately owns no animation styling or timing. It consumes the
// same explicit topology Links used by editing/navigation and exposes behavior
// gates suitable for simulation or visual token playback.

import { SemanticCommands } from './semantic_commands.js';
import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { RuntimeState } from './runtime_state.js';

function createState() {
  return {
    joins: {},
    sequence: 0,
  };
}

function createToken(metadata = {}) {
  // Control token only. Mutable domain/runtime state never lives on the token.
  return metadata && typeof metadata === 'object' && !Array.isArray(metadata)
    ? structuredClone(metadata)
    : {};
}

function topologyLinks(document, projection, grammar) {
  const linkType = SemanticCommands.graphLinkType(grammar);
  return document.links
    .filter(link => link.projection_ref === projection.id && link.link_type === linkType)
    .sort((a, b) =>
      Number(a.order ?? 0) - Number(b.order ?? 0)
      || String(a.id).localeCompare(String(b.id))
    );
}

function incomingLinks(document, projection, grammar, nodeRef) {
  return topologyLinks(document, projection, grammar)
    .filter(link => link.target_ref === nodeRef);
}

function outgoingLinks(document, projection, grammar, nodeRef) {
  return topologyLinks(document, projection, grammar)
    .filter(link => link.source_ref === nodeRef);
}

function stateLinks(document, projection, grammar) {
  void projection;
  const linkType = SemanticCommands.stateLinkType(grammar);
  return document.links
    .filter(link => link.link_type === linkType)
    .sort((a, b) =>
      Number(a.order ?? 0) - Number(b.order ?? 0)
      || String(a.id).localeCompare(String(b.id))
    );
}

function outgoingStateLinks(document, projection, grammar, nodeRef) {
  return stateLinks(document, projection, grammar)
    .filter(link => link.source_ref === nodeRef);
}

function stateBindTargetAddress(document, link) {
  const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
  const target = canonical?.property?.value?.child_ref ?? null;
  if (
    !target
    || typeof target !== 'object'
    || Array.isArray(target)
    || typeof target.entity_ref !== 'string'
    || typeof target.property_ref !== 'string'
  ) {
    throw new Error(`StateBind target is not an exact Schema Property: ${link.id}`);
  }
  return {
    entity_ref: target.entity_ref,
    property_ref: target.property_ref,
  };
}

function applyStateSource(document, projection, grammar, record) {
  const value = sourceValue(record);
  const bindings = outgoingStateLinks(document, projection, grammar, record.id);
  const writes = [];
  for (const link of bindings) {
    const address = stateBindTargetAddress(document, link);
    RuntimeState.set(document, address.entity_ref, address.property_ref, value);
    writes.push({
      link_ref: link.id,
      address,
      value: structuredClone(value),
    });
  }
  return writes;
}


function nextFromLinks(links, token = null) {
  return links.map(link => ({
    link_ref: link.id,
    node_ref: link.target_ref,
    ...(token ? { token: structuredClone(token) } : {}),
  }));
}

function coerceStateSourceValue(value, valueType = null) {
  const type = String(valueType ?? '').trim().toLowerCase();
  if (!type || type === 'string') return value == null ? '' : String(value);
  if (type === 'number') {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) throw new Error(`state source value must be numeric: ${value}`);
    return parsed;
  }
  if (type === 'boolean') {
    if (typeof value === 'boolean') return value;
    const normalized = String(value ?? '').trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
    throw new Error(`state source value must be boolean: ${value}`);
  }
  return structuredClone(value);
}

function sourceValue(record) {
  const source = record?.data?.source ?? {};
  if (source.mode === 'constant') return structuredClone(source.values ?? []);
  if (source.mode === 'toggle') {
    const raw = source.current === true ? source.on_value : source.off_value;
    return coerceStateSourceValue(raw, source.value_type);
  }
  if (source.mode === 'slider') return Number(source.value ?? 0);
  return coerceStateSourceValue(source.value ?? null, source.value_type);
}

function decisionOperandValue(document, operand) {
  if (Object.prototype.hasOwnProperty.call(operand ?? {}, 'literal')) {
    return structuredClone(operand.literal);
  }
  if (operand?.state_ref) {
    const { entity_ref: entityRef, property_ref: propertyRef } = operand.state_ref;
    if (!RuntimeState.has(document, entityRef, propertyRef)) {
      throw new Error(`Decision state_ref VALUE unavailable: ${entityRef}/${propertyRef}`);
    }
    return RuntimeState.get(document, entityRef, propertyRef);
  }
  if (operand?.op) return evaluateCondition(document, operand);
  throw new Error('invalid Decision predicate operand');
}

function evaluateCondition(document, condition) {
  if (!condition || condition.default === true) return false;
  const op = condition.op;
  if (op === 'and') return condition.args.every(arg => evaluateCondition(document, arg));
  if (op === 'or') return condition.args.some(arg => evaluateCondition(document, arg));
  if (op === 'not') return !evaluateCondition(document, condition.arg);

  const left = decisionOperandValue(document, condition.left);
  const right = decisionOperandValue(document, condition.right);
  switch (op) {
    case 'eq': return left === right;
    case 'neq': return left !== right;
    case 'gt': return left > right;
    case 'gte': return left >= right;
    case 'lt': return left < right;
    case 'lte': return left <= right;
    default: throw new Error(`unsupported decision operator: ${op}`);
  }
}

function branchProperties(document, link) {
  const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
  return canonical?.property?.value?.properties ?? {};
}

function selectDecisionLink(document, outgoing) {
  const configured = outgoing.map(link => ({
    link,
    properties: branchProperties(document, link),
  }));
  const predicates = configured.filter(entry =>
    entry.properties.condition && entry.properties.condition.default !== true
  );
  const matches = predicates.filter(entry =>
    evaluateCondition(document, entry.properties.condition)
  );
  if (matches.length > 1) {
    throw new Error('decision predicates are ambiguous: more than one branch matched');
  }
  if (matches.length === 1) return matches[0].link;

  const defaults = configured.filter(entry => entry.properties.condition?.default === true);
  if (defaults.length > 1) throw new Error('decision has more than one default branch');
  return defaults[0]?.link ?? null;
}

function arrive(
  document,
  projection,
  grammar,
  state,
  nodeRef,
  {
    via_link_ref = null,
    select_link_ref = null,
    resume = false,
    token = null,
  } = {},
) {
  const record = document.items.find(item => item.id === nodeRef);
  if (!record || record.projection_ref !== projection.id) {
    throw new Error(`FloatingGraph runtime node not found: ${nodeRef}`);
  }

  const profile = SemanticCommands.graphProfile(grammar, record);
  const behavior = profile.behavior ?? 'general';
  const incoming = incomingLinks(document, projection, grammar, nodeRef);
  const outgoing = outgoingLinks(document, projection, grammar, nodeRef);
  let activeToken = token ? structuredClone(token) : null;

  if (behavior === 'state_source') {
    const writes = applyStateSource(document, projection, grammar, record);
    return {
      status: writes.length ? 'state_written' : 'state_unbound',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      state_writes: writes,
      next: [],
    };
  }

  if (behavior === 'start') {
    if (outgoing.length !== 1) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks(outgoing, activeToken),
    };
  }

  if (behavior === 'end' || behavior === 'terminal') {
    return {
      status: 'terminal',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: [],
    };
  }

  if (behavior === 'general') {
    return {
      status: 'not_ready',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      reason: 'general_placeholder',
      next: [],
    };
  }

  if (behavior === 'fork') {
    if (incoming.length < 1 || outgoing.length < 2) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks(outgoing, activeToken),
    };
  }

  if (behavior === 'merge') {
    if (incoming.length < 2 || outgoing.length !== 1) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    if (via_link_ref != null && !incoming.some(link => link.id === via_link_ref)) {
      throw new Error(`MERGE arrival link does not target ${nodeRef}: ${via_link_ref}`);
    }
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks(outgoing, activeToken),
    };
  }

  if (behavior === 'join') {
    if (incoming.length < 2 || outgoing.length !== 1) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    const key = String(nodeRef);
    const arrived = new Set(state.joins[key] ?? []);
    if (via_link_ref != null) {
      if (!incoming.some(link => link.id === via_link_ref)) {
        throw new Error(`JOIN arrival link does not target ${nodeRef}: ${via_link_ref}`);
      }
      arrived.add(via_link_ref);
    }
    state.joins[key] = [...arrived];

    const required = new Set(incoming.map(link => link.id));
    const ready = [...required].every(ref => arrived.has(ref));
    if (!ready) {
      return {
        status: 'waiting_join',
        node_ref: nodeRef,
        behavior,
        arrived: arrived.size,
        required: required.size,
        token: activeToken,
        next: [],
      };
    }

    delete state.joins[key];
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks(outgoing, activeToken),
    };
  }

  if (behavior === 'decision' || behavior === 'select') {
    if (outgoing.length === 0) {
      return { status: 'terminal', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    const automatic = selectDecisionLink(document, outgoing);
    if (automatic) {
      return {
        status: 'advanced',
        node_ref: nodeRef,
        behavior,
        token: activeToken,
        next: nextFromLinks([automatic], activeToken),
      };
    }

    // Backward-compatible/manual fallback for old unconfigured Decision nodes.
    if (outgoing.length === 1) {
      return { status: 'advanced', node_ref: nodeRef, behavior, token: activeToken, next: nextFromLinks(outgoing, activeToken) };
    }
    if (!select_link_ref) {
      return {
        status: 'waiting_select',
        node_ref: nodeRef,
        behavior,
        token: activeToken,
        choices: outgoing.map(link => link.id),
        next: [],
      };
    }
    const selected = outgoing.find(link => link.id === select_link_ref);
    if (!selected) throw new Error(`selected flow does not leave ${nodeRef}: ${select_link_ref}`);
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks([selected], activeToken),
    };
  }

  if (behavior === 'delay') {
    if (incoming.length !== 1 || outgoing.length !== 1) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    if (!resume) {
      return {
        status: 'waiting_delay',
        node_ref: nodeRef,
        behavior,
        token: activeToken,
        duration: Number(record.data?.delay?.duration ?? 0),
        unit: record.data?.delay?.unit ?? 's',
        next: [],
      };
    }
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks(outgoing, activeToken),
    };
  }

  if (['process', 'input', 'output', 'subprocess'].includes(behavior)) {
    if (incoming.length !== 1 || outgoing.length !== 1) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, next: [] };
    }
    if (behavior === 'process' && !String(record.data?.process?.operation ?? '').trim()) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, reason: 'missing_operation', next: [] };
    }
    if (behavior === 'input' && !String(record.data?.io?.name ?? '').trim()) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, reason: 'missing_input_binding', next: [] };
    }
    if (behavior === 'output' && !String(record.data?.io?.name ?? '').trim()) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, reason: 'missing_output_binding', next: [] };
    }
    if (behavior === 'subprocess' && !String(record.data?.subprocess?.target_ref ?? '').trim()) {
      return { status: 'not_ready', node_ref: nodeRef, behavior, token: activeToken, reason: 'missing_subprocess_target', next: [] };
    }
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      simulated: true,
      production_side_effects: false,
      next: nextFromLinks(outgoing, activeToken),
    };
  }

  return {
    status: 'not_ready',
    node_ref: nodeRef,
    behavior,
    token: activeToken,
    reason: 'unsupported_execution_semantics',
    next: [],
  };
}

export const FloatingGraphRuntime = Object.freeze({
  createState,
  createToken,
  coerceStateSourceValue,
  sourceValue,
  stateBindTargetAddress,
  applyStateSource,
  evaluateCondition,
  topologyLinks,
  stateLinks,
  outgoingStateLinks,
  incomingLinks,
  outgoingLinks,
  arrive,
});
