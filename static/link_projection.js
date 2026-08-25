// Generic structural Link projection. Event causality remains separate.
import {
  Vec3 as V, state, assertWorkspace, rulesetMap, colorSpaceMap, entityForCanonicalRef,
  linkSettings, nodeMasterSize, nodeHalfSize,
} from './structure_runtime.js';
import { drawLine, drawBox } from './app.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { propertyGroups, propsListLayout } from './causal_projection.js';
import { canonicalIndex } from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';

const linkProjection = { ports: new Map(), phases: new Map() };

function linkProjectionRgb(property, variant) {
  const ruleset = rulesetMap().get(property.ruleset_ref);
  if (!ruleset) throw new Error(`Ruleset unresolved: ${property.ruleset_ref}`);
  const colorSpace = colorSpaceMap().get(ruleset.color_space_ref);
  if (!colorSpace) throw new Error(`ColorSpace unresolved: ${ruleset.color_space_ref}`);
  const rgb = colorSpace.colors[variant];
  if (!Array.isArray(rgb) || rgb.length !== 3) throw new Error(`ColorSpace ${colorSpace.id}.${variant} must be [r,g,b]`);
  return rgb.map(Number);
}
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
  const links = ProjectionVisibility.activeLinkProperties();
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
    ordered.forEach((linkType, index) => ports.set(`${entity.id}\u0000${direction}\u0000${linkType}`, [firstX + index * spacing, y, entity.position[2]]));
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
function structuralFlowPhase(property, time) {
  let phase = linkProjection.phases.get(property.id);
  if (!phase) {
    phase = { phase: 0, time };
    linkProjection.phases.set(property.id, phase);
  }
  const dt = Math.max(0, (time - phase.time) / 1000);
  const speed = Number(linkSettings().base_flow_speed);
  if (!Number.isFinite(speed) || speed < 0) throw new Error('Link flow speed must be a non-negative number');
  phase.phase = (phase.phase + dt * speed) % 1;
  phase.time = time;
  return phase.phase;
}
function structuralParticleCount(start, end) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
  const spacing = Math.max(.18, .42 * nodeMasterSize());
  return Math.max(8, Math.min(26, Math.ceil(length / spacing)));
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
function drawGenericLinks3D(time) {
  if (!state.workspace) return;
  const slots = linkSlots();
  const width = Number(linkSettings().flow_width);
  if (!Number.isFinite(width) || width <= 0) throw new Error('settings.link_visualization.flow_width must be positive');
  const size = nodeMasterSize();
  const structuralRadius = Math.max(.006, width * .032) * size;
  for (const { property } of ProjectionVisibility.activeLinkProperties()) {
    const start = slots.get(`${property.id}:out`);
    const end = slots.get(`${property.id}:in`);
    if (!start || !end) continue;
    drawLine(start, end, linkProjectionRgb(property, 'base'));
    drawStructuralFlowSamples(start, end, property, time, structuralRadius);
  }
  const portRadius = .055 * size;
  for (const [key, world] of linkProjection.ports) {
    const [, direction, linkType] = key.split('\u0000');
    drawBox(world, [portRadius, portRadius, portRadius], linkTypeRgb(linkType), direction === 'in');
  }
}

StructureRenderPipeline.addPass('link-projection', context => { if (state.workspace) drawGenericLinks3D(context.timestamp); }, 200);

export const StructureLinkProjection = Object.freeze({
  state: linkProjection,
  slots: linkSlots,
  draw: drawGenericLinks3D,
  rgb: linkProjectionRgb,
  typeRgb: linkTypeRgb,
  particleCount: structuralParticleCount,
  flowPhase: structuralFlowPhase,
});
export { linkProjection, linkProjectionRgb, linkTypeRgb, linkSlots, drawGenericLinks3D, structuralParticleCount, structuralFlowPhase };
