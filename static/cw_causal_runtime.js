// CW-native causal runtime adapter.
// Canonical truth remains in mounted CW projection records; this module derives only transient graph/runtime state.
import { registerService, service, status } from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { project, viewProjection } from './scene_view.js';
import { buildCausalGraph, causalEdgeSchedules } from './causal_semantics.js';

const state = {
  eventHitTargets: [],
  activeEventRef: null,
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
    const ref = node?.canonical_ref;
    if (typeof ref !== 'string' || !ref) continue;
    index.set(ref, { ref, kind: 'entity', owner: node, object: node });
  }
  for (const record of source.canonical_property_records || []) {
    const ref = record?.property_ref;
    if (typeof ref !== 'string' || !ref) continue;
    if (index.has(ref)) throw new Error(`canonical causal identity collision: ${ref}`);
    index.set(ref, {
      ref,
      kind: 'property',
      propertyType: record.property_type_ref,
      ownerRef: record.owner_entity_ref,
      object: record,
    });
  }
  return index;
}
function canonicalLinksForModel(model = null) {
  const source = requireModel(model);
  return (source.canonical_relation_records || []).map(record => ({
    property: {
      id: record.property_id,
      property_type_ref: record.property_type_ref,
      ruleset_ref: record.ruleset_ref,
      status: record.status,
    },
    value: record.value,
  }));
}
function eventRefs(model = null) {
  const index = canonicalIndexForModel(model);
  return [...index.values()]
    .filter(item => item.kind === 'property' && item.propertyType === 'event')
    .map(item => item.ref)
    .sort();
}
function graphForEvent(eventRef, maxDepth = 64, model = null) {
  const source = requireModel(model);
  const graph = buildCausalGraph(
    eventRef,
    maxDepth,
    canonicalIndexForModel(source),
    canonicalLinksForModel(source),
  );
  state.activeEventRef = eventRef;
  state.graph = graph;
  state.schedules = null;
  return graph;
}
function schedulesForEvent(eventRef, maxDepth = 64, model = null) {
  const graph = graphForEvent(eventRef, maxDepth, model);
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
function activateEvent(targetOrRef, sourceId = null, projectionInstanceId = null) {
  const target = typeof targetOrRef === 'string'
    ? { ref: targetOrRef, source_id: sourceId, projection_instance_id: projectionInstanceId }
    : targetOrRef;
  if (!target?.ref || !target?.source_id) throw new Error('CW Event activation requires Event ref and source_id');
  const model = modelForSource(target.source_id);
  const schedules = schedulesForEvent(target.ref, 64, model);
  state.activeSourceId = target.source_id;
  state.activeProjectionInstanceId = target.projection_instance_id || null;
  const playback = service('playback');
  playback.reset();
  playback.start();
  status(`Event playback · ${target.ref} · ${state.graph.edges.length} causal edges`);
  return { graph: state.graph, schedules };
}
function clear() {
  state.eventHitTargets.length = 0;
  state.activeEventRef = null;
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
  eventRefs,
  graphForEvent,
  schedulesForEvent,
  targetScreenBounds,
  pickEventAt,
  activateEvent,
  clear,
});

StructureRenderPipeline.addBeforeFrame('cw-causal-hit-target-reset', clearFrameHitTargets, 80);
registerService('causal', CWCausalRuntime);
export { CWCausalRuntime };
