// CW-native causal runtime adapter.
// Canonical truth remains in mounted CW projection records; this module derives only transient graph/runtime state.
import { registerService, service, status } from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { project, viewProjection } from './scene_view.js';
import { buildCausalGraph, causalEdgeSchedules } from './causal_semantics.js';
import { entityRuntimeKey, endpointRuntimeKey, propertyRuntimeKey, relationRuntimeKey } from './cw_runtime_keys.js';

const state = {
  eventHitTargets: [],
  activeEventKey: null,
  activeSourceId: null,
  activeProjectionInstanceId: null,
  graph: null,
  schedules: null,
};

function sourceHost() { return service('workspaceSources'); }
function requireModel(model = null) {
  if (model) return model;
  const context = sourceHost().activeProjectionContext();
  if (!context?.model) throw new Error('CW causal runtime requires an active mounted CW projection');
  return context.model;
}
function modelForSource(sourceId) {
  const model = sourceHost().projections?.get(sourceId) || null;
  if (!model) throw new Error(`CW causal source is not mounted: ${sourceId}`);
  return model;
}
function canonicalIndexForModel(model = null) {
  const source = requireModel(model);
  const index = new Map();
  for (const node of source.nodes || []) {
    const entityRef = node?.canonical_ref;
    if (typeof entityRef !== 'string' || !entityRef) continue;
    const key = entityRuntimeKey(entityRef);
    index.set(key, { key, kind: 'entity', entityRef, owner: node, object: node });
  }
  for (const record of source.canonical_property_records || []) {
    const ownerRef = record?.owner_entity_ref;
    const propertyId = record?.property_id;
    if (typeof ownerRef !== 'string' || !ownerRef || typeof propertyId !== 'string' || !propertyId) continue;
    const key = propertyRuntimeKey(ownerRef, propertyId);
    if (index.has(key)) throw new Error(`duplicate owner-scoped causal Property key: ${ownerRef}/${propertyId}`);
    index.set(key, {
      key,
      kind: 'property',
      propertyType: record.property_type_ref,
      ownerRef,
      propertyId,
      object: record,
    });
  }
  return index;
}
function canonicalLinksForModel(model = null) {
  const source = requireModel(model);
  return (source.canonical_relation_records || []).map(record => ({
    property: {
      id: relationRuntimeKey(record),
      owner_entity_ref: record.property_owner_entity_ref,
      property_id: record.property_id,
      property_type_ref: record.property_type_ref,
      ruleset_ref: record.ruleset_ref,
      status: record.status,
    },
    value: {
      ...record.value,
      parent_ref: endpointRuntimeKey(record.parent_endpoint),
      child_ref: endpointRuntimeKey(record.child_endpoint),
    },
  }));
}
function eventKeys(model = null) {
  const index = canonicalIndexForModel(model);
  return [...index.values()]
    .filter(item => item.kind === 'property' && item.propertyType === 'event')
    .map(item => item.key)
    .sort();
}
function graphForEventKey(eventKey, maxDepth = 64, model = null) {
  const source = requireModel(model);
  const graph = buildCausalGraph(
    eventKey,
    maxDepth,
    canonicalIndexForModel(source),
    canonicalLinksForModel(source),
  );
  state.activeEventKey = eventKey;
  state.graph = graph;
  state.schedules = null;
  return graph;
}
function schedulesForEventKey(eventKey, maxDepth = 64, model = null) {
  const graph = graphForEventKey(eventKey, maxDepth, model);
  const playback = service('playback');
  const schedules = causalEdgeSchedules(graph, playback.timingMs());
  state.schedules = schedules;
  return schedules;
}
function targetScreenBounds(target, vp = viewProjection()) {
  const points = [];
  for (const x of [-target.halfWidth, target.halfWidth]) {
    for (const y of [-target.halfHeight, target.halfHeight]) {
      for (const z of [-target.depthHalf, target.depthHalf]) {
        const screen = project([
          target.center[0] + x,
          target.center[1] + y,
          target.center[2] + z,
        ], vp);
        if (screen) points.push(screen);
      }
    }
  }
  if (!points.length) return null;
  return {
    minX: Math.min(...points.map(item => item[0])),
    maxX: Math.max(...points.map(item => item[0])),
    minY: Math.min(...points.map(item => item[1])),
    maxY: Math.max(...points.map(item => item[1])),
    depth: Math.min(...points.map(item => item[2])),
  };
}
function pickEventAt(clientX, clientY) {
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const vp = viewProjection();
  let winner = null;
  let bestDepth = Infinity;
  for (const target of state.eventHitTargets) {
    const bounds = targetScreenBounds(target, vp);
    if (!bounds) continue;
    if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) continue;
    if (bounds.depth >= bestDepth) continue;
    winner = target;
    bestDepth = bounds.depth;
  }
  return winner;
}
function activateEvent(target) {
  if (!target?.owner_entity_ref || !target?.property_id || !target?.source_id) {
    throw new Error('CW Event activation requires owner Entity, local Event Property id and source_id');
  }
  const eventKey = target.runtime_key || propertyRuntimeKey(target.owner_entity_ref, target.property_id);
  const model = modelForSource(target.source_id);
  const schedules = schedulesForEventKey(eventKey, 64, model);
  state.activeSourceId = target.source_id;
  state.activeProjectionInstanceId = target.projection_instance_id || null;
  const playback = service('playback');
  playback.reset();
  playback.start();
  status(`Event playback · ${target.owner_entity_ref} / ${target.property_id} · ${state.graph.edges.length} causal edges`);
  return { graph: state.graph, schedules };
}
function clear() {
  state.eventHitTargets.length = 0;
  state.activeEventKey = null;
  state.activeSourceId = null;
  state.activeProjectionInstanceId = null;
  state.graph = null;
  state.schedules = null;
  service('playback', false)?.reset?.();
}
function clearFrameHitTargets() { state.eventHitTargets.length = 0; }

const CWCausalRuntime = Object.freeze({
  state,
  canonicalIndexForModel,
  canonicalLinksForModel,
  eventKeys,
  graphForEventKey,
  schedulesForEventKey,
  targetScreenBounds,
  pickEventAt,
  activateEvent,
  clear,
});

StructureRenderPipeline.addBeforeFrame('cw-causal-hit-target-reset', clearFrameHitTargets, 80);
registerService('causal', CWCausalRuntime);
export { CWCausalRuntime };
