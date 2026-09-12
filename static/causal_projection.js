// Canonical causal scene projection.
// All represented objects are world-space 3D; DOM is application chrome only.
import {
  Vec3 as V, state, $, status, assertWorkspace, viewSettings, linkSettings,
  canonicalIndex, linkProperties, registerService, setSelection, service,
} from './structure_runtime.js';
import {
  canvas, drawBox, drawLine, drawSceneText3D, drawBillboardText3D, sceneWorldBoxScreenBounds,
} from './scene_view.js';
import { inspect, updateButtons } from './ui_controller.js';
import { nodeMasterSize, nodeHalfSize } from './structure_runtime.js';
import { propertyDisplayName } from './entity_editor.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { StructurePlayback } from './playback_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { ProjectionLanguage } from './projection_language.js';
import { buildCausalGraph as buildSemanticGraph, causalEdgeSchedules as scheduleSemanticGraph } from './causal_semantics.js';

const CAUSAL_LINK_TYPES = new Set(['event_read', 'event_input', 'event_output', 'event_effect', 'event_cause', 'event_condition', 'effect_target']);
const EVENT_TRACE_COLORS = Object.freeze([
  [.98, .34, .20], [.20, .66, 1.00], [.80, .38, 1.00],
  [.18, .88, .58], [1.00, .70, .18], [.22, .88, .92],
]);
const SCENE_COLORS = Object.freeze({
  causal: [.30, .12, .10], causalFlow: [.66, .24, .18],
});

const causalProjection = {
  rootEventRef: null,
  maxDepth: 8,
  graph: null,
  playbackStartedAt: 0,
  eventHitTargets: [],
  propertyHitTargets: [],
  routePhases: new Map(),
  currentEvents: [],
  nextTraceId: 1,
  routesVisible: true,
};

function mountedProjectionOwnsEventRoutes() {
  const host = service('workspaceSources', false);
  return Boolean(host?.sourceScenes?.().length);
}
function propertyPanelSettings() { return viewSettings(); }
function propertyPanelCollapsed(ownerId) {
  return propertyPanelSettings().show_all_props ? false : Boolean(propertyPanelSettings().property_panel_collapsed[ownerId]);
}
function setPropertyPanelCollapsed(ownerId, collapsed) {
  const states = propertyPanelSettings().property_panel_collapsed;
  if (collapsed) states[ownerId] = true;
  else delete states[ownerId];
}
function bindPropertyPanelControls() {
  $('#propertyPanelSize').addEventListener('input', event => {
    propertyPanelSettings().property_panel_size = Number(event.target.value);
    syncPropertyPanelControls();
  });
  $('#showAllProps').addEventListener('click', () => {
    propertyPanelSettings().show_all_props = !propertyPanelSettings().show_all_props;
    syncPropertyPanelControls();
  });
}
function syncPropertyPanelControls() {
  if (!state.workspace) return;
  const settings = propertyPanelSettings();
  $('#propertyPanelSize').value = String(settings.property_panel_size);
  $('#propertyPanelSizeValue').textContent = `${Number(settings.property_panel_size).toFixed(2)}×`;
  $('#showAllProps').classList.toggle('active', settings.show_all_props);
  $('#showAllProps').setAttribute('aria-pressed', settings.show_all_props ? 'true' : 'false');
}

function canonicalLinks() {
  return linkProperties().map(({ owner, property }) => ({ owner, property, value: property.value }));
}
function buildCausalGraph(rootRef, maxDepth = causalProjection.maxDepth) {
  return buildSemanticGraph(rootRef, maxDepth, canonicalIndex(), canonicalLinks());
}
function causalEdgeSchedules(graph) { return scheduleSemanticGraph(graph, StructurePlayback.timingMs()); }
function displayName(item) { return item.kind === 'entity' ? item.owner.name : propertyDisplayName(item.object, item.owner); }
function projectionNode(entity) {
  return { id: entity.id, projection_id: entity.id, position: entity.position, half_size: ProjectionLanguage.nodeHalfScale() };
}

