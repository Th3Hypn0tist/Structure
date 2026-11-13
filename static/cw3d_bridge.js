// CW-only 2D -> 3D source bridge. Message transports a source reference,
// never a duplicated canonical model or independent semantic authority.
// The legacy 3D surface consumes the same server-validated CW projection.
import {WorkspaceSources} from './cw_sources.js';
import {ProjectionVisibility} from './projection_visibility.js';
import {state} from './structure_runtime.js';
import {StructureRenderPipeline} from './render_pipeline.js';
import {StructureRenderBatch} from './structure_render_batch.js';
import {canvas as s3dCanvas,project} from './scene_view.js';
import {displayProjectionModel,displayAuthoringCatalog,
  CW_RULESET_CONTEXT,GENERAL_CONTEXT} from './cw/ruleset_scope.js';

const TYPE='structure:cw3d:mount-source';
const REFRESH_TYPE='structure:cw3d:refresh-source';
const SELECTION='structure:cw3d:selection';
const SELECT='structure:cw3d:select';
const SPATIAL_ANCHORS='structure:cw3d:spatial-anchors';
const UPDATE_VIEW='structure:cw3d:update-view';
let lastSelectedSignature=null;
let lastAnchorSignature=null;
let mountedCompositionSource=null;
const RESULT='structure:cw3d:mount-result';
const SNAPSHOT_REQUEST='structure:cw3d:projection-snapshot';
const SNAPSHOT_RESULT='structure:cw3d:projection-snapshot-result';
const sourceIdValid=id=>typeof id==='string'&&id.length>0&&id.length<=160
  &&/^[A-Za-z0-9._:-]+$/.test(id);
