// Direct Link authoring gesture over projected CW nodes.
// Authoring sockets are transient view geometry only. The accepted result is always a canonical Link Property.
import { Drawing } from './drawing.js';
import { linkSettings, nodeMasterSize, status, fetchJson } from './structure_runtime.js';
import { canvas, project } from './scene_view.js';
import { WorkspaceSources } from './cw_sources.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { reportStructureError } from './ui_shell.js';

const gesture = {
  active: false,
  source_id: null,
  owner_entity_ref: null,
  property_id: null,
  rule: null,
  additional: null,
  stage: null,
  visual_source_ref: null,
  visual_target_ref: null,
  hit_targets: [],
};

function reset() {
  gesture.active = false;
  gesture.source_id = null;
  gesture.owner_entity_ref = null;
  gesture.property_id = null;
  gesture.rule = null;
  gesture.additional = null;
  gesture.stage = null;
  gesture.visual_source_ref = null;
  gesture.visual_target_ref = null;
  gesture.hit_targets.length = 0;
  StructureRenderBatch.invalidate('cw_link_gesture_reset');
}
function cancel(message = 'CW Link authoring cancelled') { reset(); status(message); }
function begin({ source_id, owner_entity_ref, property_id, rule, additional = {} }) {
  if (!source_id || !owner_entity_ref || !property_id) throw new Error('CW Link gesture requires source, owner and Property id');
  if (!rule?.id || !rule?.link_type_ref) throw new Error('CW Link gesture requires a package-derived Link Ruleset');
  if (!additional || Array.isArray(additional) || typeof additional !== 'object') throw new Error('CW Link gesture additional fields must be an object');
  for (const reserved of ['link_type_ref', 'parent_ref', 'child_ref', 'properties']) {
    if (reserved in additional) throw new Error(`CW Link additional fields must not override ${reserved}`);
  }
  gesture.active = true;
  gesture.source_id = source_id;
  gesture.owner_entity_ref = owner_entity_ref;
  gesture.property_id = property_id;
  gesture.rule = { ...rule };
  gesture.additional = { ...additional };
  gesture.stage = 'source';
  gesture.visual_source_ref = null;
  gesture.visual_target_ref = null;
  gesture.hit_targets.length = 0;
  StructureRenderBatch.invalidate(`cw_link_gesture_begin:${rule.link_type_ref}`);
  status(`CW Link ${rule.link_type_ref} · click TOP socket for visual source · Esc cancels`);
}
function socketMetrics() {
  const master = nodeMasterSize();
  const offset = Number(linkSettings().anchor_offset) * master;
  if (!(offset > 0)) throw new Error('Link anchor offset must be positive');
  const radius = Math.max(.075, .085 * master);
  return { offset: offset * 1.35, half: [radius, radius, radius] };
}
function socketCenter(node, stage, metrics) {
  const y = stage === 'source'
    ? node.position[1] + node.half_size[1] + metrics.offset
    : node.position[1] - node.half_size[1] - metrics.offset;
  return [node.position[0], y, node.position[2]];
}
function socketColor(stage) { return stage === 'source' ? [0.18, 0.72, 0.92] : [0.92, 0.54, 0.18]; }
function drawSockets() {
  gesture.hit_targets.length = 0;
  if (!gesture.active) return;
  const metrics = socketMetrics();
  for (const scene of WorkspaceSources.sourceScenes()) {
    if (scene.source_id !== gesture.source_id) continue;
    for (const node of scene.nodes || []) {
      if (typeof node?.canonical_ref !== 'string' || !node.canonical_ref) continue;
      const center = socketCenter(node, gesture.stage, metrics);
      Drawing.box(center, metrics.half, socketColor(gesture.stage));
      gesture.hit_targets.push({ ref: node.canonical_ref, projection_instance_id: scene.projection_instance_id, center });
    }
  }
}
function pickSocket(clientX, clientY) {
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const radius = 15 * density;
  let winner = null;
  let best = Infinity;
  for (const target of gesture.hit_targets) {
    const screen = project(target.center);
    if (!screen) continue;
    const distance = Math.hypot(screen[0] - x, screen[1] - y);
    if (distance > radius) continue;
    const score = distance + Math.max(0, Number(screen[2]) || 0) * .001;
    if (score < best) { winner = target; best = score; }
  }
  return winner;
}
function canonicalEndpoints() {
  const visualSource = gesture.visual_source_ref;
  const visualTarget = gesture.visual_target_ref;
  if (!visualSource || !visualTarget) throw new Error('CW Link gesture endpoints are incomplete');
  if (gesture.rule.link_type_ref === 'dependency') return { parent_ref: visualTarget, child_ref: visualSource };
  return { parent_ref: visualSource, child_ref: visualTarget };
}
async function commitLink() {
  const endpoints = canonicalEndpoints();
  const property = {
    id: gesture.property_id,
    property_type_ref: 'link',
    ruleset_ref: gesture.rule.id,
    status: 'unlocked',
    value: {
      link_type_ref: gesture.rule.link_type_ref,
      ...endpoints,
      ...gesture.additional,
      properties: {},
    },
  };
  const sourceId = gesture.source_id;
  const ownerRef = gesture.owner_entity_ref;
  const propertyId = gesture.property_id;
  const payload = await fetchJson('/api/cw/property/create', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, owner_entity_ref: ownerRef, property }),
  });
  if (!payload?.projection) throw new Error('CW Link authoring response is missing projection');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  reset();
  status(`CW Link created: ${propertyId}`);
}
function handleSocketClick(event) {
  if (!gesture.active || event.button !== 0) return false;
  const target = pickSocket(event.clientX, event.clientY);
  if (!target) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (gesture.stage === 'source') {
    gesture.visual_source_ref = target.ref;
    gesture.stage = 'target';
    StructureRenderBatch.invalidate('cw_link_gesture_target_stage');
    status(`CW Link ${gesture.rule.link_type_ref} · source ${target.ref} · click BOTTOM socket for visual target`);
    return true;
  }
  gesture.visual_target_ref = target.ref;
  commitLink().catch(error => {
    reportStructureError(error, { type: 'cw_link_authoring' });
    cancel(`CW Link rejected: ${error.message}`);
  });
  return true;
}

canvas.addEventListener('mousedown', handleSocketClick, true);
window.addEventListener('keydown', event => {
  if (!gesture.active || event.key !== 'Escape') return;
  event.preventDefault();
  cancel();
}, true);
StructureRenderPipeline.addPass('cw-link-authoring-sockets', drawSockets, 180);

export const CWLinkGesture = Object.freeze({ state: gesture, begin, cancel, reset, pickSocket, canonicalEndpoints });
