// FloatingGraph runtime traversal foundation.
//
// This module deliberately owns no animation styling or timing. It consumes the
// same explicit topology Links used by editing/navigation and exposes behavior
// gates suitable for simulation or visual token playback.

import { SemanticCommands } from './semantic_commands.js';

function createState() {
  return {
    joins: {},
    sequence: 0,
  };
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

function nextFromLinks(links) {
  return links.map(link => ({
    link_ref: link.id,
    node_ref: link.target_ref,
  }));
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
        next: [],
      };
    }

    delete state.joins[key];
    return {
      status: 'advanced',
      node_ref: nodeRef,
      behavior,
      next: nextFromLinks(outgoing),
    };
  }

  if (behavior === 'select') {
    if (outgoing.length === 0) {
      return { status: 'terminal', node_ref: nodeRef, behavior, next: [] };
    }
    if (outgoing.length === 1) {
      return { status: 'advanced', node_ref: nodeRef, behavior, next: nextFromLinks(outgoing) };
    }
    if (!select_link_ref) {
      return {
        status: 'waiting_select',
        node_ref: nodeRef,
        behavior,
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
      next: nextFromLinks([selected]),
    };
  }

  if (behavior === 'delay' && !resume) {
    return {
      status: 'waiting_delay',
      node_ref: nodeRef,
      behavior,
      next: [],
    };
  }

  if (behavior === 'terminal') {
    return {
      status: 'terminal',
      node_ref: nodeRef,
      behavior,
      next: [],
    };
  }

  return {
    status: outgoing.length ? 'advanced' : 'terminal',
    node_ref: nodeRef,
    behavior,
    next: nextFromLinks(outgoing),
  };
}

export const FloatingGraphRuntime = Object.freeze({
  createState,
  topologyLinks,
  incomingLinks,
  outgoingLinks,
  arrive,
});
