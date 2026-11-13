// 3D batch authoring of canonical CW Link Properties.
// Gesture geometry selects an explicit parent Entity. All selected child
// Entities are exact source-scoped canonical references. Every result is a
// Property draft; only the existing server CWEditorStore can commit it.
import {Drawing} from './drawing.js';
import {linkSettings,nodeMasterSize,state,status} from './structure_runtime.js';
import {canvas,project} from './scene_view.js';
import {WorkspaceSources} from './cw_sources.js';
import {StructureRenderPipeline} from './render_pipeline.js';
import {StructureRenderBatch} from './structure_render_batch.js';
import {prepareCanonicalLink,resolveCanonicalLinkDraftOwner}
  from './cw/link_draft.js';
import {availableCanonicalLinkBatchRules} from './cw/link_candidates.js';
import {commitCwOperation} from './cw/operations.js';
import {reportStructureError} from './ui_shell.js';
import {isLogicEntityRef,isRulesetContext} from './cw/ruleset_scope.js';

const gesture={
  active:false,committing:false,source_id:null,target_entity_refs:[],
  expected_revision:null,rule:null,relation_label:null,
  generic_owner_slot:null,hit_targets:[],
};
function reset(){
  Object.assign(gesture,{
    active:false,committing:false,source_id:null,target_entity_refs:[],
    expected_revision:null,rule:null,relation_label:null,
    generic_owner_slot:null,
  });
  gesture.hit_targets.length=0;
  StructureRenderBatch.invalidate('cw_link_batch_reset');
}
function cancel(message='Batch Link cancelled'){
  if(gesture.committing){
    status('A canonical Link batch transaction is in progress');
    return;
  }
  reset();
  status(message);
}
function selectedTargets(){
  const selected=new Map();
  let sourceId=null,catalog=null;
  for(const projectionId of state.selectedProjectionIds){
    const context=WorkspaceSources.projectionContextForRenderId(projectionId);
    const ref=context?.node?.canonical_ref;
    const id=context?.instance?.source_id;
    if(typeof ref!=='string'||!ref||typeof id!=='string'||!id)continue;
    if(sourceId!==null&&sourceId!==id)
      throw Error('Batch Link selection must use one CW source');
    sourceId=id;
    catalog=context.model?.authoring_catalog??catalog;
    selected.set(ref,ref);
  }
  if(!sourceId||!selected.size)
    throw Error('Select one or more exact canonical child Entities');
  const scope=state.workspace?.sources
    ?.find(source=>source.id===sourceId)?.ruleset_context??'general';
  if(!isRulesetContext(scope)&&[...selected.keys()].some(isLogicEntityRef))
    throw Error('#LOGIC Link authoring requires CW Ruleset context');
  if(!catalog)throw Error('Mounted CW source has no authoring catalog');
  return {source_id:sourceId,target_entity_refs:[...selected.keys()].sort(),
    catalog};
}
function begin({rule_id,link_type_ref=null,generic_owner_slot=null}={}){
  if(gesture.committing)throw Error('Batch Link commit in progress');
  const selection=selectedTargets();
  const rules=availableCanonicalLinkBatchRules(selection.catalog)
    .filter(rule=>rule.id===rule_id);
  if(rules.length!==1)
    throw Error('Select exactly one mounted batch-authorable Link Ruleset');
  const rule=rules[0];
  const relation=String(link_type_ref??rule.link_type_ref).trim();
  if(!relation||relation==='*'
    ||(rule.link_type_ref!=='*'&&rule.link_type_ref!==relation))
    throw Error('Batch Link requires a Ruleset-compatible relation label');
  if(selection.catalog.forbidden_link_types?.includes(relation))
    throw Error('The mounted package forbids this Link relation');
  if(rule.link_type_ref==='*'&&!['parent','child'].includes(generic_owner_slot))
    throw Error('An open Link requires an explicit declaring endpoint');
  const revision=WorkspaceSources.acceptedSourceRevision(selection.source_id);
  if(typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))
    throw Error('Batch Link requires an accepted SHA-256 source revision');
  gesture.active=true;
  gesture.source_id=selection.source_id;
  gesture.target_entity_refs=selection.target_entity_refs;
  gesture.expected_revision=revision;
  gesture.rule=structuredClone(rule);
  gesture.relation_label=relation;
  gesture.generic_owner_slot=rule.link_type_ref==='*'?generic_owner_slot:null;
  gesture.hit_targets.length=0;
  StructureRenderBatch.invalidate('cw_link_batch_begin');
  status('Batch Link '+relation+' · '+gesture.target_entity_refs.length+
    ' selected child Entities · select canonical parent_ref Entity');
  return {source_id:gesture.source_id,
    target_entity_refs:[...gesture.target_entity_refs]};
}
function socketMetrics(){
  const size=nodeMasterSize();
  const offset=Number(linkSettings().anchor_offset)*size;
  if(!(offset>0))throw Error('Link socket offset must be positive');
  const radius=Math.max(.08,.09*size);
  return {offset:offset*1.35,half:[radius,radius,radius]};
}
function drawSockets(){
  gesture.hit_targets.length=0;
  if(!gesture.active)return;
  const metrics=socketMetrics();
  for(const scene of WorkspaceSources.sourceScenes()){
    if(scene.source_id!==gesture.source_id)continue;
    for(const node of scene.nodes??[]){
      if(typeof node?.canonical_ref!=='string'||!node.canonical_ref)continue;
      const center=[
        node.position[0],
        node.position[1]-node.half_size[1]-metrics.offset,
        node.position[2],
      ];
      Drawing.box(center,metrics.half,[.92,.54,.18]);
      gesture.hit_targets.push({entity_ref:node.canonical_ref,center});
    }
  }
}
function pickParent(clientX,clientY){
  const scale=devicePixelRatio||1;
  const x=clientX*scale,y=clientY*scale,radius=15*scale;
  let chosen=null,score=Infinity;
  for(const candidate of gesture.hit_targets){
    const point=project(candidate.center);
    if(!point)continue;
    const distance=Math.hypot(point[0]-x,point[1]-y);
    if(distance>radius)continue;
    const priority=distance+Math.max(0,Number(point[2])||0)*.001;
    if(priority<score){score=priority;chosen=candidate;}
  }
  return chosen;
}
function matchingRequirement(model,childRef){
  const requirements=(model.canonical_property_records??[]).filter(record=>
    record?.owner_entity_ref===childRef
    &&record.property_type_ref==='required_link'
    &&record.value?.link_type_ref==='dependency'
    &&record.value?.self_endpoint==='child_ref');
  if(requirements.length>1)
    throw Error('Ambiguous Required Link declarations: '+childRef);
  return requirements.length?{
    entity_ref:childRef,required_link_id:requirements[0].property_id,
  }:null;
}
function operationsForParent(parentRef){
  const model=WorkspaceSources.projections.get(gesture.source_id);
  if(!model)throw Error('Canonical CW source is no longer mounted');
  const entities=new Map((model.authoring_catalog?.entities??[])
    .map(item=>[item.ref,item]));
  if(!entities.has(parentRef))throw Error('Selected parent Entity does not resolve');
  const current=new Map();
  for(const record of model.canonical_property_records??[]){
    const owner=record?.owner_entity_ref;
    if(typeof owner!=='string'||!record.property_id)continue;
    if(!current.has(owner))current.set(owner,[]);
    current.get(owner).push({
      id:record.property_id,property_type_ref:record.property_type_ref,
      ruleset_ref:record.ruleset_ref,value:record.value,
    });
  }
  const prepared=[];
  for(const childRef of gesture.target_entity_refs){
    if(!entities.has(childRef))
      throw Error('Selected child Entity does not resolve: '+childRef);
    // The Ruleset, not rendered direction, determines owner placement.
    const parent={type:'main',entity_ref:parentRef};
    const child={type:'main',entity_ref:childRef};
    const owner=gesture.rule.link_type_ref==='*'
      ?(gesture.generic_owner_slot==='parent'?parentRef:childRef)
      :resolveCanonicalLinkDraftOwner(gesture.rule,parent,child);
    if(!entities.has(owner))throw Error('Declared Link owner does not resolve');
    const existing=current.get(owner)??[];
    // Explicit requirement binding only for the fixed dependency Ruleset.
    const required=gesture.rule.link_type_ref==='dependency'
      ?matchingRequirement(model,childRef):null;
    const draft=prepareCanonicalLink({
      rule:gesture.rule,link_type_ref:gesture.relation_label,
      parent,child,owner_entity_ref:owner,existing_properties:existing,
      extra_value_fields:required?{required_link_ref:required}:{},
    });
    if(draft.existing)continue;
    prepared.push({owner_entity_ref:draft.owner_entity_ref,
      property:draft.property});
    // Stage records in the private candidate. One owner may declare many
    // Links; ids must never collide inside a single atomic batch.
    existing.push(draft.property);
    current.set(owner,existing);
  }
  return prepared;
}
async function commitParent(parentRef){
  if(gesture.committing)return;
  gesture.committing=true;
  try{
    const sourceId=gesture.source_id;
    const scope=state.workspace?.sources
      ?.find(source=>source.id===sourceId)?.ruleset_context??'general';
    if(!isRulesetContext(scope)
      &&(isLogicEntityRef(parentRef)
        ||gesture.target_entity_refs.some(isLogicEntityRef)))
      throw Error('#LOGIC Link authoring requires CW Ruleset context');
    const operations=operationsForParent(parentRef);
    if(!operations.length){
      reset();status('Every selected canonical Link already exists');
      return {ok:true,unchanged:true};
    }
    const relation=gesture.relation_label;
    const response=await commitCwOperation('batch_create_properties',{
      source_id:sourceId,expected_revision:gesture.expected_revision,
      operations,
    });
    WorkspaceSources.replaceProjectionModel(sourceId,response.projection);
    reset();
    status('Created '+operations.length+' canonical '+relation+
      ' Link'+(operations.length===1?'':'s'));
    return response;
  }finally{gesture.committing=false;}
}
function handleClick(event){
  if(!gesture.active||event.button!==0)return false;
  if(gesture.committing){
    event.preventDefault();event.stopImmediatePropagation();return true;
  }
  const hit=pickParent(event.clientX,event.clientY);
  if(!hit)return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  commitParent(hit.entity_ref).catch(error=>{
    reportStructureError(error,{type:'cw_link_batch'});
    cancel('Batch Link rejected: '+error.message);
  });
  return true;
}
canvas.addEventListener('mousedown',handleClick,true);
window.addEventListener('keydown',event=>{
  if(!gesture.active||event.key!=='Escape')return;
  event.preventDefault();
  cancel();
},true);
StructureRenderPipeline.addPass('cw-link-batch-sockets',drawSockets,181);

export const CWLinkBatchGesture=Object.freeze({
  state:gesture,begin,cancel,reset,selectedTargets,
  operationsForParent,pickParent,
});
