// FloatingGraph runtime traversal foundation.
//
// This module deliberately owns no animation styling or timing. It consumes the
// same explicit topology Links used by editing/navigation and exposes behavior
// gates suitable for simulation or visual token playback.

import { SemanticCommands } from './semantic_commands.js';
import { CanonicalLinkAdapter } from './canonical_link_adapter.js';

function createState() {
  return {
    joins: {},
    sequence: 0,
  };
}

function createToken(value = null) {
  return { state: structuredClone(value) };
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
  const linkType = SemanticCommands.stateLinkType(grammar);
  return document.links
    .filter(link => link.projection_ref === projection.id && link.link_type === linkType)
    .sort((a, b) =>
      Number(a.order ?? 0) - Number(b.order ?? 0)
      || String(a.id).localeCompare(String(b.id))
    );
}

function outgoingStateLinks(document, projection, grammar, nodeRef) {
  return stateLinks(document, projection, grammar)
    .filter(link => link.source_ref === nodeRef);
}


function nextFromLinks(links, token = null) {
  return links.map(link => ({
    link_ref: link.id,
    node_ref: link.target_ref,
    ...(token ? { token: structuredClone(token) } : {}),
  }));
}

function sourceValue(record) {
  const source = record?.data?.source ?? {};
  if (source.mode === 'constant') return structuredClone(source.values ?? []);
  if (source.mode === 'toggle') return source.current === true ? source.on_value : source.off_value;
  if (source.mode === 'slider') return Number(source.value ?? 0);
  return structuredClone(source.value ?? null);
}

function coerce(value, type) {
  if (type === 'number') return Number(value);
  if (type === 'boolean') return value === true || String(value).toLowerCase() === 'true' || Number(value) === 1;
  return String(value ?? '');
}

function evaluateCondition(stateValue, condition) {
  if (!condition || condition.default === true) return false;
  const type = condition.value_type ?? 'string';
  const left = coerce(stateValue, type);
  const right = coerce(condition.value, type);
  switch (condition.operator ?? 'eq') {
    case 'eq': return left === right;
    case 'neq': return left !== right;
    case 'gt': return left > right;
    case 'gte': return left >= right;
    case 'lt': return left < right;
    case 'lte': return left <= right;
    default: throw new Error(`unsupported decision operator: ${condition.operator}`);
  }
}

function branchCondition(document, link) {
  const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
  return canonical?.property?.value?.properties?.condition ?? null;
}

function selectDecisionLink(document, outgoing, token) {
  const configured = outgoing.map(link => ({ link, condition: branchCondition(document, link) }));
  if (!configured.some(entry => entry.condition)) return null;

  const stateValue = token?.state;
  const matches = configured.filter(entry =>
    entry.condition && entry.condition.default !== true && evaluateCondition(stateValue, entry.condition)
  );
  if (matches.length > 1) throw new Error('decision conditions are ambiguous: more than one branch matched');
  if (matches.length === 1) return matches[0].link;

  const defaults = configured.filter(entry => entry.condition?.default === true);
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
    activeToken = createToken(sourceValue(record));
    const stateOutgoing = outgoingStateLinks(document, projection, grammar, nodeRef);
    return {
      status: stateOutgoing.length ? 'advanced' : 'terminal',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: nextFromLinks(stateOutgoing, activeToken),
    };
  }

  if (behavior === 'join') {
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
    const ready = required.size > 0 && [...required].every(ref => arrived.has(ref));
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
    const automatic = selectDecisionLink(document, outgoing, activeToken);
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

  if (behavior === 'delay' && !resume) {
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

  if (behavior === 'terminal') {
    return {
      status: 'terminal',
      node_ref: nodeRef,
      behavior,
      token: activeToken,
      next: [],
    };
  }

  return {
    status: outgoing.length ? 'advanced' : 'terminal',
    node_ref: nodeRef,
    behavior,
    token: activeToken,
    next: nextFromLinks(outgoing, activeToken),
  };
}

export const FloatingGraphRuntime = Object.freeze({
  createState,
  createToken,
  sourceValue,
  evaluateCondition,
  topologyLinks,
  stateLinks,
  outgoingStateLinks,
  incomingLinks,
  outgoingLinks,
  arrive,
});
