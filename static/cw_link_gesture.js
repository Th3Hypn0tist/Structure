// Direct Link authoring gesture over projected CW Entity and Property surfaces.
// Authoring sockets are transient view geometry only. The accepted result is always a canonical Link Property.
import { Drawing } from './drawing.js';
import { linkSettings, nodeMasterSize, status, fetchJson, state } from './structure_runtime.js';
import { canvas, project } from './scene_view.js';
import { WorkspaceSources } from './cw_sources.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { ProjectionLanguage } from './projection_language.js';
import { reportStructureError } from './ui_shell.js';
import {isLogicEntityRef,mentionsLogic,isRulesetContext} from './cw/ruleset_scope.js';
import { prepareDependencyLink } from './cw/dependency_link.js';
import { commitCwOperation } from './cw/operations.js';
import { resolveCanonicalLinkOwner,encodeCanonicalLinkEndpoint }
  from './cw/link_owner.js';

const gesture = {
  active: false,
  source_id: null,
  owner_entity_ref: null,
  property_id: null,
  rule: null,
  additional: null,
  stage: null,
  visual_source_endpoint: null,
  visual_target_endpoint: null,
  hit_targets: [],
  ruleset_context: 'general',
  expected_revision: null,
  committing: false,
};

function reset() {
  gesture.active = false;
  gesture.source_id = null;
  gesture.owner_entity_ref = null;
  gesture.property_id = null;
  gesture.rule = null;
  gesture.additional = null;
  gesture.stage = null;
  gesture.visual_source_endpoint = null;
  gesture.visual_target_endpoint = null;
  gesture.hit_targets.length = 0;
  gesture.ruleset_context='general';
  gesture.expected_revision=null;
  gesture.committing=false;
  StructureRenderBatch.invalidate('cw_link_gesture_reset');
}
function cancel(message = 'CW Link authoring cancelled') {
  if(gesture.committing)return status('CW Link commit is in progress');
  reset();status(message);
}
function begin({ source_id, owner_entity_ref, property_id, rule,
  additional = {}, expected_revision = null }) {
  if(gesture.committing)throw Error('CW Link commit is in progress');
  if (!source_id || !owner_entity_ref || !property_id) throw new Error('CW Link gesture requires source, owner and Property id');
  if (!rule?.id || !rule?.link_type_ref) throw new Error('CW Link gesture requires a package-derived Link Ruleset');
  if (!additional || Array.isArray(additional) || typeof additional !== 'object') throw new Error('CW Link gesture additional fields must be an object');
  for (const reserved of ['link_type_ref', 'parent_ref', 'child_ref', 'properties']) {
    if (reserved in additional) throw new Error(`CW Link additional fields must not override ${reserved}`);
  }
  const scope=state.workspace?.sources
    ?.find(source=>source.id===source_id)?.ruleset_context??'general';
  if(!isRulesetContext(scope)
    &&(isLogicEntityRef(owner_entity_ref)||mentionsLogic(additional)))
    throw Error('#LOGIC Link authoring requires CW Ruleset context');
  // Freeze the revision before any endpoint selection or further user edits.
  const revision=expected_revision??WorkspaceSources.acceptedSourceRevision(source_id);
  if(typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))
    throw Error('CW Link authoring requires an accepted source revision');
  // Rejected gestures must not leave an active half-constructed operation.
  gesture.active = true;
  gesture.expected_revision=revision;
  gesture.source_id = source_id;
  gesture.owner_entity_ref = owner_entity_ref;
  gesture.property_id = property_id;
  gesture.ruleset_context=scope;
  gesture.rule = { ...rule };
  gesture.additional = { ...additional };
  gesture.stage = 'source';
  gesture.visual_source_endpoint = null;
  gesture.visual_target_endpoint = null;
  gesture.hit_targets.length = 0;
  StructureRenderBatch.invalidate(`cw_link_gesture_begin:${rule.link_type_ref}`);
  status(`CW Link ${rule.link_type_ref} · click visual source Entity/Property · Esc cancels`);
}
function socketMetrics() {
  const master = nodeMasterSize();
  const offset = Number(linkSettings().anchor_offset) * master;
  if (!(offset > 0)) throw new Error('Link anchor offset must be positive');
  const radius = Math.max(.075, .085 * master);
  return { offset: offset * 1.35, half: [radius, radius, radius], surfaceHalf: [radius * .72, radius * .72, radius * .72] };
}
function entitySocketCenter(node, stage, metrics) {
  const y = stage === 'source'
    ? node.position[1] + node.half_size[1] + metrics.offset
    : node.position[1] - node.half_size[1] - metrics.offset;
  return [node.position[0], y, node.position[2]];
}
function socketColor(stage, kind) {
  if (kind === 'property') return stage === 'source' ? [0.38, 0.82, 0.98] : [0.98, 0.66, 0.30];
  return stage === 'source' ? [0.18, 0.72, 0.92] : [0.92, 0.54, 0.18];
}
function propertyTarget(ownerEntityRef, propertyId, center, projectionInstanceId) {
  return {
    kind: 'property', owner_entity_ref: ownerEntityRef, property_id: propertyId,
    center, projection_instance_id: projectionInstanceId,
  };
}
function entityTarget(entityRef, center, projectionInstanceId) {
  return { kind: 'entity', entity_ref: entityRef, center, projection_instance_id: projectionInstanceId };
}
function pushPropertyTargets(node, scene, metrics) {
  const owner = node.canonical_ref;
  if (typeof owner !== 'string' || !owner) return;

  for (const row of ProjectionLanguage.eventSideItemLayout(node, node.event_surfaces || [])) {
    const propertyId = row.surface?.event_property_id;
    if (typeof propertyId !== 'string' || !propertyId) continue;
    Drawing.box(row.center, metrics.surfaceHalf, socketColor(gesture.stage, 'property'));
    gesture.hit_targets.push(propertyTarget(owner, propertyId, row.center, scene.projection_instance_id));
  }
  for (const row of ProjectionLanguage.propertySideItemLayout(node, node.property_surfaces || [])) {
    const propertyId = row.surface?.property_id || row.surface?.id;
    if (typeof propertyId !== 'string' || !propertyId) continue;
    Drawing.box(row.center, metrics.surfaceHalf, socketColor(gesture.stage, 'property'));
    gesture.hit_targets.push(propertyTarget(owner, propertyId, row.center, scene.projection_instance_id));
  }
  const fold = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces || [], new Set());
  for (const row of fold?.rows || []) {
    if (row.variable) continue;
    const propertyId = row.surface?.function_property_id;
    if (typeof propertyId !== 'string' || !propertyId) continue;
    Drawing.box(row.center, metrics.surfaceHalf, socketColor(gesture.stage, 'property'));
    gesture.hit_targets.push(propertyTarget(owner, propertyId, row.center, scene.projection_instance_id));
  }
}
function drawSockets() {
  gesture.hit_targets.length = 0;
  if (!gesture.active) return;
  const metrics = socketMetrics();
  for (const scene of WorkspaceSources.sourceScenes()) {
    if (scene.source_id !== gesture.source_id) continue;
    for (const node of scene.nodes || []) {
      if (typeof node?.canonical_ref !== 'string' || !node.canonical_ref) continue;
      const center = entitySocketCenter(node, gesture.stage, metrics);
      Drawing.box(center, metrics.half, socketColor(gesture.stage, 'entity'));
      gesture.hit_targets.push(entityTarget(node.canonical_ref, center, scene.projection_instance_id));
      pushPropertyTargets(node, scene, metrics);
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
function canonicalEndpoint(target) {
  if (!target || typeof target !== 'object') throw new Error('CW Link endpoint target missing');
  if (target.kind === 'entity') return target.entity_ref;
  if (target.kind !== 'property') throw new Error(`Unsupported CW Link endpoint kind: ${target.kind}`);
  if (target.owner_entity_ref === gesture.owner_entity_ref) return target.property_id;
  return { entity_ref: target.owner_entity_ref, property_ref: target.property_id };
}
function resolvedTargetIdentity(target) {
  if(target?.kind==='entity'&&typeof target.entity_ref==='string'
    &&target.entity_ref)
    return {type:'main',entity_ref:target.entity_ref};
  if(target?.kind==='property'&&typeof target.owner_entity_ref==='string'
    &&target.owner_entity_ref&&typeof target.property_id==='string'
    &&target.property_id)
    return {type:'prop',entity_ref:target.owner_entity_ref,
      property_ref:target.property_id};
  throw Error('CW Link requires an exact Entity or owner-scoped Property target');
}
function endpointLabel(target) {
  if (target?.kind === 'entity') return target.entity_ref;
  if (target?.kind === 'property') return `${target.owner_entity_ref}/${target.property_id}`;
  return '?';
}
function canonicalEndpoints() {
  const visualSource = gesture.visual_source_endpoint;
  const visualTarget = gesture.visual_target_endpoint;
  if (!visualSource || !visualTarget) throw new Error('CW Link gesture endpoints are incomplete');
  const source = canonicalEndpoint(visualSource);
  const target = canonicalEndpoint(visualTarget);
  if (gesture.rule.link_type_ref === 'dependency') return { parent_ref: target, child_ref: source };
  return { parent_ref: source, child_ref: target };
}
async function commitLink() {
  if(gesture.committing)return;
  gesture.committing=true;
  try {
  const endpoints = canonicalEndpoints();
  const currentScope=state.workspace?.sources
    ?.find(source=>source.id===gesture.source_id)?.ruleset_context??'general';
  if(!isRulesetContext(currentScope)
    &&(isLogicEntityRef(gesture.owner_entity_ref)
      ||mentionsLogic(endpoints)||mentionsLogic(gesture.additional)))
    throw Error('#LOGIC Link authoring requires CW Ruleset context');
  const sourceId=gesture.source_id;
  const propertyId=gesture.property_id;
  let ownerRef=gesture.owner_entity_ref;
  let property;
  if(gesture.rule.link_type_ref==='dependency'){
    // Visual source/target orientation is not canonical Link ownership.
    const records=WorkspaceSources.projections.get(sourceId)
      ?.canonical_property_records??[];
    const draft=prepareDependencyLink({
      provider_entity_ref:endpoints.parent_ref,
      dependent_entity_ref:endpoints.child_ref,
      rule:gesture.rule,property_id:propertyId,
      existing_properties:records.filter(item=>
        item.owner_entity_ref===endpoints.child_ref)
        .map(item=>({id:item.property_id,
          property_type_ref:item.property_type_ref,
          ruleset_ref:item.ruleset_ref,value:item.value})),
      extra_value_fields:gesture.additional,
    });
    if(draft.existing){
      reset();
      status('Canonical dependency already exists: '+
        draft.owner_entity_ref+'/'+draft.property_ref);
      return;
    }
    ownerRef=draft.owner_entity_ref;
    property=draft.property;
  }else{
    // Resolve ownership before encoding owner-local Property refs.
    // The selected UI Entity is not an authority for other Link types.
    const parent=resolvedTargetIdentity(gesture.visual_source_endpoint);
    const child=resolvedTargetIdentity(gesture.visual_target_endpoint);
    ownerRef=resolveCanonicalLinkOwner(gesture.rule,parent,child);
    if(!isRulesetContext(currentScope)&&isLogicEntityRef(ownerRef))
      throw Error('#LOGIC Link authoring requires CW Ruleset context');
    const canonical={
      parent_ref:encodeCanonicalLinkEndpoint(parent,ownerRef),
      child_ref:encodeCanonicalLinkEndpoint(child,ownerRef),
    };
    property={
      id:propertyId,property_type_ref:'link',
      ruleset_ref:gesture.rule.id,status:'unlocked',
      value:{link_type_ref:gesture.rule.link_type_ref,
        ...canonical,...gesture.additional,properties:{}},
    };
  }
  const payload=await commitCwOperation('create_property',{
    source_id:sourceId,expected_revision:gesture.expected_revision,
    owner_entity_ref:ownerRef,property,
  });
  if (!payload?.projection) throw new Error('CW Link authoring response is missing projection');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  reset();
  status(`CW Link created: ${ownerRef} / ${propertyId}`);
  } finally { gesture.committing=false; }
}
function handleSocketClick(event) {
  if (!gesture.active || event.button !== 0) return false;
  if(gesture.committing){
    event.preventDefault();event.stopImmediatePropagation();return true;
  }
  const target = pickSocket(event.clientX, event.clientY);
  if (!target) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (gesture.stage === 'source') {
    gesture.visual_source_endpoint = target;
    gesture.stage = 'target';
    StructureRenderBatch.invalidate('cw_link_gesture_target_stage');
    status(`CW Link ${gesture.rule.link_type_ref} · source ${endpointLabel(target)} · click visual target Entity/Property`);
    return true;
  }
  gesture.visual_target_endpoint = target;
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

export const CWLinkGesture = Object.freeze({
  state: gesture, begin, cancel, reset, pickSocket, canonicalEndpoint, canonicalEndpoints,
});
