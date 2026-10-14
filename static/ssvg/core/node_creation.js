// Generic live-semantic node-creation candidate resolver.
//
// Every node creation surface asks this resolver what is legal in the current
// document context. Node groups declare routes; this module applies current
// capacity, direction, relation and bind-point availability. Projection/editor
// code must not maintain independent candidate lists.

import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { NodeFlowCompatibility } from './node_flow_compatibility.js';

function finiteCapacity(value) {
  if (value == null || value === 'many') return Infinity;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Infinity;
}

function groupMap(grammar) {
  return new Map((grammar?.node_groups ?? []).map(group => [group.id, group]));
}

function definition(grammar, type) {
  return grammar?.item_types?.[type] ?? null;
}

function bindPoints(def) {
  return Array.isArray(def?.state_bind_points)
    ? def.state_bind_points.filter(point => point?.id)
    : [];
}

function relationLinks(document, relation) {
  return (document?.links ?? []).filter(link => link.link_type === relation);
}

function incidentCount(document, record, relation, direction) {
  if (!record?.id || !relation) return 0;
  return relationLinks(document, relation).filter(link =>
    direction === 'incoming'
      ? link.target_ref === record.id
      : link.source_ref === record.id
  ).length;
}

function pointUsage(document, record, relation, direction) {
  const usage = new Map();
  if (!record?.id) return usage;

  for (const link of relationLinks(document, relation)) {
    const matches = direction === 'incoming'
      ? link.target_ref === record.id
      : link.source_ref === record.id;
    if (!matches) continue;

    const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
    const pointRef = canonical?.property?.value?.properties?.bind_point_ref ?? null;
    if (!pointRef) continue;
    usage.set(pointRef, (usage.get(pointRef) ?? 0) + 1);
  }
  return usage;
}

function availableBindPoints(document, record, def, relation, direction) {
  const usage = pointUsage(document, record, relation, direction);
  return bindPoints(def).filter(point => {
    const max = finiteCapacity(point.max_bindings ?? 1);
    return (usage.get(point.id) ?? 0) < max;
  });
}

function flowOutputAvailable(document, source, def, relation) {
  const max = finiteCapacity(def?.flow?.max_outputs);
  if (max <= 0) return false;
  return incidentCount(document, source, relation, 'outgoing') < max;
}

function flowInputAvailable(def) {
  return finiteCapacity(def?.flow?.max_inputs) > 0;
}

function routeAllows(document, grammar, source, sourceDef, targetType, targetDef, route) {
  if (!sourceDef || !targetDef || targetDef.creatable === false) return false;

  const sourceDirection = route.direction === 'incoming' ? 'incoming' : 'outgoing';
  const targetDirection = sourceDirection === 'incoming' ? 'outgoing' : 'incoming';
  if (!NodeFlowCompatibility.accepts(grammar, source, route.relation, sourceDirection)) {
    return false;
  }
  if (!NodeFlowCompatibility.accepts(grammar, targetType, route.relation, targetDirection)) {
    return false;
  }

  if (
    route.requires_source_flow_output === true
    && !flowOutputAvailable(document, source, sourceDef, route.relation)
  ) {
    return false;
  }

  if (
    route.requires_target_flow_input === true
    && !flowInputAvailable(targetDef)
  ) {
    return false;
  }

  if (route.requires_source_bind_points === true) {
    const direction = route.direction === 'incoming' ? 'incoming' : 'outgoing';
    if (
      availableBindPoints(
        document,
        source,
        sourceDef,
        route.relation,
        direction,
      ).length === 0
    ) {
      return false;
    }
  }

  if (
    route.requires_target_bind_points === true
    && bindPoints(targetDef).length === 0
  ) {
    return false;
  }

  return true;
}

function candidateBindPoints(document, source, sourceDef, targetDef, route) {
  if (route.relation !== 'state_bind') return [];

  if (route.direction === 'incoming') {
    return availableBindPoints(
      document,
      source,
      sourceDef,
      route.relation,
      'incoming',
    );
  }

  // The target is a new node, so all declared target bind points are free.
  return bindPoints(targetDef);
}

function candidates(document, grammar, source) {
  if (!document || !grammar || !source) return [];
  const sourceDef = definition(grammar, source.item_type);
  const sourceGroupId = sourceDef?.node_group_ref ?? null;
  if (!sourceGroupId) return [];

  const groups = groupMap(grammar);
  const sourceGroup = groups.get(sourceGroupId);
  const routes = sourceGroup?.creation?.routes ?? [];
  const result = [];

  for (const route of routes) {
    const targetGroup = groups.get(route.target_group);
    if (!targetGroup) continue;

    for (const targetType of targetGroup.types ?? []) {
      const targetDef = definition(grammar, targetType);
      if (!routeAllows(document, grammar, source, sourceDef, targetType, targetDef, route)) continue;

      const points = candidateBindPoints(
        document,
        source,
        sourceDef,
        targetDef,
        route,
      );

      result.push(Object.freeze({
        type: targetType,
        label: targetDef?.defaults?.label ?? targetType,
        source_group: sourceGroupId,
        target_group: targetGroup.id,
        relation: route.relation,
        direction: route.direction ?? 'outgoing',
        bind_points: Object.freeze(points.map(point => Object.freeze({ ...point }))),
      }));
    }
  }

  return result;
}

function groupedCandidates(document, grammar, source) {
  const groups = groupMap(grammar);
  const byGroup = new Map();

  for (const candidate of candidates(document, grammar, source)) {
    if (!byGroup.has(candidate.target_group)) byGroup.set(candidate.target_group, []);
    byGroup.get(candidate.target_group).push(candidate);
  }

  return [...byGroup.entries()].map(([groupId, items]) => Object.freeze({
    id: groupId,
    label: groups.get(groupId)?.menu_label ?? groups.get(groupId)?.label ?? groupId,
    candidates: Object.freeze(items),
  }));
}

export const NodeCreation = Object.freeze({
  candidates,
  groupedCandidates,
});
