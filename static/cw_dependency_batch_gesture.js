// Atomic dependency authoring for multiple selected dependent Entities.
// Each dependent owns its own owner-local Link Property. Provider/members topology
// never determines Link ownership. Gesture state is transient presentation only.
import { Drawing } from './drawing.js';
import {linkSettings,nodeMasterSize,state,status} from './structure_runtime.js';
import { canvas, project } from './scene_view.js';
import { WorkspaceSources } from './cw_sources.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import {prepareCanonicalLink} from './cw/link_draft.js';
import { commitCwOperation } from './cw/operations.js';
import { reportStructureError } from './ui_shell.js';
import {isLogicEntityRef,isRulesetContext} from './cw/ruleset_scope.js';

const gesture = {
  active: false,
  source_id: null,
  dependent_entity_refs: [],
  rule: null,
  expected_revision: null,
  committing: false,
  hit_targets: [],
};

function reset() {
  gesture.active = false;
  gesture.source_id = null;
  gesture.dependent_entity_refs = [];
  gesture.rule = null;
  gesture.expected_revision = null;
  gesture.committing = false;
  gesture.hit_targets.length = 0;
  StructureRenderBatch.invalidate('cw_dependency_batch_reset');
}
function cancel(message = 'Batch dependency authoring cancelled') {
  if(gesture.committing)return status('Batch dependency commit is in progress');
  reset();status(message);
}

function selectedDependents() {
  const byEntity = new Map();
  let sourceId = null;
  for (const renderId of state.selectedProjectionIds) {
    const context = WorkspaceSources.projectionContextForRenderId(renderId);
    const entityRef = context?.node?.canonical_ref;
    const itemSourceId = context?.instance?.source_id;
    if (typeof entityRef !== 'string' || !entityRef || typeof itemSourceId !== 'string' || !itemSourceId) continue;
    if (sourceId !== null && sourceId !== itemSourceId) throw new Error('Batch dependency selection must belong to one CW source');
    sourceId = itemSourceId;
    byEntity.set(entityRef, { entity_ref: entityRef, source_id: itemSourceId, model: context.model });
  }
  if (!sourceId || !byEntity.size) throw new Error('Select one or more canonical dependent Entities first');
  const scope=state.workspace?.sources
    ?.find(source=>source.id===sourceId)?.ruleset_context??'general';
  if(!isRulesetContext(scope)&&[...byEntity.keys()].some(isLogicEntityRef))
    throw Error('#LOGIC dependency authoring requires CW Ruleset context');
  return { source_id: sourceId, dependents: [...byEntity.values()] };
}

function dependencyRule(model) {
  const rules = (model?.authoring_catalog?.link_rulesets || []).filter(rule => rule?.link_type_ref === 'dependency');
  if (rules.length !== 1) throw new Error(`Package Format must expose exactly one dependency Link Ruleset; found ${rules.length}`);
  return rules[0];
}

function begin() {
  if(gesture.committing)throw Error('Batch dependency commit is in progress');
  const selection = selectedDependents();
  const first = selection.dependents[0];
  const rule = dependencyRule(first.model);
  gesture.active = true;
  gesture.source_id = selection.source_id;
  gesture.expected_revision = WorkspaceSources.acceptedSourceRevision(selection.source_id);
  gesture.dependent_entity_refs = selection.dependents.map(item => item.entity_ref).sort();
  gesture.rule = { ...rule };
  gesture.hit_targets.length = 0;
  StructureRenderBatch.invalidate('cw_dependency_batch_begin');
  status(`Batch dependency · ${gesture.dependent_entity_refs.length} dependent${gesture.dependent_entity_refs.length === 1 ? '' : 's'} · click provider · Esc cancels`);
  return { ...gesture, dependent_entity_refs: [...gesture.dependent_entity_refs] };
}

