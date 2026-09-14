// CW-native causal runtime adapter.
// Canonical truth remains in mounted CW projection records; this module derives only transient graph/runtime state.
import { registerService, service } from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { buildCausalGraph, causalEdgeSchedules } from './causal_semantics.js';

const state = {
  eventHitTargets: [],
  activeEventRef: null,
  graph: null,
  schedules: null,
};

function requireModel(model = null) {
  if (model) return model;
  const context = service('workspaceSources').activeProjectionContext();
  if (!context?.model) throw new Error('CW causal runtime requires an active mounted CW projection');
  return context.model;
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
function clear() {
  state.eventHitTargets.length = 0;
  state.activeEventRef = null;
  state.graph = null;
  state.schedules = null;
}
function clearFrameHitTargets() { state.eventHitTargets.length = 0; }

const CWCausalRuntime = Object.freeze({
  state,
  canonicalIndexForModel,
  canonicalLinksForModel,
  eventRefs,
  graphForEvent,
  schedulesForEvent,
  clear,
});

StructureRenderPipeline.addBeforeFrame('cw-causal-hit-target-reset', clearFrameHitTargets, 80);
registerService('causal', CWCausalRuntime);
export { CWCausalRuntime };
