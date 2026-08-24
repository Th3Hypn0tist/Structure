// Flow material policy. This module changes only transient visual projection:
// canonical Links, Rulesets and playback semantics remain untouched.
//
// Structural Links use a dense stream of tiny moving samples. Event-driven
// travel is deliberately a different visual primitive: one bright head with a
// short tail and an outline, so an Event cannot be confused with baseline flow.

const structureFlowMaterial = {
  phases: new Map(),
};

function structuralFlowPhase(property, time) {
  let state = structureFlowMaterial.phases.get(property.id);
  if (!state) {
    state = { phase: 0, time };
    structureFlowMaterial.phases.set(property.id, state);
  }
  const dt = Math.max(0, (time - state.time) / 1000);
  const speed = requiredNumber(linkSettings(), 'base_flow_speed', 'settings.link_visualization');
  if (!Number.isFinite(speed) || speed < 0) throw new Error('Link flow speed must be a non-negative number');
  state.phase = (state.phase + dt * speed) % 1;
  state.time = time;
  return state.phase;
}

function structuralParticleCount(start, end) {
  const length = Math.hypot(
    end[0] - start[0],
    end[1] - start[1],
    end[2] - start[2],
  );
  const spacing = Math.max(.18, .42 * nodeMasterSize());
  return Math.max(8, Math.min(26, Math.ceil(length / spacing)));
}

function eventTravelProgress(propertyId) {
  const window = linkProjection.activationWindows.get(propertyId);
  if (!window || !linkPlayback().state.startedAt) return null;
  const elapsed = linkPlayback().elapsed();
  const travel = Math.max(1, linkPlayback().timingMs().travel);
  const arrival = window.start + travel;
  if (elapsed < window.start || elapsed > arrival) return null;
  return Math.max(0, Math.min(1, (elapsed - window.start) / travel));
}

function drawStructuralFlowSamples(start, end, property, time, radius) {
  const phase = structuralFlowPhase(property, time);
  const count = structuralParticleCount(start, end);
  const color = linkProjectionRgb(property, 'flow');
  const delta = V.sub(end, start);
  for (let index = 0; index < count; index++) {
    const progress = (phase + index / count) % 1;
    const point = V.add(start, V.mul(delta, progress));
    drawBox(point, [radius, radius, radius], color);
  }
}

function drawGenericEventHead(start, end, property, progress, radius) {
  const delta = V.sub(end, start);
  const color = brightenedLinkRgb(property);
  const white = [1, 1, 1];
  const point = V.add(start, V.mul(delta, progress));

  // A bright head plus a larger wire outline reads as a transient impulse even
  // when the underlying structural stream is dense.
  drawBox(point, [radius, radius, radius], color);
  const outlineRadius = radius * 1.48;
  drawBox(point, [outlineRadius, outlineRadius, outlineRadius], white, true);

  // Short deterministic tail: same route, same Event, no extra semantic state.
  for (let index = 1; index <= 3; index++) {
    const tailProgress = Math.max(0, progress - index * .045);
    if (tailProgress === progress) continue;
    const tailPoint = V.add(start, V.mul(delta, tailProgress));
    const tailRadius = radius * (1 - index * .19);
    const tailColor = color.map(value => value * (1 - index * .16));
    drawBox(tailPoint, [tailRadius, tailRadius, tailRadius], tailColor);
  }
}

function drawGenericLinksMaterial3D(time) {
  if (!ws) return;
  const slots = linkSlots();
  const width = linkSettings().flow_width;
  if (!Number.isFinite(width) || width <= 0) throw new Error('settings.link_visualization.flow_width must be positive');

  const size = nodeMasterSize();
  const structuralRadius = Math.max(.006, width * .032) * size;
  const eventRadius = Math.max(.045, width * .20) * size;

  for (const { property } of activeLinkProperties()) {
    const start = slots.get(`${property.id}:out`);
    const end = slots.get(`${property.id}:in`);
    if (!start || !end) continue;

    const amount = activationAmount(property.id);
    const lineColor = amount > 0
      ? mixedLinkRgb(property, Math.min(1, amount * .82))
      : linkProjectionRgb(property, 'base');
    drawLine(start, end, lineColor);
    drawStructuralFlowSamples(start, end, property, time, structuralRadius);

    const eventProgress = eventTravelProgress(property.id);
    if (eventProgress !== null) drawGenericEventHead(start, end, property, eventProgress, eventRadius);
  }

  const portRadius = .055 * size;
  for (const [key, world] of linkProjection.ports) {
    const [, direction, linkType] = key.split('\u0000');
    const color = linkTypeRgb(linkType);
    drawBox(world, [portRadius, portRadius, portRadius], color, direction === 'in');
  }
}

// Keep the existing Link geometry/activation authority and replace only its
// visual material policy.
drawGenericLinks3D = drawGenericLinksMaterial3D;

// Event routes already have their own canonical scheduler. Only enlarge and
// differentiate the transient head; baseline causal-route flow stays subtle.
drawTransientTraceRoute = function drawTransientTraceRouteEmphasized(route, trace, edges, globalElapsed, pulseRadius) {
  const localElapsed = globalElapsed - trace.startedAt;
  const alpha = traceAlpha(trace, globalElapsed);
  if (alpha <= 0) return;

  const states = edges.map(edge => ({ edge, schedule: trace.schedules.get(edge.id) }))
    .filter(item => item.schedule)
    .map(item => ({ ...item, state: causalPlaybackState(item.schedule, localElapsed) }))
    .sort((a, b) => a.schedule.start - b.schedule.start || a.schedule.order - b.schedule.order);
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
};

window.StructureFlowMaterial = Object.freeze({
  state: structureFlowMaterial,
  structuralParticleCount,
  structuralFlowPhase,
  eventTravelProgress,
});
