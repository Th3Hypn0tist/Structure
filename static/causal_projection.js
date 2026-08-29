// Canonical causal scene projection.
// All represented objects are world-space 3D; DOM is application chrome only.
import {
  Vec3 as V, state, $, status, assertWorkspace, viewSettings, linkSettings,
  canonicalIndex, linkProperties, registerService, setSelection,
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
import { StructureReadiness } from './readiness_runtime.js';
import { buildCausalGraph as buildSemanticGraph, causalEdgeSchedules as scheduleSemanticGraph } from './causal_semantics.js';

const CAUSAL_LINK_TYPES = new Set(['event_read', 'event_input', 'event_output', 'event_effect', 'event_cause', 'event_condition', 'effect_target']);
const EVENT_TRACE_COLORS = Object.freeze([
  [.98, .34, .20], [.20, .66, 1.00], [.80, .38, 1.00],
  [.18, .88, .58], [1.00, .70, .18], [.22, .88, .92],
]);
const UNRESOLVED_RGB = Object.freeze([1.0, .42, 0.0]);
const SCENE_COLORS = Object.freeze({
  event: [.42, .25, .09], propsFrame: [.36, .42, .52], effect: [.48, .16, .13],
  data: [.08, .29, .43], function: [.30, .20, .42], type: [.28, .32, .38],
  mount: [.16, .34, .24], generic: [.24, .28, .34], outline: [.50, .58, .70],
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
function unresolved(ref) { return StructureReadiness.isAffected(ref); }

function propertyGroups(index) {
  const groups = new Map();
  for (const item of index.values()) {
    if (item.kind !== 'property' || ['link', 'event'].includes(item.propertyType)) continue;
    if (!groups.has(item.owner.id)) groups.set(item.owner.id, []);
    groups.get(item.owner.id).push({ ref: item.ref, item });
  }
  const order = { effect: 0, data: 1, function: 2, type: 3, mount: 4 };
  for (const items of groups.values()) items.sort((left, right) => {
    const delta = (order[left.item.propertyType] ?? 100) - (order[right.item.propertyType] ?? 100);
    return delta || displayName(left.item).localeCompare(displayName(right.item));
  });
  return groups;
}
function eventListLayout(entity) {
  const size = nodeMasterSize();
  const half = nodeHalfSize();
  const gap = .20 * size;
  const width = 1.52 * size;
  const rowHeight = .28 * size;
  const rowGap = .07 * size;
  const depth = .085 * size;
  const events = entity.properties.filter(property => property.property_type_ref === 'event');
  const totalHeight = events.length ? events.length * rowHeight + Math.max(0, events.length - 1) * rowGap : 0;
  const top = entity.position[1] + totalHeight / 2;
  const rightEdge = entity.position[0] - half - gap;
  const rows = events.map((property, index) => ({
    ref: property.id,
    property,
    center: [rightEdge - width / 2, top - rowHeight / 2 - index * (rowHeight + rowGap), entity.position[2]],
    halfScale: [width / 2, rowHeight / 2, depth], width, height: rowHeight,
  }));
  return { entity, rows, rightEdge };
}
function propsListLayout(entity, items) {
  if (!items.length) return null;
  const master = nodeMasterSize();
  const scale = propertyPanelSettings().property_panel_size;
  const half = nodeHalfSize();
  const gap = .20 * master;
  const depth = .075 * master * scale;
  const topEdge = entity.position[1] - half - gap;
  const width = 1.62 * master * scale;
  const rowHeight = .25 * master * scale;
  const rowGap = .055 * master * scale;
  const padding = .10 * master * scale;
  const rowsHeight = items.length * rowHeight + Math.max(0, items.length - 1) * rowGap;
  const expandedHeight = rowsHeight + padding * 2;
  const collapsed = propertyPanelCollapsed(entity.id);
  if (collapsed) {
    const markerSize = .18 * master * scale;
    const markerGap = .07 * master * scale;
    const dockPadding = .10 * master * scale;
    const markersWidth = items.length * markerSize + Math.max(0, items.length - 1) * markerGap;
    const dockWidth = markersWidth + dockPadding * 2;
    const dockHeight = markerSize + dockPadding * 2;
    const center = [entity.position[0], topEdge - dockHeight / 2, entity.position[2]];
    const firstX = center[0] - markersWidth / 2 + markerSize / 2;
    const rows = items.map(({ ref, item }, index) => ({
      ref,
      item,
      marker: true,
      center: [firstX + index * (markerSize + markerGap), center[1], center[2]],
      halfScale: [markerSize / 2, markerSize / 2, depth * 1.35],
      width: markerSize,
      height: markerSize,
    }));
    const toggleSize = .18 * master * scale;
    const toggleCenter = [entity.position[0] + half - toggleSize / 2, topEdge - toggleSize / 2, entity.position[2] + depth + .012];
    return {
      entity, collapsed, center, frameScale: [dockWidth / 2, dockHeight / 2, depth], rows,
      width: dockWidth, height: dockHeight, toggleCenter, toggleSize,
      attachmentCenter: center, attachmentWidth: dockWidth, attachmentHeight: dockHeight,
    };
  }
  const attachmentCenter = [entity.position[0], topEdge - expandedHeight / 2, entity.position[2]];
  const center = attachmentCenter;
  const top = topEdge - padding;
  const rows = items.map(({ ref, item }, index) => ({
    ref, item, marker: false,
    center: [center[0], top - rowHeight / 2 - index * (rowHeight + rowGap), center[2]],
    halfScale: [width * .47, rowHeight * .42, depth * 1.35], width: width * .94, height: rowHeight * .84,
  }));
  const toggleSize = .18 * master * scale;
  const toggleCenter = [center[0] + width / 2 - padding - toggleSize / 2, topEdge - padding - toggleSize / 2, center[2] + depth + .012];
  return { entity, collapsed, center, frameScale: [width / 2, expandedHeight / 2, depth], rows, width, height: expandedHeight, toggleCenter, toggleSize, attachmentCenter, attachmentWidth: width, attachmentHeight: expandedHeight };
}
function eventIoLayout(entity, eventLayout, propsLayout) {
  if (!eventLayout.rows.length) return null;
  const master = nodeMasterSize();
  const gap = .20 * master;
  const nodeHalf = nodeHalfSize();
  const pointHalf = nodeHalf * .10;
  const propsCenter = propsLayout?.attachmentCenter ?? [entity.position[0], entity.position[1] - nodeHalf - gap - nodeHalf, entity.position[2]];
  const propsWidth = propsLayout?.attachmentWidth ?? master;
  return {
    inCenter: [propsCenter[0] - propsWidth / 2 - gap - pointHalf, propsCenter[1], entity.position[2]],
    outCenter: [propsCenter[0] + propsWidth / 2 + gap + pointHalf, propsCenter[1], entity.position[2]],
    halfScale: [pointHalf, pointHalf, pointHalf],
  };
}
function buildSceneLayouts(index) {
  const visible = ProjectionVisibility.visibleEntityIds();
  const groups = propertyGroups(index);
  const events = new Map();
  const properties = new Map();
  const entities = new Map();
  for (const entity of assertWorkspace().entities) {
    if (!visible.has(entity.id)) continue;
    const eventLayout = eventListLayout(entity);
    const propsItems = groups.get(entity.id) ?? [];
    const propsLayout = propsListLayout(entity, propsItems);
    const eventIo = eventIoLayout(entity, eventLayout, propsLayout);
    entities.set(entity.id, { eventLayout, propsLayout, eventIo });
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
function routeIsUnresolved(route) {
  return route.properties.some(property => unresolved(property.id)) || unresolved(route.sourceOwner.id) || unresolved(route.targetOwner.id);
}
function drawTransientTraceRoute(route, trace, edges, globalElapsed, pulseRadius, overrideColor = null) {
  const localElapsed = globalElapsed - trace.startedAt;
  const alpha = traceAlpha(trace, globalElapsed);
  if (alpha <= 0) return;
  const states = edges.map(edge => ({ edge, schedule: trace.schedules.get(edge.id) }))
    .filter(item => item.schedule)
    .map(item => ({ ...item, state: causalPlaybackState(item.schedule, localElapsed) }))
    .sort((left, right) => left.schedule.start - right.schedule.start || left.schedule.order - right.schedule.order);
  const completed = states.some(item => item.state.reached);
  const active = states.filter(item => item.state.active);
  const traceColor = overrideColor ?? trace.color;
  const trailColor = fadedColor(traceColor, alpha * .34, .04);
  const activeColor = fadedColor(traceColor, alpha, .08);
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
    if (unresolved(entity.id)) {
      const unresolvedHalf = nodeHalfSize() + .034 * nodeMasterSize();
      drawBox(entity.position, [unresolvedHalf, unresolvedHalf, unresolvedHalf], UNRESOLVED_RGB, true);
    }
    const labelCenter = [entity.position[0], entity.position[1] + nodeHalfSize() + .28 * nodeMasterSize(), entity.position[2] + .012];
    drawBillboardText3D(entity.name, labelCenter, 1.75 * nodeMasterSize(), .32 * nodeMasterSize(), state.selected.has(entity.id) ? [.62,.82,1] : [.94,.97,1]);
    for (const row of local.eventLayout.rows) {
      const active = activeTraceForRef(row.ref, globalElapsed);
      const affected = unresolved(row.ref);
      const color = affected ? UNRESOLVED_RGB : active ? fadedColor(active.trace.color, active.alpha, .24) : SCENE_COLORS.event;
      drawBox(row.center, row.halfScale, color);
      drawBox(row.center, row.halfScale.map(value => value + .008), affected || active ? color : SCENE_COLORS.outline, true);
      drawSceneText3D(propertyDisplayName(row.property, entity), [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .88, row.height * .68, [.98,.92,.82]);
      causalProjection.eventHitTargets.push({ ref: row.ref, center: row.center, halfWidth: row.halfScale[0], halfHeight: row.halfScale[1] });
    }
    const props = local.propsLayout;
    if (props) {
      drawBox(props.center, props.frameScale, SCENE_COLORS.propsFrame, true);
      for (const row of props.rows) {
        const active = activeTraceForRef(row.ref, globalElapsed);
        const affected = unresolved(row.ref);
        const base = SCENE_COLORS[row.item.propertyType] ?? SCENE_COLORS.generic;
        const color = affected ? UNRESOLVED_RGB : active ? fadedColor(active.trace.color, active.alpha, .22) : base;
        drawBox(row.center, row.halfScale, color);
        drawBox(row.center, row.halfScale.map(value => value + .008), affected || active ? color : SCENE_COLORS.outline, true);
        if (!props.collapsed) {
          drawSceneText3D(`${row.item.propertyType.toUpperCase()} · ${displayName(row.item)}`, [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .90, row.height * .68, [.92,.95,.99]);
        }
        causalProjection.propertyHitTargets.push({ kind: 'property', ref: row.ref, center: row.center, halfWidth: row.halfScale[0], halfHeight: row.halfScale[1] });
      }
      const toggleHalf = props.toggleSize / 2;
      drawBox(props.toggleCenter, [toggleHalf, toggleHalf, props.frameScale[2] * 1.45], [.18,.22,.29]);
      drawSceneText3D(props.collapsed ? '+' : '×', [props.toggleCenter[0], props.toggleCenter[1], props.toggleCenter[2] + props.frameScale[2] * 1.5], props.toggleSize * .72, props.toggleSize * .72, [.88,.92,.98]);
      causalProjection.propertyHitTargets.push({ kind: 'toggle', ownerId: entity.id, center: props.toggleCenter, halfWidth: toggleHalf, halfHeight: toggleHalf });
    }
    if (local.eventIo) {
      const eventIoAffected = unresolved(entity.id) || local.eventLayout.rows.some(row => unresolved(row.ref));
      const eventIoColor = eventIoAffected ? UNRESOLVED_RGB : SCENE_COLORS.causalFlow;
      drawBox(local.eventIo.inCenter, local.eventIo.halfScale, eventIoColor, true);
      drawBox(local.eventIo.outCenter, local.eventIo.halfScale, eventIoColor);
    }
  }
  if (viewSettings().event_routes_visible) {
    const now = performance.now();
    const pulseRadius = Math.max(.018, linkSettings().flow_width * .10) * nodeMasterSize();
    for (const route of allEventRoutes(layouts)) {
      const affected = routeIsUnresolved(route);
      const baseColor = affected ? UNRESOLVED_RGB : SCENE_COLORS.causal;
      const flowColor = affected ? UNRESOLVED_RGB : SCENE_COLORS.causalFlow;
      drawLine(route.start, route.end, baseColor);
      const progress = eventRouteFlowProgress(route.key, now);
      const baselinePulse = V.add(route.start, V.mul(V.sub(route.end, route.start), progress));
      drawBox(baselinePulse, [pulseRadius * .65, pulseRadius * .65, pulseRadius * .65], flowColor);
      for (const trace of causalProjection.currentEvents) {
        const edges = traceRouteEdges(trace).get(route.key);
        if (edges?.length) drawTransientTraceRoute(route, trace, edges, globalElapsed, pulseRadius, affected ? UNRESOLVED_RGB : null);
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
  allEventRoutes,
  traceRouteEdges,
  traceEndTimes,
  activeTraceForRef,
  setRoutesVisible: visible => { causalProjection.routesVisible = Boolean(visible); },
  draw: drawSceneProjection3D,
});
registerService('causal', StructureCausalProjection);

export {
  CAUSAL_LINK_TYPES, SCENE_COLORS, UNRESOLVED_RGB, causalProjection, canonicalLinks,
  propertyGroups, propsListLayout, buildSceneLayouts, ownerForRef, eventRouteKey,
  allEventRoutes, traceRouteEdges, eventRouteFlowProgress, traceAlpha,
  causalPlaybackState, activeTraceForRef, triggerCausalProjection, clearCausalProjection,
  drawTransientTraceRoute, routeIsUnresolved,
};