function propertyGroups(index) {
  const groups = new Map();
  for (const item of index.values()) {
    if (item.kind !== 'property' || ['link', 'event', 'function'].includes(item.propertyType)) continue;
    if (!groups.has(item.owner.id)) groups.set(item.owner.id, []);
    groups.get(item.owner.id).push({ ref: item.ref, item });
  }
  const order = { effect: 0, data: 1, type: 2, mount: 3 };
  for (const items of groups.values()) items.sort((left, right) => {
    const delta = (order[left.item.propertyType] ?? 100) - (order[right.item.propertyType] ?? 100);
    return delta || displayName(left.item).localeCompare(displayName(right.item));
  });
  return groups;
}
function functionGroups(index) {
  const groups = new Map();
  for (const item of index.values()) {
    if (item.kind !== 'property' || item.propertyType !== 'function') continue;
    if (!groups.has(item.owner.id)) groups.set(item.owner.id, []);
    groups.get(item.owner.id).push({
      function_ref: item.ref,
      label: displayName(item),
      item,
    });
  }
  for (const items of groups.values()) items.sort((left, right) => left.label.localeCompare(right.label));
  return groups;
}
function eventListLayout(entity) {
  const node = projectionNode(entity);
  const events = entity.properties.filter(property => property.property_type_ref === 'event');
  const rows = ProjectionLanguage.eventSideItemLayout(node, events).map(row => ({
    ...row,
    ref: row.surface.id,
    property: row.surface,
  }));
  return { entity, rows };
}
function propsListLayout(entity, items) {
  if (!items.length) return null;
  const node = projectionNode(entity);
  const scale = propertyPanelSettings().property_panel_size;
  const collapsed = propertyPanelCollapsed(entity.id);
  const surfaces = items.map(({ ref, item }) => ({ ref, item, property_type_ref: item.propertyType }));
  const panel = ProjectionLanguage.propertyPanelLayout(node, surfaces, { scale, collapsed });
  if (!panel) return null;
  const rows = panel.rows.map(row => ({
    ...row,
    ref: row.surface.ref,
    item: row.surface.item,
  }));
  const toggleSize = .18 * nodeMasterSize() * scale;
  const toggleCenter = collapsed
    ? panel.center
    : [panel.center[0] + panel.width / 2 - toggleSize, panel.center[1] + panel.height / 2 - toggleSize, panel.center[2] + panel.frameScale[2] + .012];
  return { ...panel, entity, rows, toggleCenter, toggleSize };
}
function functionFoldLayout(entity, surfaces) {
  return ProjectionLanguage.functionFoldLayout(projectionNode(entity), surfaces, state.functionTouchRefs);
}
function eventIoLayout(entity, eventLayout) {
  return ProjectionLanguage.eventSocketRowLayout(projectionNode(entity), eventLayout.rows.length > 0);
}
function buildSceneLayouts(index) {
  const visible = ProjectionVisibility.visibleEntityIds();
  const groups = propertyGroups(index);
  const functions = functionGroups(index);
  const events = new Map();
  const properties = new Map();
  const entities = new Map();
  for (const entity of assertWorkspace().entities) {
    if (!visible.has(entity.id)) continue;
    const eventLayout = eventListLayout(entity);
    const propsItems = groups.get(entity.id) ?? [];
    const propsLayout = propsListLayout(entity, propsItems);
    const functionFold = functionFoldLayout(entity, functions.get(entity.id) ?? []);
    const eventIo = eventIoLayout(entity, eventLayout);
    entities.set(entity.id, { eventLayout, propsLayout, functionFold, eventIo });
    for (const row of eventLayout.rows) events.set(row.ref, row);
    if (propsLayout) for (const row of propsLayout.rows) properties.set(row.ref, row);
  }
  return { entities, events, properties };
}

