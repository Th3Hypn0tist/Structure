import { SemanticCommands } from './semantic_commands.js';
import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { RuntimeState } from './runtime_state.js';

function maxValue(value) {
  if (value == null || value === 'many') return Infinity;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Infinity;
}

function topology(document, grammar, record) {
  const linkType = SemanticCommands.graphLinkType(grammar);
  const links = document.links.filter(link =>
    link.projection_ref === record.projection_ref
    && link.link_type === linkType
  );
  return {
    incoming: links.filter(link => link.target_ref === record.id),
    outgoing: links.filter(link => link.source_ref === record.id),
  };
}

function collectStateRefs(expression, result = []) {
  if (!expression || typeof expression !== 'object') return result;
  if (expression.state_ref?.entity_ref && expression.state_ref?.property_ref) {
    result.push({
      entity_ref: expression.state_ref.entity_ref,
      property_ref: expression.state_ref.property_ref,
    });
  }
  if (expression.left) collectStateRefs(expression.left, result);
  if (expression.right) collectStateRefs(expression.right, result);
  if (expression.arg) collectStateRefs(expression.arg, result);
  for (const arg of expression.args ?? []) collectStateRefs(arg, result);
  return result;
}

function nodeFlowTypeDiagnostics(document, grammar, record) {
  const diagnostics = [];
  const definition = grammar?.item_types?.[record?.item_type] ?? null;
  const contract = definition?.node_flow_type ?? null;
  if (!contract) return diagnostics;

  const managed = new Set(grammar?.graph?.managed_node_flow_link_types ?? ['flow', 'state_bind']);
  const links = document.links.filter(link =>
    link.projection_ref === record.projection_ref
    && managed.has(link.link_type)
    && (link.source_ref === record.id || link.target_ref === record.id)
  );

  for (const link of links) {
    const direction = link.source_ref === record.id ? 'outgoing' : 'incoming';
    const accepted = (contract.accepts ?? []).some(rule =>
      rule?.link_type_ref === link.link_type
      && (rule.direction === direction || rule.direction === 'both')
    );
    if (!accepted) {
      diagnostics.push(
        `NODE_FLOW_TYPE_MISMATCH: ${contract.type_ref ?? record.item_type} does not accept ${direction} ${link.link_type}`,
      );
    }
  }
  return diagnostics;
}

function cardinalityDiagnostics(profile, incomingCount, outgoingCount) {
  const diagnostics = [];
  const flow = profile.flow ?? {};
  const minInputs = Number(flow.min_inputs ?? 0);
  const minOutputs = Number(flow.min_outputs ?? 0);
  const maxInputs = maxValue(flow.max_inputs);
  const maxOutputs = maxValue(flow.max_outputs);

  if (incomingCount < minInputs) diagnostics.push(`needs at least ${minInputs} Flow input(s)`);
  if (incomingCount > maxInputs) diagnostics.push(`allows at most ${maxInputs} Flow input(s)`);
  if (outgoingCount < minOutputs) diagnostics.push(`needs at least ${minOutputs} Flow output(s)`);
  if (outgoingCount > maxOutputs) diagnostics.push(`allows at most ${maxOutputs} Flow output(s)`);
  return diagnostics;
}

function decisionDiagnostics(document, outgoing) {
  const diagnostics = [];
  const names = new Set();
  let defaults = 0;

  for (const link of outgoing) {
    const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
    const properties = canonical?.property?.value?.properties ?? {};
    const name = String(properties.branch_name ?? '').trim();
    if (!name) diagnostics.push(`branch ${link.id} is missing a name`);
    else if (names.has(name)) diagnostics.push(`duplicate branch name: ${name}`);
    else names.add(name);

    const condition = properties.condition ?? null;
    if (!condition) {
      diagnostics.push(`branch ${name || link.id} is missing a predicate or ELSE`);
      continue;
    }
    if (condition.default === true) {
      defaults += 1;
      continue;
    }

    for (const ref of collectStateRefs(condition)) {
      const property = document.cw?.entities
        ?.find(entity => entity.id === ref.entity_ref)
        ?.properties?.find(candidate => candidate.id === ref.property_ref) ?? null;
      if (!property) {
        diagnostics.push(`unresolved state_ref ${ref.entity_ref}/${ref.property_ref}`);
      } else if (!RuntimeState.has(document, ref.entity_ref, ref.property_ref)) {
        diagnostics.push(`VALUE unavailable for ${ref.entity_ref}/${ref.property_ref}`);
      }
    }
  }

  if (defaults > 1) diagnostics.push('Decision has more than one ELSE/default branch');
  return diagnostics;
}

function evaluateNode(document, grammar, record) {
  const diagnostics = [];
  const definition = grammar?.item_types?.[record?.item_type] ?? null;
  if (!definition) {
    return { ready: false, status: 'incomplete', diagnostics: ['unknown node type'] };
  }

  diagnostics.push(...nodeFlowTypeDiagnostics(document, grammar, record));

  if (definition.node_class === 'state') {
    const bindings = document.links.filter(link =>
      link.source_ref === record.id
      && link.link_type === SemanticCommands.stateLinkType(grammar)
    );
    if (!bindings.length) diagnostics.push('state source has no StateBind');
    for (const link of bindings) {
      const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
      const target = canonical?.property?.value?.child_ref ?? null;
      if (
        !target
        || typeof target !== 'object'
        || !target.entity_ref
        || !target.property_ref
      ) {
        diagnostics.push(`StateBind ${link.id} has no exact Schema Property target`);
      }
    }
    return {
      ready: diagnostics.length === 0,
      status: diagnostics.length ? 'incomplete' : 'ready',
      diagnostics,
    };
  }

  const profile = SemanticCommands.graphProfile(grammar, record);
  const { incoming, outgoing } = topology(document, grammar, record);
  diagnostics.push(...cardinalityDiagnostics(profile, incoming.length, outgoing.length));

  const behavior = profile.behavior ?? 'general';
  if (behavior === 'general') diagnostics.push('General is a drawing placeholder');
  if (behavior === 'process' && !String(record.data?.process?.operation ?? '').trim()) {
    diagnostics.push('Process operation is missing');
  }
  if (behavior === 'decision') {
    diagnostics.push(...decisionDiagnostics(document, outgoing));
  }
  if (behavior === 'delay') {
    const duration = Number(record.data?.delay?.duration);
    if (!Number.isFinite(duration) || duration < 0) diagnostics.push('Delay duration is invalid');
  }
  if (behavior === 'input' && !String(record.data?.io?.name ?? '').trim()) {
    diagnostics.push('Input binding/name is missing');
  }
  if (behavior === 'output' && !String(record.data?.io?.name ?? '').trim()) {
    diagnostics.push('Output binding/name is missing');
  }
  if (behavior === 'subprocess' && !String(record.data?.subprocess?.target_ref ?? '').trim()) {
    diagnostics.push('Subprocess target_ref is missing');
  }

  return {
    ready: diagnostics.length === 0,
    status: diagnostics.length ? 'incomplete' : 'ready',
    diagnostics,
  };
}

export const FlowReadiness = Object.freeze({
  collectStateRefs,
  cardinalityDiagnostics,
  decisionDiagnostics,
  nodeFlowTypeDiagnostics,
  evaluateNode,
});