// A 2D planar projection and a 3D projection live in ONE S3D scene, under
// one camera, one world coordinate system and one canonical CW source.
// WebSVG remains the independent full 2D authoring surface; it is NOT a
// second canvas inside this scene. Never duplicate canonical Entities.
function ensureSpatialProjections(sourceId){
  if(!state.workspace||!WorkspaceSources.projections.has(sourceId))
    throw Error('Cannot compose unmounted CW source');
  let instances=(state.workspace.projections??[])
    .filter(item=>item.source_id===sourceId);
  let spatial3d=instances.find(item=>item.dimensionality==='3d');
  if(!spatial3d){
    spatial3d=instances[0];
    if(!spatial3d)throw Error('Spatial composition has no source Projection');
    WorkspaceSources.setProjectionDimensionality(spatial3d.id,'3d');
  }
  let planar=instances.find(item=>item.dimensionality==='2d');
  if(!planar){
    planar=WorkspaceSources.createProjectionInstance(sourceId,{detached:true});
    WorkspaceSources.setProjectionDimensionality(planar.id,'2d');
    // Show every Entity, including those not linked into the selected
    // hierarchy. This is a read-only derived inventory, not invented edges.
    WorkspaceSources.setProjectionTopology(planar.id,'all_entities');
    WorkspaceSources.setProjectionViewMode(planar.id,'structural_matrix');
    // Deliberately separate projected geometry in the SAME world: avoid
    // opaque model overlap, not another viewport or second scene.
    const spatial=WorkspaceSources.sourceScenes().find(scene=>
      scene.projection_instance_id===spatial3d.id);
    const xs=(spatial?.nodes??[]).map(node=>node.position?.[0])
      .filter(Number.isFinite);
    const extent=xs.length?Math.max(...xs)-Math.min(...xs):0;
    WorkspaceSources.setProjectionTranslation(planar.id,
      [Math.max(16,extent+12),0,0]);
  }
  // Both views are projected together by the existing cw-sources render pass.
  StructureRenderBatch.invalidate('cw_spatial_2d_3d_scene');
  return {planar_instance_id:planar.id,spatial_instance_id:spatial3d.id};
}
const waitWorkspace=async()=>{
  for(let i=0;i<120;i++){
    if(state.workspace)return;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  throw Error('3D workspace did not initialize');
};

function applyProjectionHandoff(sourceId,model,handoff){
  if(!handoff||typeof handoff!=='object'||Array.isArray(handoff))return {
    applied_hierarchy:null,unmapped_topology:null,
  };
  const instances=(state.workspace.projections??[])
    .filter(instance=>instance.source_id===sourceId);
  const topology=handoff.topology_ref;
  const hierarchyRef=typeof topology==='string'&&(topology==='structure_tree'
    ||model.hierarchies?.some(h=>h.hierarchy_id===topology))
    ?topology:null;
  const availableHierarchy=model.hierarchies?.some(h=>h.hierarchy_id===hierarchyRef);
  const focusNode=model.nodes?.find(n=>n.canonical_ref===handoff.focus_ref
    ||n.structural_ref===handoff.focus_ref);
  const desiredId=focusNode?.projection_id??null;
  const applied=availableHierarchy?hierarchyRef:null;
  const linkTopology=typeof topology==='string'&&topology.startsWith('link:')
    &&(model.canonical_relation_records??[])
      .some(record=>record.link_type_ref===topology.slice(5))
    ?topology:null;
  // A WebSVG view context is a focus hint for one spatial Projection,
  // NOT an instruction to overwrite every 2D/3D instance with one topology.
  const target=instances.find(item=>item.dimensionality==='3d')
    ??instances[0];
  for(const instance of target?[target]:[]){
    if(topology==='model'){
      WorkspaceSources.setProjectionTopology(instance.id,'all_entities');
    }else if(linkTopology){
      WorkspaceSources.setProjectionTopology(instance.id,linkTopology,{
        rootRef:focusNode?.canonical_ref??null,
        depth:Number.isInteger(handoff.generation_depth)
          ?handoff.generation_depth:null,
      });
    }else if(applied){
      WorkspaceSources.setProjectionTopology(instance.id,'structure_tree');
      WorkspaceSources.setProjectionHierarchy(instance.id,applied);
      const hierarchy=instance.hierarchy_states[applied];
      if(desiredId&&model.hierarchies.find(h=>h.hierarchy_id===applied)
        ?.memberships?.some(m=>m.member_ref===handoff.focus_ref
          ||m.parent_ref===handoff.focus_ref)){
        hierarchy.root_ref=desiredId;
      }
      if(Number.isInteger(handoff.generation_depth)
        &&handoff.generation_depth>=0&&handoff.generation_depth<=32){
        WorkspaceSources.setProjectionDepth(instance.id,
          handoff.generation_depth===0?null:handoff.generation_depth);
      }
    }
    if(!instance.display||typeof instance.display!=='object')
      instance.display={};
    const display=instance.display;
    const hidden=handoff.hidden_link_types;
    if(hidden&&typeof hidden==='object'&&!Array.isArray(hidden)){
      if(Object.values(hidden).every(value=>value===true))
        display.hidden_link_types={...hidden};
    }
    if(typeof handoff.events_visible==='boolean')
      display.events_visible=handoff.events_visible;
    if(typeof handoff.structure_tree_visible==='boolean')
      display.structure_tree_visible=handoff.structure_tree_visible;
    if(typeof handoff.vertical_sort==='string'&&handoff.vertical_sort)
      display.vertical_sort=handoff.vertical_sort;
    // Spatial 2D/3D dimensionality and layout remain Projection-instance
    // presentation settings. A WebSVG handoff cannot overwrite them.
  }
  return {applied_hierarchy:applied,applied_link_topology:linkTopology,
    unmapped_topology:topology&&!applied&&!linkTopology?topology:null};
}

function selectedEntities(){
  const selected=new Set(state.selectedProjectionIds??[]);
  const refs=new Set();
  let sourceId=mountedCompositionSource;
  for(const scene of WorkspaceSources.sourceScenes()){
    for(const node of scene.nodes??[]){
      if(!selected.has(node.projection_id)||!node.canonical_ref)continue;
      if(sourceId&&sourceId!==scene.source_id)continue;
      sourceId=scene.source_id;
      refs.add(node.canonical_ref);
    }
  }
  return {source_id:sourceId,entity_refs:[...refs].sort()};
}
StructureRenderPipeline.addBeforeFrame('cw-composition-selection',()=>{
  if(window.parent===window||!state.workspace)return;
  const selection=selectedEntities();
  if(!selection.source_id)return;
  const signature=JSON.stringify(selection);
  if(signature===lastSelectedSignature)return;
  lastSelectedSignature=signature;
  window.parent.postMessage({
    type:SELECTION,...selection,
  },location.origin);
},300);
// Publish only projected screen coordinates of explicitly selected canonical
// Entity identities. No CW documents, visual edges or inferred Links cross.
StructureRenderPipeline.addAfterFrame('cw-composition-spatial-anchors',()=>{
  if(window.parent===window||!state.workspace||!mountedCompositionSource)return;
  const selected=new Set(state.selectedProjectionIds??[]);
  const anchors=[];
  if(selected.size&&s3dCanvas.width>0&&s3dCanvas.height>0){
    for(const scene of WorkspaceSources.sourceScenes()){
      if(scene.source_id!==mountedCompositionSource)continue;
      for(const node of scene.nodes??[]){
        if(!selected.has(node.projection_id)
          ||typeof node.canonical_ref!=='string'
          ||!node.canonical_ref)continue;
        const screen=project(node.position);
        if(!screen||!screen.slice(0,2).every(Number.isFinite))continue;
        const x=screen[0]/s3dCanvas.width;
        const y=screen[1]/s3dCanvas.height;
        if(x<0||x>1||y<0||y>1)continue;
        anchors.push({
          entity_ref:node.canonical_ref,
          projection_instance_id:scene.projection_instance_id,
          x:Math.round(x*10000)/10000,
          y:Math.round(y*10000)/10000,
        });
      }
    }
  }
  anchors.sort((a,b)=>a.entity_ref.localeCompare(b.entity_ref)
    ||a.projection_instance_id.localeCompare(b.projection_instance_id));
  const signature=JSON.stringify([mountedCompositionSource,anchors]);
  if(signature===lastAnchorSignature)return;
  lastAnchorSignature=signature;
  window.parent.postMessage({
    type:SPATIAL_ANCHORS,source_id:mountedCompositionSource,anchors,
  },location.origin);
},400);
window.addEventListener('message',async event=>{
  if(event.source!==window.parent||event.origin!==location.origin)return;
  const data=event.data;
  if(data?.type===UPDATE_VIEW){
    if(!sourceIdValid(data.source_id)
      ||!state.workspace?.sources?.some(item=>item.id===data.source_id))return;
    const model=WorkspaceSources.projections.get(data.source_id);
    if(!model)return;
    applyProjectionHandoff(data.source_id,model,data.projection);
    StructureRenderBatch.invalidate('cw_composition_view_updated');
    return;
  }
  if(data?.type===SELECT){
    const sourceId=data.source_id;
    if(!sourceIdValid(sourceId)||!Array.isArray(data.entity_refs)
      ||data.entity_refs.some(ref=>typeof ref!=='string'))return;
    const refs=new Set(data.entity_refs);
    if(refs.size!==data.entity_refs.length)return;
    const matches=[];
    for(const scene of WorkspaceSources.sourceScenes()){
      if(scene.source_id!==sourceId)continue;
      for(const node of scene.nodes??[])
        if(refs.has(node.canonical_ref))matches.push(node);
    }
    // Preserve selections outside the current closure as requested canonical
    // refs, but never invent a projected node for them.
    state.selectedProjectionIds.clear();
    for(const node of matches)state.selectedProjectionIds.add(node.projection_id);
    const first=matches[0]??null;
    state.activeProjectionId=first?.projection_id??null;
    state.activeProjectionInstanceId=first?.projection_instance_id??null;
    lastSelectedSignature=JSON.stringify({
      source_id:sourceId,entity_refs:[...refs].sort(),
    });
    lastAnchorSignature=null;
    StructureRenderBatch.invalidate('cw_composition_selection');
    return;
  }
  if(data?.type===SNAPSHOT_REQUEST){
    const active=WorkspaceSources.activeProjectionContext();
    const instance=active?.instance;
    const source=instance?.source_id;
    const topology=instance?.topology_ref??'structure_tree';
    const depth=topology.startsWith('link:')
      ?instance?.topology_states?.[topology]?.depth
      :instance?.hierarchy_states?.[instance?.hierarchy_ref]?.depth;
    window.parent.postMessage({
      type:SNAPSHOT_RESULT,request_id:data.request_id??null,
      source_id:source??null,
      projection:instance?{
        focus_ref:active?.node?.canonical_ref
          ??instance?.topology_states?.[topology]?.root_ref??null,
        topology_ref:topology,
        generation_depth:depth??null,
        hidden_link_types:{...(instance.display?.hidden_link_types??{})},
        structure_tree_visible:instance.display?.structure_tree_visible!==false,
        events_visible:instance.display?.events_visible!==false,
        vertical_sort:instance.display?.vertical_sort??'structure_tree',
        dimensionality:instance.dimensionality,
        view_mode:instance.view_mode,
      }:null,
    },location.origin);
    return;
  }
  if(data?.type!==TYPE&&data?.type!==REFRESH_TYPE)return;
  const refresh=data.type===REFRESH_TYPE;
  const sourceId=data.source_id;
  if(!sourceIdValid(sourceId))return;
  const reply=(ok,message,sourceRevision=null)=>window.parent.postMessage({
    type:RESULT,source_id:sourceId,request_id:data.request_id??null,
    ok,message,source_revision:sourceRevision,
  },location.origin);
  try{
    await waitWorkspace();
    mountedCompositionSource=sourceId;
    lastAnchorSignature=null;
    const response=await fetch('/api/cw/representation?source_id='+
      encodeURIComponent(sourceId),{cache:'no-store'});
    const body=await response.json();
    if(!response.ok||body.ok!==true||!body.projection)
      throw Error(body.error??'CW projection unavailable');
    const requestedScope=data.ruleset_context===CW_RULESET_CONTEXT
      ?CW_RULESET_CONTEXT:GENERAL_CONTEXT;
    // Validated CW projection is necessary but not sufficient for the
    // privileged display scope: require its mounted package context.
    const scope=requestedScope===CW_RULESET_CONTEXT
      &&body.projection?.format_context?.package===true
      ?CW_RULESET_CONTEXT:GENERAL_CONTEXT;
    // Projection and package-derived authoring catalog are built from
    // exactly one server-validated source snapshot, not independent fetches.
    const fullCatalog=body.projection.authoring_catalog;
    if(!fullCatalog?.format||!Array.isArray(fullCatalog.link_rulesets))
      throw Error('CW projection has no validated package authoring catalog');
    const visibleProjection={
      ...displayProjectionModel(body.projection,scope),
      authoring_catalog:displayAuthoringCatalog(fullCatalog,scope),
    };
    const descriptor={id:sourceId,
      name:typeof data.source_name==='string'
        ?data.source_name.slice(0,160):sourceId,
      transport:'cw',visible:true,read_only:false,
      ruleset_context:scope};
    // Reuse the mounted model reference, retaining the existing 3D instance.
    // Switching CW packages must not expose a previous package's scoped
    // LOGIC projection. Keep all other mounted source models isolated.
    for(const other of state.workspace.sources??[]){
      if(other.id!==sourceId&&other.visible===true)
        WorkspaceSources.setSourceVisible(other.id,false);
    }
    if(state.workspace.sources?.some(source=>source.id===sourceId)){
      const mounted=state.workspace.sources.find(source=>source.id===sourceId);
      mounted.ruleset_context=scope;
      WorkspaceSources.replaceProjectionModel(sourceId,visibleProjection);
      WorkspaceSources.setSourceVisible(sourceId,true);
    }else WorkspaceSources.mountProjectionSource(descriptor,visibleProjection);
    ensureSpatialProjections(sourceId);
    const applied=refresh
      ?{unmapped_topology:null}
      :applyProjectionHandoff(sourceId,visibleProjection,data.projection);
    if(!refresh)WorkspaceSources.fitSourcesToView();
    ProjectionVisibility.renderControls();
    reply(true,applied.unmapped_topology
      ?'CW mounted; 2D topology '+applied.unmapped_topology+
        ' has no matching 3D hierarchy. Canonical relations remain overlays.'
      :'CW source and projection context mounted in 3D',
      visibleProjection.source_revision??null);
  }catch(error){
    reply(false,String(error.message??error));
  }
});