function causalPlaybackBoundariesForTrace(trace) {
  const timing = StructurePlayback.timingMs();
  const values = [trace.startedAt, trace.startedAt + timing.activation];
  let end = timing.activation;
  for (const schedule of trace.schedules.values()) {
    values.push(trace.startedAt + schedule.start, trace.startedAt + schedule.arrival, trace.startedAt + schedule.effectEnd, trace.startedAt + schedule.nextAt);
    end = Math.max(end, schedule.nextAt);
  }
  values.push(trace.startedAt + end + timing.hold, trace.startedAt + end + timing.hold + timing.fade);
  return values;
}
function causalNodeReachedTimes(graph, schedules) {
  const reached = new Map([[graph.rootRef, 0]]);
  for (const edge of graph.edges) {
    const schedule = schedules.get(edge.id);
    if (!schedule) continue;
    const current = reached.get(edge.to);
    if (current === undefined || schedule.arrival < current) reached.set(edge.to, schedule.arrival);
  }
  return reached;
}
function traceEndTimes(trace) {
  if (trace.__contentEnd === undefined) {
    let contentEnd = StructurePlayback.timingMs().activation;
    for (const schedule of trace.schedules.values()) contentEnd = Math.max(contentEnd, schedule.nextAt);
    trace.__contentEnd = contentEnd;
  }
  const timing = StructurePlayback.timingMs();
  return { contentEnd: trace.__contentEnd, holdEnd: trace.__contentEnd + timing.hold, fadeEnd: trace.__contentEnd + timing.hold + timing.fade };
}
function traceAlpha(trace, elapsed) {
  const local = elapsed - trace.startedAt;
  const ends = traceEndTimes(trace);
  if (local < 0 || local >= ends.fadeEnd) return 0;
  if (local <= ends.holdEnd) return 1;
  const fade = ends.fadeEnd - ends.holdEnd;
  return fade > 0 ? 1 - (local - ends.holdEnd) / fade : 0;
}
function causalPlaybackState(schedule, localElapsed) {
  if (!schedule) return { active: false, reached: false, targetActive: false, progress: 0 };
  const active = localElapsed >= schedule.start && localElapsed < schedule.arrival;
  const reached = localElapsed >= schedule.arrival;
  const targetActive = localElapsed >= schedule.arrival && localElapsed < schedule.effectEnd;
  const progress = localElapsed <= schedule.start ? 0 : localElapsed >= schedule.arrival ? 1 : (localElapsed - schedule.start) / Math.max(1, schedule.arrival - schedule.start);
  return { active, reached, targetActive, progress: Math.max(0, Math.min(1, progress)) };
}
function ensureIncoming(trace) {
  if (trace.__incomingSchedules) return trace.__incomingSchedules;
  const incoming = new Map();
  for (const edge of trace.graph.edges) {
    const schedule = trace.schedules.get(edge.id);
    if (!schedule) continue;
    if (!incoming.has(edge.to)) incoming.set(edge.to, []);
    incoming.get(edge.to).push(schedule);
  }
  trace.__incomingSchedules = incoming;
  return incoming;
}
function activeTraceForRef(ref, globalElapsed) {
  const timing = StructurePlayback.timingMs();
  for (let index = causalProjection.currentEvents.length - 1; index >= 0; index--) {
    const trace = causalProjection.currentEvents[index];
    const local = globalElapsed - trace.startedAt;
    const alpha = traceAlpha(trace, globalElapsed);
    if (alpha <= 0) continue;
    if (ref === trace.rootEventRef && local >= 0 && local < timing.activation) return { trace, alpha, local, reached: 0 };
    for (const schedule of ensureIncoming(trace).get(ref) ?? []) {
      if (causalPlaybackState(schedule, local).targetActive) return { trace, alpha, local, reached: schedule.arrival };
    }
  }
  return null;
}
function syncPlaybackBoundaryProvider() {
  StructurePlayback.setBoundaryProvider(() => causalProjection.currentEvents.flatMap(causalPlaybackBoundariesForTrace));
}
function clearCausalProjection() {
  causalProjection.rootEventRef = null;
  causalProjection.graph = null;
  causalProjection.playbackStartedAt = 0;
  causalProjection.currentEvents = [];
  causalProjection.routePhases.clear();
  causalProjection.eventHitTargets = [];
  causalProjection.propertyHitTargets = [];
  StructurePlayback.setBoundaryProvider(null);
  StructurePlayback.reset();
}
function triggerCausalProjection(eventRef) {
  const graph = buildCausalGraph(eventRef, causalProjection.maxDepth);
  if (!StructurePlayback.state.startedAt) StructurePlayback.start(performance.now());
  const startedAt = StructurePlayback.elapsed();
  const traceId = causalProjection.nextTraceId++;
  const trace = {
    id: traceId,
    rootEventRef: eventRef,
    graph,
    schedules: causalEdgeSchedules(graph),
    reachedAt: null,
    startedAt,
    color: EVENT_TRACE_COLORS[(traceId - 1) % EVENT_TRACE_COLORS.length],
  };
  trace.reachedAt = causalNodeReachedTimes(graph, trace.schedules);
  causalProjection.currentEvents.push(trace);
  causalProjection.rootEventRef = eventRef;
  causalProjection.graph = graph;
  causalProjection.playbackStartedAt = performance.now();
  syncPlaybackBoundaryProvider();
  status(`fired: ${displayName(graph.index.get(eventRef))}`);
}
function pruneCompletedTraces(elapsed) {
  causalProjection.currentEvents = causalProjection.currentEvents.filter(trace => elapsed - trace.startedAt < traceEndTimes(trace).fadeEnd);
  const latest = causalProjection.currentEvents.at(-1) ?? null;
  causalProjection.rootEventRef = latest?.rootEventRef ?? null;
  causalProjection.graph = latest?.graph ?? null;
  if (!latest && StructurePlayback.state.startedAt) {
    StructurePlayback.setBoundaryProvider(null);
    StructurePlayback.reset();
  } else if (latest) syncPlaybackBoundaryProvider();
}

