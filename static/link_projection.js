// Generic Link projection. All represented Link geometry and ports live in
// world-space WebGL. DOM/SVG is not used for scene content.
//
// Generic Links are structural projection only. Event playback must never
// propagate through dependency/containment/etc. unless a canonical causal Link
// explicitly says so; causal animation is owned by causal_projection.js.

const linkProjection = {
  ports: new Map(),
  flowPhases: new Map(),
};

function linkProjectionRgb(property, variant) {
  const ruleset = rulesetMap().get(property.ruleset_ref);
  if (!ruleset) throw new Error(`Ruleset unresolved: ${property.ruleset_ref}`);
  const colorSpace = colorSpaceMap().get(ruleset.color_space_ref);
  if (!colorSpace) throw new Error(`ColorSpace unresolved: ${ruleset.color_space_ref}`);
  const rgb = colorSpace.colors[variant];
  if (!Array.isArray(rgb) || rgb.length !== 3) throw new Error(`ColorSpace ${colorSpace.id}.${variant} must be [r,g,b]`);
  return rgb.map(Number);
}

// Compatibility hooks for the S3D adapter. Generic Links no longer have Event
// activation state, so these intentionally resolve to baseline-only visuals.
function activationAmount(_propertyId) { return 0; }
function mixedLinkRgb(property, _amount = 0) { return linkProjectionRgb(property, 'base'); }
function brightenedLinkRgb(property) { return linkProjectionRgb(property, 'flow'); }

function linkTypeRgb(linkType, variant = 'flow') {
  const matches = assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'link' && ruleset.link_type_ref === linkType);
  if (matches.length !== 1) throw new Error(`Link type ${linkType} must resolve to exactly one Ruleset, found ${matches.length}`);
  const colorSpace = colorSpaceMap().get(matches[0].color_space_ref);
  if (!colorSpace) throw new Error(`ColorSpace unresolved: ${matches[0].color_space_ref}`);
  const rgb = colorSpace.colors[variant];
  if (!Array.isArray(rgb) || rgb.length !== 3) throw new Error(`ColorSpace ${colorSpace.id}.${variant} must be [r,g,b]`);
  return rgb.map(Number);
}
function linkTypeOrder(types) {
  const order = new Map();
  let index = 0;
  for (const ruleset of assertWorkspace().rulesets) {
    if (ruleset.property_type_ref !== 'link') continue;
    if (!order.has(ruleset.link_type_ref)) order.set(ruleset.link_type_ref, index++);
  }
  return [...types].sort((left, right) => {
    if (!order.has(left) || !order.has(right)) throw new Error(`Link type order unresolved: ${left}, ${right}`);
    return order.get(left) - order.get(right);
  });
}

function propertyBoxBottom(entity) {
  let bottom = entity.position[1] - nodeHalfSize();
  const items = propertyGroups(canonicalIndex()).get(entity.id) ?? [];
  if (!items.length) return bottom;
  const layout = propsListLayout(entity, items);
  return Math.min(bottom, layout.attachmentCenter[1] - layout.attachmentHeight / 2);
}

function linkSlots() {
  const links = activeLinkProperties();
  const byEntity = new Map();
  const groups = entityId => {
    if (!byEntity.has(entityId)) byEntity.set(entityId, { out: new Set(), in: new Set() });
    return byEntity.get(entityId);
  };
  for (const { property } of links) {
    const linkType = property.value.link_type_ref;
    const source = entityForCanonicalRef(property.value.child_ref);
    const target = entityForCanonicalRef(property.value.parent_ref);
    if (!source || !target) throw new Error(`visual endpoint unresolved for ${property.id}`);
    groups(source.id).out.add(linkType);
    groups(target.id).in.add(linkType);
  }

  const spacing = linkSettings().anchor_spacing * nodeMasterSize();
  const gap = linkSettings().anchor_offset * nodeMasterSize();
  if (spacing <= 0 || gap <= 0) throw new Error('Link anchor spacing and offset must be positive');

  const ports = new Map();
  const placeRow = (entity, direction, types, y) => {
    const ordered = linkTypeOrder(types);
    const firstX = entity.position[0] - (ordered.length - 1) * spacing / 2;
    ordered.forEach((linkType, index) => {
      ports.set(`${entity.id}\u0000${direction}\u0000${linkType}`, [firstX + index * spacing, y, entity.position[2]]);
    });
  };

  for (const entity of assertWorkspace().entities) {
    const typed = byEntity.get(entity.id);
    if (!typed) continue;
    placeRow(entity, 'out', typed.out, entity.position[1] + nodeHalfSize() + gap);
    placeRow(entity, 'in', typed.in, propertyBoxBottom(entity) - gap);
  }

  const slots = new Map();
  for (const { property } of links) {
    const linkType = property.value.link_type_ref;
    const source = entityForCanonicalRef(property.value.child_ref);
    const target = entityForCanonicalRef(property.value.parent_ref);
    const out = ports.get(`${source.id}\u0000out\u0000${linkType}`);
    const incoming = ports.get(`${target.id}\u0000in\u0000${linkType}`);
    if (!out || !incoming) throw new Error(`typed Link ports unresolved for ${property.id}`);
    slots.set(`${property.id}:out`, out);
    slots.set(`${property.id}:in`, incoming);
  }
  linkProjection.ports = ports;
  return slots;
}

function flowProgress(property, time) {
  let state = linkProjection.flowPhases.get(property.id);
  if (!state) {
    state = { phase: 0, time };
    linkProjection.flowPhases.set(property.id, state);
  }
  const dt = Math.max(0, (time - state.time) / 1000);
  const speed = requiredNumber(linkSettings(), 'base_flow_speed', 'settings.link_visualization');
  if (!Number.isFinite(speed) || speed < 0) throw new Error('Link flow speed must be a non-negative number');
  state.phase = (state.phase + dt * speed) % 1;
  state.time = time;
  return state.phase;
}

function drawGenericLinks3D(time) {
  if (!ws) return;
  const slots = linkSlots();
  const width = linkSettings().flow_width;
  if (!Number.isFinite(width) || width <= 0) throw new Error('settings.link_visualization.flow_width must be positive');
  const pulseRadius = Math.max(.025, width * .14) * nodeMasterSize();

  for (const { property } of activeLinkProperties()) {
    const start = slots.get(`${property.id}:out`);
    const end = slots.get(`${property.id}:in`);
    if (!start || !end) continue;
    drawLine(start, end, linkProjectionRgb(property, 'base'));
    const progress = flowProgress(property, time);
    const pulse = V.add(start, V.mul(V.sub(end, start), progress));
    drawBox(pulse, [pulseRadius, pulseRadius, pulseRadius], linkProjectionRgb(property, 'flow'));
  }

  const portRadius = .055 * nodeMasterSize();
  for (const [key, world] of linkProjection.ports) {
    const [, direction, linkType] = key.split('\u0000');
    const color = linkTypeRgb(linkType);
    drawBox(world, [portRadius, portRadius, portRadius], color, direction === 'in');
  }
}

function drawLinkProjection3D(time) {
  drawGenericLinks3D(time);
}

if (!window.StructureRenderPipeline) throw new Error('Structure render pipeline must load before link projection');
window.StructureRenderPipeline.addPass('link-projection', context => {
  if (ws) drawLinkProjection3D(context.timestamp);
}, 200);