function socketMetrics() {
  const master = nodeMasterSize();
  const offset = Number(linkSettings().anchor_offset) * master;
  if (!(offset > 0)) throw new Error('Link anchor offset must be positive');
  const radius = Math.max(.08, .09 * master);
  return { offset: offset * 1.35, half: [radius, radius, radius] };
}
function providerSocketCenter(node, metrics) {
  // Dependency visual flow is dependent -> provider, so provider is visual target/bottom socket.
  return [node.position[0], node.position[1] - node.half_size[1] - metrics.offset, node.position[2]];
}
function drawSockets() {
  gesture.hit_targets.length = 0;
  if (!gesture.active) return;
  const metrics = socketMetrics();
  for (const scene of WorkspaceSources.sourceScenes()) {
    if (scene.source_id !== gesture.source_id) continue;
    for (const node of scene.nodes || []) {
      if (typeof node?.canonical_ref !== 'string' || !node.canonical_ref) continue;
      const center = providerSocketCenter(node, metrics);
      Drawing.box(center, metrics.half, [0.92, 0.54, 0.18]);
      gesture.hit_targets.push({
        entity_ref: node.canonical_ref,
        projection_instance_id: scene.projection_instance_id,
        center,
      });
    }
  }
}
function pickProvider(clientX, clientY) {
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

function requiredDependencyRef(model, dependentRef) {
  const matches = (model?.canonical_property_records || []).filter(record =>
    record?.owner_entity_ref === dependentRef
    && record?.property_type_ref === 'required_link'
    && record?.value?.link_type_ref === 'dependency'
    && record?.value?.self_endpoint === 'child_ref'
  );
  if (matches.length > 1) throw new Error(`Dependent ${dependentRef} has multiple dependency Required Link contracts`);
  // The canonical value is owner-scoped, never a bare Property id.
  return matches[0]
    ?{entity_ref:dependentRef,required_link_id:matches[0].property_id}
    :null;
}
function operationsForProvider(providerRef) {
  const model=WorkspaceSources.projections.get(gesture.source_id);
  if(!model)throw Error('CW source is not mounted: '+gesture.source_id);
  const records=model.canonical_property_records??[];
  const operations=[];
  for(const dependentRef of gesture.dependent_entity_refs){
    // Keep package-local Required Link binding policy intact until the
    // pinned-vs-mounted schema migration is explicitly specified.
    const requiredLinkRef=requiredDependencyRef(model,dependentRef);
    const draft=prepareCanonicalLink({
      rule:gesture.rule,
      parent:{type:'main',entity_ref:providerRef},
      child:{type:'main',entity_ref:dependentRef},
      owner_entity_ref:dependentRef,
      existing_properties:records.filter(item=>
        item.owner_entity_ref===dependentRef)
        .map(item=>({id:item.property_id,
          property_type_ref:item.property_type_ref,
          ruleset_ref:item.ruleset_ref,value:item.value})),
      extra_value_fields:requiredLinkRef===null?{}
        :{required_link_ref:requiredLinkRef},
    });
    if(!draft.existing)
      operations.push({owner_entity_ref:draft.owner_entity_ref,
        property:draft.property});
  }
  return operations;
}

async function commitProvider(providerRef) {
  if(gesture.committing)return;
  gesture.committing=true;
  try {
  const sourceId = gesture.source_id;
  const scope=state.workspace?.sources?.find(source=>source.id===sourceId)
    ?.ruleset_context??'general';
  if(!isRulesetContext(scope)
    &&(isLogicEntityRef(providerRef)
      ||gesture.dependent_entity_refs.some(isLogicEntityRef)))
    throw Error('#LOGIC dependency authoring requires CW Ruleset context');
  const operations=operationsForProvider(providerRef);
  if(!operations.length){
    reset();status('Every selected dependency already exists');
    return {ok:true,unchanged:true};
  }
  const payload=await commitCwOperation('batch_create_properties',{
    source_id:sourceId,expected_revision:gesture.expected_revision,
    operations,
  });
  if (!payload?.projection) throw new Error('CW dependency batch response is missing projection');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  const count = operations.length;
  const propertyId = operations[0]?.property?.id || 'dependency';
  reset();
  status(`Batch dependency created · ${count} owner-local ${propertyId} Link${count === 1 ? '' : 's'} · provider ${providerRef}`);
  return payload;
  } finally { gesture.committing=false; }
}
function handleClick(event) {
  if (!gesture.active || event.button !== 0) return false;
  if(gesture.committing){
    event.preventDefault();event.stopImmediatePropagation();return true;
  }
  const target = pickProvider(event.clientX, event.clientY);
  if (!target) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  commitProvider(target.entity_ref).catch(error => {
    reportStructureError(error, { type: 'cw_dependency_batch' });
    cancel(`Batch dependency rejected: ${error.message}`);
  });
  return true;
}

canvas.addEventListener('mousedown', handleClick, true);
window.addEventListener('keydown', event => {
  if (!gesture.active || event.key !== 'Escape') return;
  event.preventDefault();
  cancel();
}, true);
StructureRenderPipeline.addPass('cw-dependency-batch-sockets', drawSockets, 181);

export const CWDependencyBatchGesture = Object.freeze({
  state: gesture,
  begin,
  cancel,
  reset,
  selectedDependents,
  dependencyRule,
  requiredDependencyRef,
  operationsForProvider,
  pickProvider,
});