function ownerForRef(ref, index) { return index.get(ref)?.owner ?? null; }
function eventRouteKey(sourceOwner, targetOwner) { return `${sourceOwner.id}\u0000${targetOwner.id}`; }
function allEventRoutes(layouts) {
  const grouped = new Map();
  const index = canonicalIndex();
  for (const { property, value } of canonicalLinks()) {
    if (!CAUSAL_LINK_TYPES.has(value.link_type_ref)) continue;
    const sourceOwner = ownerForRef(value.parent_ref, index);
    const targetOwner = ownerForRef(value.child_ref, index);
    if (!sourceOwner || !targetOwner || sourceOwner.id === targetOwner.id) continue;
    const key = eventRouteKey(sourceOwner, targetOwner);
    if (!grouped.has(key)) grouped.set(key, { key, sourceOwner, targetOwner, properties: [] });
    grouped.get(key).properties.push(property);
  }
  return [...grouped.values()].map(route => {
    const sourceLayout = layouts.entities.get(route.sourceOwner.id);
    const targetLayout = layouts.entities.get(route.targetOwner.id);
    return { ...route, start: sourceLayout?.eventIo?.outCenter ?? route.sourceOwner.position, end: targetLayout?.eventIo?.inCenter ?? route.targetOwner.position };
  });
}
function traceRouteEdges(trace) {
  if (trace.__routeEdges) return trace.__routeEdges;
  const grouped = new Map();
  for (const edge of trace.graph.edges) {
    if (edge.linkType === 'event_cause') continue;
    const sourceOwner = ownerForRef(edge.from, trace.graph.index);
    const targetOwner = ownerForRef(edge.to, trace.graph.index);
    if (!sourceOwner || !targetOwner || sourceOwner.id === targetOwner.id) continue;
    const key = eventRouteKey(sourceOwner, targetOwner);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(edge);
  }
  for (const edges of grouped.values()) edges.sort((left, right) => (trace.schedules.get(left.id)?.order ?? Infinity) - (trace.schedules.get(right.id)?.order ?? Infinity));
  trace.__routeEdges = grouped;
  return grouped;
}
function routeIsStaticCauseOnly(routeKey) {
  const index = canonicalIndex();
  const matches = canonicalLinks().filter(({ value }) => {
    if (!CAUSAL_LINK_TYPES.has(value.link_type_ref)) return false;
    const sourceOwner = ownerForRef(value.parent_ref, index);
    const targetOwner = ownerForRef(value.child_ref, index);
    return sourceOwner && targetOwner && sourceOwner.id !== targetOwner.id && eventRouteKey(sourceOwner, targetOwner) === routeKey;
  });
  return Boolean(matches.length && matches.every(({ value }) => value.link_type_ref === 'event_cause'));
}
function eventRouteFlowProgress(routeKey, now) {
  if (routeIsStaticCauseOnly(routeKey)) return 0;
  let phase = causalProjection.routePhases.get(routeKey);
  if (!phase) {
    phase = { phase: 0, time: now };
    causalProjection.routePhases.set(routeKey, phase);
  }
  const dt = Math.max(0, (now - phase.time) / 1000);
  const speed = Number(linkSettings().base_flow_speed);
  if (!Number.isFinite(speed) || speed < 0) throw new Error('Event baseline link flow speed must be non-negative');
  phase.phase = (phase.phase + dt * speed) % 1;
  phase.time = now;
  return phase.phase;
}
function fadedColor(color, alpha, floor = .08) {
  const amount = floor + (1 - floor) * Math.max(0, Math.min(1, alpha));
  return color.map(value => value * amount);
}
function drawTransientTraceRoute(route, trace, edges, globalElapsed, pulseRadius) {
  const localElapsed = globalElapsed - trace.startedAt;
  const alpha = traceAlpha(trace, globalElapsed);
  if (alpha <= 0) return;
  const states = edges.map(edge => ({ edge, schedule: trace.schedules.get(edge.id) }))
    .filter(item => item.schedule)
    .map(item => ({ ...item, state: causalPlaybackState(item.schedule, localElapsed) }))
    .sort((left, right) => left.schedule.start - right.schedule.start || left.schedule.order - right.schedule.order);
  const completed = states.some(item => item.state.reached);
  const active = states.filter(item => item.state.active);
  const trailColor = fadedColor(trace.color, alpha * .34, .04);
  const activeColor = fadedColor(trace.color, alpha, .08);
  if (completed) drawLine(route.start, route.end, trailColor);
  for (const item of active) {
    const progress = item.state.progress;
    const delta = V.sub(route.end, route.start);
    const endpoint = V.add(route.start, V.mul(delta, progress));
    drawLine(route.start, endpoint, activeColor);
    const headRadius = pulseRadius * 2.35;
    drawBox(endpoint, [headRadius, headRadius, headRadius], activeColor);
    const outlineRadius = headRadius * 1.42;
    drawBox(endpoint, [outlineRadius, outlineRadius, outlineRadius], [1, 1, 1], true);
    for (let index = 1; index <= 3; index++) {
      const tailProgress = Math.max(0, progress - index * .05);
      const tailPoint = V.add(route.start, V.mul(delta, tailProgress));
      const tailRadius = headRadius * (1 - index * .20);
      const tailColor = activeColor.map(value => value * (1 - index * .15));
      drawBox(tailPoint, [tailRadius, tailRadius, tailRadius], tailColor);
    }
  }
}

