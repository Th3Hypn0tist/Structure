// Canonical Link overlay. Hierarchy controls node topology/layout, never Link visibility.
import { Vec3 as V, service, linkSettings, nodeMasterSize } from './structure_runtime.js';
import { Drawing } from './drawing.js';
import { ProjectionLanguage } from './projection_language.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { StructureRenderPipeline } from './render_pipeline.js';

const phases = new Map();

function endpointNode(scene, ref) {
  if (typeof ref !== 'string' || !ref) return null;
  return scene.nodes.find(node =>
    node.canonical_ref === ref
    || node.canonical_binding_ref === ref
    || node.identity_ref === ref
    || (Array.isArray(node.cw_property_refs) && node.cw_property_refs.includes(ref))
  ) || null;
}
function relationDirection(record) {
  if (record.link_type_ref === 'dependency') {
    return { sourceRef: record.child_ref, targetRef: record.parent_ref };
  }
  return { sourceRef: record.parent_ref, targetRef: record.child_ref };
}
function relationId(record, index) {
  return record.property_id || `canonical:${record.link_type_ref}:${record.parent_ref}:${record.child_ref}:${index}`;
}
function phaseFor(id, time) {
  let phase = phases.get(id);
  if (!phase) {
    phase = { value: 0, time };
    phases.set(id, phase);
  }
  const dt = Math.max(0, (time - phase.time) / 1000);
  const speed = Number(linkSettings().base_flow_speed);
  if (!Number.isFinite(speed) || speed < 0) throw new Error('Canonical Link flow speed must be non-negative');
  phase.value = (phase.value + dt * speed) % 1;
  phase.time = time;
  return phase.value;
}
function particleCount(start, end) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
  const spacing = Math.max(.18, .42 * nodeMasterSize());
  return Math.max(8, Math.min(26, Math.ceil(length / spacing)));
}
function relationColor(record, variant) {
  try {
    return ProjectionLanguage.linkTypeRgb(record.link_type_ref, variant, record.ruleset_ref || null);
  } catch {
    return ProjectionLanguage.colors.structural;
  }
}
function drawFlow(start, end, record, id, time) {
  const phase = phaseFor(id, time);
  const count = particleCount(start, end);
  const delta = V.sub(end, start);
  const radius = Math.max(.006, Number(linkSettings().flow_width) * .032) * nodeMasterSize();
  const color = relationColor(record, 'flow');
  for (let index = 0; index < count; index++) {
    const progress = (phase + index / count) % 1;
    const point = V.add(start, V.mul(delta, progress));
    Drawing.box(point, [radius, radius, radius], color);
  }
}
function canonicalRelationsForScene(scene, model) {
  const alreadyRendered = new Set(
    scene.links
      .map(link => link.source_link_projection_id || link.projection_id)
      .filter(Boolean),
  );
  const result = [];
  (model?.canonical_relation_records || []).forEach((record, index) => {
    if (!record || record.endpoint_resolution_state !== 'RESOLVED') return;
    const linkType = record.link_type_ref;
    if (typeof linkType !== 'string' || !linkType || !ProjectionVisibility.isProjectedLinkVisible(linkType)) return;
    const id = relationId(record, index);
    if (alreadyRendered.has(id)) return;
    const direction = relationDirection(record);
    const source = endpointNode(scene, direction.sourceRef);
    const target = endpointNode(scene, direction.targetRef);
    if (!source || !target || source.projection_id === target.projection_id) return;
    result.push({ id, record, source, target });
  });
  return result;
}
function drawCanonicalLinkOverlay(time = performance.now()) {
  const host = service('workspaceSources', false);
  if (!host) return;
  for (const scene of host.sourceScenes()) {
    const model = host.projections.get(scene.source_id);
    if (!model) continue;
    for (const relation of canonicalRelationsForScene(scene, model)) {
      const start = relation.source.position;
      const end = relation.target.position;
      Drawing.line(start, end, relationColor(relation.record, 'base'));
      drawFlow(start, end, relation.record, relation.id, time);
    }
  }
}

StructureRenderPipeline.addPass('canonical-link-overlay', context => drawCanonicalLinkOverlay(context.timestamp), 150);

export const CanonicalLinkOverlay = Object.freeze({
  endpointNode,
  relationDirection,
  canonicalRelationsForScene,
  draw: drawCanonicalLinkOverlay,
  phases,
});
