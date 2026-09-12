// Canonical Link overlay compatibility surface.
// Mounted CW canonical Links are rendered by repository_projection_renderer.js.
// This module intentionally owns no render pass so one canonical Link has one visual path.
import { ProjectionVisibility } from './projection_visibility.js';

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
  return { sourceRef: record.parent_ref, targetRef: record.child_ref };
}
function relationId(record, index) {
  return record.property_id || `canonical:${record.link_type_ref}:${record.parent_ref}:${record.child_ref}:${index}`;
}
function canonicalRelationsForScene(scene, model, instance = scene?.projection_abstraction || null) {
  const result = [];
  (model?.canonical_relation_records || []).forEach((record, index) => {
    if (!record || record.endpoint_resolution_state !== 'RESOLVED') return;
    const linkType = record.link_type_ref;
    if (typeof linkType !== 'string' || !linkType || !ProjectionVisibility.isProjectedLinkVisible(linkType, record.ruleset_ref || null, instance)) return;
    const direction = relationDirection(record);
    const source = endpointNode(scene, direction.sourceRef);
    const target = endpointNode(scene, direction.targetRef);
    if (!source || !target || source.projection_id === target.projection_id) return;
    result.push({ id: relationId(record, index), record, source, target });
  });
  return result;
}
function drawCanonicalLinkOverlay() {
  // Deliberate no-op. repository_projection_renderer.js is the single mounted
  // canonical Link renderer and owns base geometry plus flow animation.
}

export const CanonicalLinkOverlay = Object.freeze({
  endpointNode,
  relationDirection,
  canonicalRelationsForScene,
  draw: drawCanonicalLinkOverlay,
});