function drawFunctionFold(fold) {
  if (!fold) return;
  const frame = fold.expanded ? ProjectionLanguage.colors.function.touched : ProjectionLanguage.colors.function.frame;
  drawBox(fold.center, fold.frameScale, frame, true);
  if (!fold.expanded) {
    drawSceneText3D(`ƒ ${fold.function_count}`, [fold.center[0], fold.center[1], fold.center[2] + fold.frameScale[2] + .012], fold.width * .70, fold.height * .68, ProjectionLanguage.colors.function.text);
    return;
  }
  for (const row of fold.rows) {
    const color = row.touched ? ProjectionLanguage.colors.function.touched : ProjectionLanguage.colors.function.frame;
    drawBox(row.center, row.halfScale, color);
    drawBox(row.center, row.halfScale.map(value => value + .008), ProjectionLanguage.colors.function.outline, true);
    drawSceneText3D(row.surface.label || 'function()', [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .90, row.height * .68, ProjectionLanguage.colors.function.text);
  }
}

function drawSceneProjection3D() {
  if (!state.workspace) return;
  const globalElapsed = StructurePlayback.state.startedAt ? StructurePlayback.elapsed() : 0;
  if (causalProjection.currentEvents.length) pruneCompletedTraces(globalElapsed);
  const index = canonicalIndex();
  const layouts = buildSceneLayouts(index);
  causalProjection.eventHitTargets = [];
  causalProjection.propertyHitTargets = [];
  for (const entity of assertWorkspace().entities) {
    const local = layouts.entities.get(entity.id);
    if (!local) continue;
    const entityActive = activeTraceForRef(entity.id, globalElapsed);
    const rootTrace = causalProjection.currentEvents.find(trace => {
      const localElapsed = globalElapsed - trace.startedAt;
      const root = trace.graph.index.get(trace.rootEventRef);
      return root?.owner.id === entity.id && localElapsed >= 0 && localElapsed < StructurePlayback.timingMs().activation;
    });
    const entityTrace = entityActive ?? (rootTrace ? { trace: rootTrace, alpha: traceAlpha(rootTrace, globalElapsed) } : null);
    if (entityTrace) {
      const overlayHalf = nodeHalfSize() + .018 * nodeMasterSize();
      drawBox(entity.position, [overlayHalf, overlayHalf, overlayHalf], fadedColor(entityTrace.trace.color, entityTrace.alpha, .28), true);
    }
    const labelCenter = [entity.position[0], entity.position[1] + nodeHalfSize() + .28 * nodeMasterSize(), entity.position[2] + .012];
    drawBillboardText3D(entity.name, labelCenter, 1.75 * nodeMasterSize(), .32 * nodeMasterSize(), ProjectionLanguage.nodeLabelColor(state.selected.has(entity.id)));
    drawFunctionFold(local.functionFold);
    for (const row of local.eventLayout.rows) {
      const active = activeTraceForRef(row.ref, globalElapsed);
      const base = ProjectionLanguage.eventColor(row.property);
      const color = active ? fadedColor(active.trace.color, active.alpha, .24) : base;
      drawBox(row.center, row.halfScale, color);
      drawBox(row.center, row.halfScale.map(value => value + .008), active ? color : ProjectionLanguage.colors.event.outline, true);
      drawSceneText3D(propertyDisplayName(row.property, entity), [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .88, row.height * .68, ProjectionLanguage.colors.event.text);
      causalProjection.eventHitTargets.push({ ref: row.ref, center: row.center, halfWidth: row.halfScale[0], halfHeight: row.halfScale[1] });
    }
    const props = local.propsLayout;
    if (props) {
      if (props.collapsed) {
        drawBox(props.center, props.frameScale, ProjectionLanguage.colors.property.frame, true);
        drawSceneText3D('+', [props.center[0], props.center[1], props.center[2] + props.frameScale[2] + .012], props.width * .62, props.height * .62, ProjectionLanguage.colors.property.text);
        causalProjection.propertyHitTargets.push({ kind: 'toggle', ownerId: entity.id, center: props.center, halfWidth: props.frameScale[0], halfHeight: props.frameScale[1] });
      } else {
        drawBox(props.center, props.frameScale, ProjectionLanguage.colors.property.frame, true);
        for (const row of props.rows) {
          const active = activeTraceForRef(row.ref, globalElapsed);
          const base = ProjectionLanguage.propertyColor(row.item.propertyType);
          const color = active ? fadedColor(active.trace.color, active.alpha, .22) : base;
          drawBox(row.center, row.halfScale, color);
          drawBox(row.center, row.halfScale.map(value => value + .008), active ? color : ProjectionLanguage.colors.property.outline, true);
          drawSceneText3D(`${row.item.propertyType.toUpperCase()} · ${displayName(row.item)}`, [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .90, row.height * .68, ProjectionLanguage.colors.property.text);
          causalProjection.propertyHitTargets.push({ kind: 'property', ref: row.ref, center: row.center, halfWidth: row.halfScale[0], halfHeight: row.halfScale[1] });
        }
        const toggleHalf = props.toggleSize / 2;
        drawBox(props.toggleCenter, [toggleHalf, toggleHalf, props.frameScale[2] * 1.45], ProjectionLanguage.colors.property.generic);
        drawSceneText3D('×', [props.toggleCenter[0], props.toggleCenter[1], props.toggleCenter[2] + props.frameScale[2] * 1.5], props.toggleSize * .72, props.toggleSize * .72, ProjectionLanguage.colors.property.text);
        causalProjection.propertyHitTargets.push({ kind: 'toggle', ownerId: entity.id, center: props.toggleCenter, halfWidth: toggleHalf, halfHeight: toggleHalf });
      }
    }
    if (local.eventIo) {
      drawBox(local.eventIo.inCenter, local.eventIo.halfScale, SCENE_COLORS.causalFlow, true);
      drawBox(local.eventIo.outCenter, local.eventIo.halfScale, SCENE_COLORS.causalFlow);
    }
  }
  // Mounted CW Projections already own canonical Event routes in the shared
  // repository renderer. Keep this authored-workspace renderer for the legacy
  // workspace scene only; otherwise the same canonical event route is drawn twice.
  if (!mountedProjectionOwnsEventRoutes() && causalProjection.routesVisible && viewSettings().event_routes_visible) {
    const now = performance.now();
    const pulseRadius = Math.max(.018, linkSettings().flow_width * .10) * nodeMasterSize();
    for (const route of allEventRoutes(layouts)) {
      drawLine(route.start, route.end, SCENE_COLORS.causal);
      const progress = eventRouteFlowProgress(route.key, now);
      const baselinePulse = V.add(route.start, V.mul(V.sub(route.end, route.start), progress));
      drawBox(baselinePulse, [pulseRadius * .65, pulseRadius * .65, pulseRadius * .65], SCENE_COLORS.causalFlow);
      for (const trace of causalProjection.currentEvents) {
        const edges = traceRouteEdges(trace).get(route.key);
        if (edges?.length) drawTransientTraceRoute(route, trace, edges, globalElapsed, pulseRadius);
      }
    }
  }
}
function hitSceneTarget(clientX, clientY, targets) {
  let winner = null;
  let best = Infinity;
  for (const target of targets) {
    const bounds = sceneWorldBoxScreenBounds(target.center, target.halfWidth, target.halfHeight);
    if (!bounds) continue;
    if (clientX < bounds.minX || clientX > bounds.maxX || clientY < bounds.minY || clientY > bounds.maxY) continue;
    if (bounds.depth < best) { best = bounds.depth; winner = target; }
  }
  return winner;
}
canvas.addEventListener('click', event => {
  if (!state.workspace || event.button !== 0) return;
  const eventTarget = hitSceneTarget(event.clientX, event.clientY, causalProjection.eventHitTargets);
  if (eventTarget) {
    event.stopPropagation();
    triggerCausalProjection(eventTarget.ref);
    return;
  }
  const propertyTarget = hitSceneTarget(event.clientX, event.clientY, causalProjection.propertyHitTargets);
  if (!propertyTarget) return;
  event.stopPropagation();
  if (propertyTarget.kind === 'toggle') {
    if (!propertyPanelSettings().show_all_props) setPropertyPanelCollapsed(propertyTarget.ownerId, !propertyPanelCollapsed(propertyTarget.ownerId));
    return;
  }
  const fresh = canonicalIndex().get(propertyTarget.ref);
  if (!fresh) throw new Error(`Property unresolved: ${propertyTarget.ref}`);
  setSelection([fresh.owner.id]);
  inspect();
  updateButtons();
  status(`${fresh.propertyType}: ${displayName(fresh)}`);
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && causalProjection.currentEvents.length) clearCausalProjection();
});
window.addEventListener('load', () => {
  bindPropertyPanelControls();
  syncPropertyPanelControls();
}, { once: true });
StructureRenderPipeline.addPass('causal-projection', () => { if (state.workspace) drawSceneProjection3D(); }, 100);

export const StructureCausalProjection = Object.freeze({
  state: causalProjection,
  clear: clearCausalProjection,
  trigger: triggerCausalProjection,
  buildGraph: buildCausalGraph,
  schedule: causalEdgeSchedules,
  buildSceneLayouts,
  propertyGroups,
  functionGroups,
  allEventRoutes,
  traceRouteEdges,
  traceEndTimes,
  activeTraceForRef,
  setRoutesVisible: visible => { causalProjection.routesVisible = Boolean(visible); },
  draw: drawSceneProjection3D,
});
registerService('causal', StructureCausalProjection);

export {
  CAUSAL_LINK_TYPES, SCENE_COLORS, causalProjection, canonicalLinks,
  propertyGroups, functionGroups, propsListLayout, buildSceneLayouts, ownerForRef, eventRouteKey,
  allEventRoutes, traceRouteEdges, eventRouteFlowProgress, traceAlpha,
  causalPlaybackState, activeTraceForRef, triggerCausalProjection, clearCausalProjection,
  drawTransientTraceRoute,
};
