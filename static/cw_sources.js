// CW source host. Canonical truth lives in CW; Workspace stores only projection/session state.
import {
  SDOM, $, status, assertWorkspace, state, registerService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { RepositoryProjectionRenderer } from './repository_projection_renderer.js';
import { ProjectionComposition } from './projection_composition.js';
import { ProjectionLanguage } from './projection_language.js';
import { canvasPoint, hitTestSpatialTargets } from './cw/spatial_hit_test.js';
import { ProjectionViewModes } from './projection_view_modes.js';
import { projectionDimensionality,requireProjectionDimensionality }
  from './cw/projection_render_policy.js';
import { ProjectionVisibility } from './projection_visibility.js';
import {linkTopologyScene,defaultLinkRoot,requireLinkTopology} from './cw/link_topology_3d.js';
import {displayProjectionModel,displayAuthoringCatalog} from './cw/ruleset_scope.js';
import { project, viewProjection, canvas, syncCameraAnglesToActive } from './scene_view.js';
import { fitCameraToNodes } from './scene_camera_navigation.js';
import {
  projectionInstances,projectionInstance as findProjectionInstance,
  nextProjectionInstanceId,insertProjectionInstance,projectionInstanceDescriptor,
} from './cw/projection_registry.js';

const projections = new Map();
let observedWorkspace = null;

function vector3(value, label) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) throw new Error(`${label} must be [x,y,z]`);
  return value.map(Number);
}
function normalizeDegrees(value) {
  const normalized = Number(value) % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}
function snapDegrees90(value) { return normalizeDegrees(Math.round(Number(value) / 90) * 90); }
function snapProjectionRotation90(rotation) { return vector3(rotation, 'Projection rotation').map(snapDegrees90); }
function rotateVector(point, rotationDeg) {
  const radians = rotationDeg.map(value => normalizeDegrees(value) * Math.PI / 180);
  let [x, y, z] = point;
  let c = Math.cos(radians[0]); let s = Math.sin(radians[0]);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(radians[1]); s = Math.sin(radians[1]);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(radians[2]); s = Math.sin(radians[2]);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
}
function sourceDescriptor(sourceId) { return assertWorkspace().sources.find(source => source.id === sourceId) || null; }
function projectionInstance(instanceId) {
  return findProjectionInstance(assertWorkspace().projections,instanceId);
}
function instancesForSource(sourceId) {
  return projectionInstances(assertWorkspace().projections,{visibleOnly:true})
    .filter(instance=>instance.source_id===sourceId)
    .sort((a,b)=>Number(a.order)-Number(b.order)||a.id.localeCompare(b.id));
}
function projectionDescriptors(sourceId){
  return projectionInstances(assertWorkspace().projections)
    .filter(instance=>instance.source_id===sourceId)
    .map(instance=>projectionInstanceDescriptor(
      instance,{sourceId,rendererId:'s3d'}));
}
function hierarchyRefFor(model) {
  const defs = RepositoryProjectionScene.hierarchyDefinitions(model);
  return model.active_hierarchy_id || defs.find(item => item.default)?.hierarchy_id || defs[0]?.hierarchy_id || null;
}
function hierarchyState(instance) {
  const value = instance?.hierarchy_states?.[instance.hierarchy_ref];
  if (!value) throw new Error(`Projection ${instance?.id || '?'} has no state for hierarchy ${instance?.hierarchy_ref || '?'}`);
  return value;
}
function projectionViewModel(instance) {
  const model = projections.get(instance.source_id);
  if (!model) throw new Error(`CW source is not mounted: ${instance.source_id}`);
  const current = hierarchyState(instance);
  return {
    ...model,
    active_hierarchy_id: instance.hierarchy_ref,
    hierarchy_view: {
      hierarchy_id: instance.hierarchy_ref,
      hierarchy_depth: current.depth,
      level_count: current.depth,
      anchor_projection_id: current.root_ref,
      last_child_by_parent: {},
      last_parent_by_child: {},
    },
  };
}
function defaultHierarchyState(model, hierarchyRef) {
  const viewModel = { ...model, active_hierarchy_id: hierarchyRef, hierarchy_view: null };
  return {
    root_ref: RepositoryProjectionScene.defaultHierarchyAnchor(viewModel),
    depth: RepositoryProjectionScene.DEFAULT_HIERARCHY_LEVEL_COUNT,
    node_positions: {},
  };
}
function defaultDisplayState() {
  return {
    hidden_link_types: {},
    events_visible: true,
    structure_tree_visible: true,
    vertical_sort: 'structure_tree',
    collapse_equal: false,
  };
}
function createProjectionInstance(sourceId, { rootRef = null, depth = null, detached = false } = {}) {
  const model = projections.get(sourceId);
  if (!model) throw new Error(`CW source is not mounted: ${sourceId}`);
  const hierarchyRef = hierarchyRefFor(model);
  if (!hierarchyRef) throw new Error(`CW source ${sourceId} has no hierarchy`);
  const order = Math.max(-1, ...assertWorkspace().projections.map(item => Number(item.order) || 0)) + 1;
  const stateForHierarchy = defaultHierarchyState(model, hierarchyRef);
  if (rootRef) stateForHierarchy.root_ref = rootRef;
  if (depth !== null) stateForHierarchy.depth = depth;
  // Allocate against persisted workspace ids, not a process-local serial.
  const id=detached
    ?nextProjectionInstanceId(assertWorkspace().projections,{
      prefix:`projection:${sourceId}:detached:`,start:1})
    :`projection:${sourceId}:primary`;
  const instance = {
    id,
    source_id: sourceId,
    hierarchy_ref: hierarchyRef,
    dimensionality: '3d',
    view_mode: 'semantic_space',
    transform: {
      position: detached ? [order * 12, 0, 0] : [0, 0, 0],
      rotation_deg: [0, 0, 0],
      scale: [1, 1, 1],
    },
    hierarchy_states: { [hierarchyRef]: stateForHierarchy },
    display: defaultDisplayState(),
    topology_ref: 'structure_tree',
    topology_states: {},
    visible: true,
    order,
  };
  assertWorkspace().projections=insertProjectionInstance(
    assertWorkspace().projections,instance);
  return projectionInstance(id);
}
function ensurePrimaryProjection(sourceId) {
  const existing=projectionInstances(assertWorkspace().projections)
    .find(instance=>instance.source_id===sourceId);
  if(existing&&existing.topology_ref==='structure_tree')
    existing.dimensionality='3d';
  return existing||createProjectionInstance(sourceId);
}
function baseLocalScene(instance) {
  if(instance.topology_ref==='all_entities')
    return RepositoryProjectionScene.buildAllEntitiesScene(
      projections.get(instance.source_id));
  if(typeof instance.topology_ref==='string'
    &&instance.topology_ref.startsWith('link:')){
    const model=projections.get(instance.source_id);
    if(!model)throw Error('CW projection unavailable');
    const type=requireLinkTopology(model,instance.topology_ref);
    const key=instance.topology_ref;
    const topology=instance.topology_states?.[key]??{};
    return linkTopologyScene(model,{
      topology_ref:key,
      root_ref:topology.root_ref??defaultLinkRoot(model,type),
      depth:topology.depth??null,
    });
  }
  return RepositoryProjectionScene.buildScene(projectionViewModel(instance), 0);
}
const EVENT_CAUSAL_TYPES=new Set([
  'event_cause','event_input','event_output','event_effect',
  'event_handler','effect_target','event_condition',
]);
function selectVerticalLayoutTopology(scene,instance){
  const sort=instance.display?.vertical_sort??'structure_tree';
  if(sort==='structure_tree'){
    if(scene.topology_kind==='canonical_link')return scene;
    const members=(scene.links??[]).filter(link=>
      link.link_kind==='structure_tree'||link.link_kind==='hierarchy');
    return members.length?{...scene,
      layout_topology_kind:'structure_tree',
      layout_topology_links:members}:scene;
  }
  const type=sort.startsWith('cw:')?sort.slice(3)
    :sort.startsWith('link:')?sort.slice(5):sort;
  const selected=(scene.links??[]).filter(link=>link.canonical_relation===true
    &&(sort==='events'
      ?EVENT_CAUSAL_TYPES.has(link.link_kind)
      :link.link_kind===type));
  // An explicitly chosen Vertical Sort source can be absent in the current
  // node closure. Keep existing topology geometry rather than invent edges.
  if(!selected.length)return scene;
  return {...scene,layout_topology_kind:'canonical_link',
    layout_link_types:sort==='events'?[...EVENT_CAUSAL_TYPES]:[type],
    layout_topology_links:selected};
}
// Each Projection topology owns its authored node placement. All Entities is
// an inventory, not the selected hierarchy, and must not share its positions.
function projectionNodePositions(instance) {
  const topology=instance.topology_ref;
  if(topology==='structure_tree')return hierarchyState(instance).node_positions;
  if(topology!=='all_entities'&&!topology?.startsWith('link:'))
    throw Error('Unsupported Projection topology: '+topology);
  instance.topology_states??={};
  instance.topology_states[topology]??={};
  return instance.topology_states[topology].node_positions??={};
}
function applyHierarchyLocalPositions(scene, instance) {
  const positions=projectionNodePositions(instance);
  return {
    ...scene,
    nodes: scene.nodes.map(node => {
      const explicit = positions[node.projection_id];
      return explicit ? { ...node, position: vector3(explicit, `Projection ${instance.id} node ${node.projection_id} position`) } : node;
    }),
  };
}
function localToWorld(point, instance) {
  const transform = instance.transform;
  const scale = vector3(transform.scale, 'Projection scale');
  const scaled = point.map((value, axis) => value * scale[axis]);
  const rotated = rotateVector(scaled, vector3(transform.rotation_deg, 'Projection rotation'));
  const origin = vector3(transform.position, 'Projection position');
  return rotated.map((value, axis) => value + origin[axis]);
}
function applyProjectionTransform(scene, instance) {
  return { ...scene, nodes: scene.nodes.map(node => ({ ...node, position: localToWorld(node.position, instance) })) };
}
function applySharedProjectionVisibility(scene, instance) {
  return { ...scene, links: scene.links.filter(link => ProjectionVisibility.isProjectedLinkVisible(link.link_kind, link.ruleset_ref || null, instance)) };
}
function scopedNodeId(instanceId, sourceProjectionId) { return `${instanceId}::${sourceProjectionId}`; }
function scopeScene(scene, instance) {
  const idMap = new Map(scene.nodes.map(node => [node.projection_id, scopedNodeId(instance.id, node.projection_id)]));
  const nodes = scene.nodes.map(node => {
    const source_projection_id = node.projection_id;
    const projection_id = idMap.get(source_projection_id);
    state.selectedProjectionPositions.set(projection_id, node.position);
    return { ...node, source_projection_id, projection_instance_id: instance.id, projection_id, render_id: projection_id };
  });
  const links = scene.links.map(link => ({
    ...link,
    source_link_projection_id: link.projection_id,
    projection_instance_id: instance.id,
    projection_id: `${instance.id}::${link.projection_id}`,
    source_projection_id: idMap.get(link.source_projection_id),
    target_projection_id: idMap.get(link.target_projection_id),
  })).filter(link => link.source_projection_id && link.target_projection_id);
  return { ...scene, projection_instance_id: instance.id, projection_abstraction: instance, nodes, links };
}
function exactEntityIdentity(node) {
  return node?.canonical_ref || node?.canonical_binding_ref || node?.identity_ref || node?.structural_ref || null;
}
function validateProjectionIdentityUniqueness(scene) {
  const seen = new Set();
  for (const node of scene.nodes) {
    const identity = exactEntityIdentity(node);
    if (!identity) continue;
    if (seen.has(identity)) throw new Error(`Projection ${scene.projection_instance_id} contains duplicate Entity identity ${identity}`);
    seen.add(identity);
  }
  return scene;
}
function projectionLocalLayout(instance){
  const arranged=selectVerticalLayoutTopology(baseLocalScene(instance),instance);
  const visible=applySharedProjectionVisibility(arranged,instance);
  // Legacy 2D Tree instances cannot enter the expensive planar layout.
  const dimension=projectionDimensionality(instance.topology_ref,
    instance.dimensionality||'3d');
  const legacyPlanarTree=instance.topology_ref==='structure_tree'
    &&instance.dimensionality==='2d';
  const viewMode=legacyPlanarTree
    &&instance.view_mode==='structural_matrix'
    ?'semantic_space':instance.view_mode||'semantic_space';
  const viewed=ProjectionViewModes.apply(visible,viewMode,dimension);
  // Explicit node positions override only derived layout geometry; they are
  // projection-instance state and never rewrite canonical CW coordinates.
  return applyHierarchyLocalPositions(viewed,instance);
}
function projectionScene(instance) {
  const world=applyProjectionTransform(projectionLocalLayout(instance),instance);
  return validateProjectionIdentityUniqueness(scopeScene(world, instance));
}
function sourceScenes() {
  const scenes = [];
  for (const source of assertWorkspace().sources) {
    if (!source.visible || !projections.has(source.id)) continue;
    for (const instance of instancesForSource(source.id)) scenes.push(projectionScene(instance));
  }
  return scenes;
}
function drawSources() { for (const scene of sourceScenes()) RepositoryProjectionRenderer.drawScene(scene); }
function projectionContextForRenderId(renderId) {
  if (!renderId) return null;
  for (const scene of sourceScenes()) {
    const node = scene.nodes.find(item => item.projection_id === renderId);
    if (!node) continue;
    const instance = projectionInstance(scene.projection_instance_id);
    return { scene, node, instance, model: projections.get(instance.source_id) };
  }
  return null;
}
function activeProjectionContext() {
  return projectionContextForRenderId(state.activeProjectionId) || (() => {
    const first = sourceScenes()[0];
    if (!first) return null;
    const instance = projectionInstance(first.projection_instance_id);
    return { scene: first, node: first.nodes[0] || null, instance, model: projections.get(instance.source_id) };
  })();
}
function localScenePositionMap(instance) {
  const scene=projectionLocalLayout(instance);
  return new Map(scene.nodes.map(node=>[node.projection_id,[...node.position]]));
}
function hierarchySubtreeDragState(instanceId, sourceProjectionId) {
  const instance = projectionInstance(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  if(instance.topology_ref==='all_entities'
    ||instance.topology_ref?.startsWith('link:')){
    // Inventory and Link topologies are not MEMBERS trees: drag only the
    // selected Entity, never a synthetic or unrelated hierarchy subtree.
    const position=localScenePositionMap(instance).get(sourceProjectionId);
    return position?[{source_projection_id:sourceProjectionId,position}]:[];
  }
  const index = RepositoryProjectionScene.hierarchyIndex(projectionViewModel(instance));
  const startRef = index?.refByProjectionId.get(sourceProjectionId);
  if (!index || !startRef || !index.memberRefs.has(startRef)) return [];
  const visited = new Set(); const queue = [startRef];
  while (queue.length) {
    const ref = queue.shift();
    if (!ref || visited.has(ref)) continue;
    visited.add(ref);
    for (const edge of index.childrenByParent.get(ref) || []) {
      const childRef = edge.member_ref || edge.child_ref || null;
      if (typeof childRef === 'string' && childRef) queue.push(childRef);
    }
  }
  const positions = localScenePositionMap(instance);
  return [...visited].map(ref => index.nodeByRef.get(ref)?.projection_id).filter(Boolean)
    .map(source_projection_id => ({ source_projection_id, position: positions.get(source_projection_id) }));
}
function setHierarchyNodePositions(instanceId, updates) {
  const instance = projectionInstance(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const store=projectionNodePositions(instance);
  for (const update of updates || []) {
    if (!update?.source_projection_id) continue;
    store[update.source_projection_id] = vector3(update.position, 'Projection node local position');
  }
  StructureRenderBatch.invalidate(`projection_node_positions:${instanceId}:${instance.hierarchy_ref}`);
  return instance;
}
function detachProjectionFromNode(nodeOrRenderId) {
  const context = typeof nodeOrRenderId === 'string' ? projectionContextForRenderId(nodeOrRenderId) : projectionContextForRenderId(nodeOrRenderId?.projection_id);
  if (!context?.node || !context.instance) throw new Error('Detach Projection requires a projected CW node');
  const instance = createProjectionInstance(context.instance.source_id, { rootRef: context.node.source_projection_id, depth: 1, detached: true });
  const renderId = scopedNodeId(instance.id, context.node.source_projection_id);
  state.selectedProjectionIds.clear(); state.selectedProjectionIds.add(renderId);
  state.activeProjectionId = renderId; state.activeProjectionInstanceId = instance.id;
  StructureRenderBatch.invalidate(`projection_detached:${instance.id}`);
  return instance;
}
function setProjectionDepth(instanceId, depth) {
  const instance=projectionInstance(instanceId);
  if(!instance)throw Error('Projection instance not found: '+instanceId);
  const topology=instance.topology_ref;
  if(topology==='all_entities')
    throw Error('All Entities is unfiltered; choose a hierarchy or Link topology to use Generations');
  const all=depth===null||depth==='all'||depth===0;
  if(!all&&(!Number.isInteger(depth)||depth<1||depth>32))
    throw Error('Generations must be 1..32 or all');
  const value=all?null:depth;
  if(topology?.startsWith('link:')){
    const view=instance.topology_states?.[topology];
    if(!view)throw Error('Link topology state is missing: '+topology);
    view.depth=value;
  }else if(topology==='structure_tree')hierarchyState(instance).depth=value;
  else throw Error('Unsupported Projection topology: '+topology);
  StructureRenderBatch.invalidate('projection_depth:'+instanceId);
  return instance;
}
function setProjectionHierarchy(instanceId, hierarchyRef) {
  const instance = projectionInstance(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const available = new Set(RepositoryProjectionScene.hierarchyDefinitions(projections.get(instance.source_id)).map(item => item.hierarchy_id));
  if (!available.has(hierarchyRef)) throw new Error(`Hierarchy is not available: ${hierarchyRef}`);
  if (!instance.hierarchy_states[hierarchyRef]) instance.hierarchy_states[hierarchyRef] = defaultHierarchyState(projections.get(instance.source_id), hierarchyRef);
  instance.hierarchy_ref = hierarchyRef;
  StructureRenderBatch.invalidate(`projection_hierarchy:${instanceId}:${hierarchyRef}`); return instance;
}
// Select Link-topology independently of the hierarchy selector. All
// identities and edges still come from the same validated CW source.
function setProjectionTopology(instanceId,topologyRef,{
  rootRef=undefined,depth=undefined,
}={}){
  const instance=projectionInstance(instanceId);
  if(!instance)throw Error('Projection not found: '+instanceId);
  if(typeof topologyRef!=='string'||!topologyRef)
    throw Error('Explicit topology id required');
  const model=projections.get(instance.source_id);
  if(topologyRef!=='structure_tree'&&topologyRef!=='all_entities'){
    const type=requireLinkTopology(model,topologyRef);
    const previous=instance.topology_states?.[topologyRef]??{};
    const nextRoot=rootRef??previous.root_ref??defaultLinkRoot(model,type);
    const nextDepth=depth===undefined?(previous.depth??null):depth;
    // Reject invalid projection edits before touching instance state.
    const candidate=linkTopologyScene(model,{
      topology_ref:topologyRef,root_ref:nextRoot,depth:nextDepth,
    });
    if(candidate.topology_truncated)status(
      'CW Link projection contains more than 512 visible nodes; narrow root/depth');
    instance.topology_states??={};
    instance.topology_states[topologyRef]={
      root_ref:nextRoot,
      depth:nextDepth,
      node_positions:previous.node_positions??{},
    };
  }
  delete instance.topology_unavailable;
  const wasPlanar=instance.dimensionality==='2d';
  instance.topology_ref=topologyRef;
  instance.dimensionality=projectionDimensionality(topologyRef,
    instance.dimensionality);
  // Do not carry a full 2D inventory matrix layout into the 3D Tree.
  if(topologyRef==='structure_tree'&&wasPlanar
    &&instance.view_mode==='structural_matrix')
    instance.view_mode='semantic_space';
  StructureRenderBatch.invalidate('projection_topology:'+instanceId+':'+topologyRef);
  return instance;
}

function setProjectionDimensionality(instanceId, dimensionality) {
  const instance = projectionInstance(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.dimensionality=requireProjectionDimensionality(instance.topology_ref,
    ProjectionViewModes.requireDimensionality(dimensionality));
  StructureRenderBatch.invalidate(`projection_dimensionality:${instanceId}`); return instance;
}
function setProjectionViewMode(instanceId, modeId) {
  const instance = projectionInstance(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  ProjectionViewModes.requireMode(modeId); instance.view_mode = modeId;
  StructureRenderBatch.invalidate(`projection_view_mode:${instanceId}`); return instance;
}
function setProjectionTranslation(instanceId, position) {
  const instance = projectionInstance(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.transform.position = vector3(position, 'Projection position'); StructureRenderBatch.invalidate(`projection_position:${instanceId}`); return instance;
}
function setProjectionScale(instanceId,scale){
  const instance=projectionInstance(instanceId);
  if(!instance)throw Error('Projection not found: '+instanceId);
  const values=vector3(scale,'Projection scale');
  if(values.some(v=>v<=0||v>1000))
    throw Error('Projection scale axes must be positive and at most 1000');
  instance.transform.scale=values;
  StructureRenderBatch.invalidate('projection_scale:'+instanceId);
  return instance;
}
function resetProjectionLayout(instanceId){
  const instance=projectionInstance(instanceId);
  if(!instance)throw Error('Projection not found: '+instanceId);
  const positions=projectionNodePositions(instance);
  for(const key of Object.keys(positions))delete positions[key];
  StructureRenderBatch.invalidate('projection_layout_reset:'+instanceId);
  return instance;
}
function centerSources(){
  const nodes=sourceScenes().flatMap(scene=>scene.nodes);
  if(!nodes.length)return null;
  const minimum=[Infinity,Infinity,Infinity],
    maximum=[-Infinity,-Infinity,-Infinity];
  for(const node of nodes)for(let axis=0;axis<3;axis++){
    minimum[axis]=Math.min(minimum[axis],node.position[axis]);
    maximum[axis]=Math.max(maximum[axis],node.position[axis]);
  }
  const target=minimum.map((v,i)=>(v+maximum[i])/2);
  const camera=assertWorkspace().camera;
  const delta=target.map((v,i)=>v-camera.reference[i]);
  camera.position=camera.position.map((v,i)=>v+delta[i]);
  camera.reference=target;
  StructureRenderBatch.invalidate('projection_center');
  return target;
}
function setProjectionRotation(instanceId, rotationDeg, snapToRightAngles = false) {
  const instance = projectionInstance(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const rotation = vector3(rotationDeg, 'Projection rotation');
  instance.transform.rotation_deg = snapToRightAngles ? snapProjectionRotation90(rotation) : rotation.map(normalizeDegrees);
  StructureRenderBatch.invalidate(`projection_rotation:${instanceId}`); return instance;
}
function navigateProjectionRoot(instanceId, direction, preview = false) {
  const instance = projectionInstance(instanceId); if (!instance) return null;
  if(instance.topology_ref?.startsWith('link:'))return null;
  const current = hierarchyState(instance);
  const target = RepositoryProjectionScene.hierarchyNavigationTarget(projectionViewModel(instance), current.root_ref, direction);
  if (!preview && target) {
    current.root_ref = target;
    state.activeProjectionInstanceId = instance.id;
    const renderId = scopedNodeId(instance.id, target);
    state.selectedProjectionIds.clear(); state.selectedProjectionIds.add(renderId); state.activeProjectionId = renderId;
    StructureRenderBatch.invalidate(`projection_root:${instance.id}:${direction}`);
  }
  return target;
}
function sourceNodeScreenBounds(node, vp = viewProjection()) {
  const points = [];
  for (const x of [-node.half_size[0], node.half_size[0]]) for (const y of [-node.half_size[1], node.half_size[1]]) for (const z of [-node.half_size[2], node.half_size[2]]) {
    const screen = project([node.position[0] + x, node.position[1] + y, node.position[2] + z], vp); if (screen) points.push(screen);
  }
  if (!points.length) return null;
  return { minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])), minY: Math.min(...points.map(p => p[1])), maxY: Math.max(...points.map(p => p[1])), depth: Math.min(...points.map(p => p[2])) };
}
// Every hit target is backed by a rendered CW Entity or owner-scoped
// Property. Layout geometry and relation paths are read-only projections.
function pickCanonicalTargetAt(clientX,clientY){
  const point=canvasPoint(clientX,clientY,canvasForSpatialPicking());
  if(!point)return null;
  const boxes=[],segments=[];
  const composed=ProjectionComposition.composeExactIdentityScenes(sourceScenes());
  for(const scene of composed){
    const rendered=RepositoryProjectionRenderer.buildRenderState(scene);
    for(const node of rendered.nodes){
      if(node.render_endpoint_proxy||!node.canonical_ref)continue;
      const base={
        source_id:scene.source_id,entity_ref:node.canonical_ref,
        projection_instance_id:scene.projection_instance_id,
        projection_id:node.projection_id,
      };
      boxes.push({...base,kind:'entity',
        center:node.position,half:node.half_size});
      const addRows=(rows,propertyId)=>{
        for(const row of rows){
          const id=propertyId(row);
          if(typeof id!=='string'||!id)continue;
          boxes.push({...base,kind:'property',property_ref:id,
            center:row.center,half:row.halfScale});
        }
      };
      const events=ProjectionVisibility.isEventVisible(
        scene.projection_abstraction)
        ?node.event_surfaces??[]:[];
      addRows(ProjectionLanguage.eventSideItemLayout(node,events),
        row=>row.surface?.event_property_id);
      addRows(ProjectionLanguage.propertySideItemLayout(node,
        node.property_surfaces??[]),
        row=>row.surface?.property_id??row.surface?.id);
      for(const row of ProjectionLanguage.valueRowLayout(node,
        node.property_surfaces??[])){
        const propertyRef=row.surface?.property_id??row.surface?.id;
        if(typeof propertyRef!=='string'||!propertyRef)continue;
        boxes.push({...base,kind:'state_value',property_ref:propertyRef,
          center:row.center,half:row.halfScale});
      }
      addRows(rendered.functionFolds.get(node.projection_id)?.rows
        ?.filter(row=>!row.variable)??[],
        row=>row.surface?.function_property_id);
    }
    for(const link of rendered.links){
      if(link.canonical_relation!==true
        ||!link.relation_owner_entity_ref||!link.relation_property_id
        ||!link.source||!link.target)continue;
      segments.push({
        kind:'link',source_id:scene.source_id,
        entity_ref:link.relation_owner_entity_ref,
        property_ref:link.relation_property_id,
        projection_instance_id:scene.projection_instance_id,
        start:link.start??link.source.position,
        end:link.end??link.target.position,
      });
    }
  }
  const result=hitTestSpatialTargets({boxes,segments},point,project,{
    tolerance:2*point.cssScale,linkTolerance:8*point.cssScale,
  });
  if(!result)return null;
  if(['entity','property','state_value'].includes(result.kind)){
    const box=boxes.find(item=>item.kind===result.kind
      &&item.source_id===result.source_id
      &&item.entity_ref===result.entity_ref
      &&item.property_ref===result.property_ref
      &&item.projection_instance_id===result.projection_instance_id);
    if(box){
      // Exact-identity == collapse yields a merged render id that is not
      // present in the underlying per-instance selection store. Resolve
      // the actual canonical Entity representation in this instance.
      const backing=sourceScenes().find(scene=>
        scene.source_id===result.source_id
        &&scene.projection_instance_id===result.projection_instance_id)
        ?.nodes.find(node=>node.canonical_ref===result.entity_ref
          &&node.render_endpoint_proxy!==true);
      result.projection_id=backing?.projection_id??box.projection_id;
    }
  }
  return result;
}
function canvasForSpatialPicking(){
  return document.getElementById('scene');
}
function pickNodeAt(clientX, clientY) {
  const density = devicePixelRatio || 1; const x = clientX * density; const y = clientY * density; const vp = viewProjection();
  let winner = null; let bestDepth = Infinity;
  for (const scene of sourceScenes()) for (const node of scene.nodes) {
    const bounds = sourceNodeScreenBounds(node, vp); if (!bounds) continue;
    if (x >= bounds.minX && x <= bounds.maxX && y >= bounds.minY && y <= bounds.maxY && bounds.depth < bestDepth) { winner = node; bestDepth = bounds.depth; }
  }
  return winner;
}
function nodesInScreenBox(box) {
  const density = devicePixelRatio || 1; const left = Math.min(box.startX, box.currentX) * density; const right = Math.max(box.startX, box.currentX) * density;
  const top = Math.min(box.startY, box.currentY) * density; const bottom = Math.max(box.startY, box.currentY) * density; const vp = viewProjection(); const result = [];
  for (const scene of sourceScenes()) for (const node of scene.nodes) {
    const center = project(node.position, vp); if (center && center[0] >= left && center[0] <= right && center[1] >= top && center[1] <= bottom) result.push(node);
  }
  return result;
}
function fitSourcesToView() {
  // Only visible Projection geometry contributes to camera framing.
  const nodes=sourceScenes().flatMap(scene=>scene.nodes??[]);
  if(!nodes.length)return null;
  const workspace=assertWorkspace();
  const camera=workspace.camera;
  const settings=workspace.settings.camera;
  const fit=fitCameraToNodes(nodes,{
    position:camera.position,reference:camera.reference,fov:camera.fov,
    aspect:Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight),
    nearClip:settings.near_clip,farClip:settings.far_clip,
  });
  if(!fit)return null;
  camera.position=fit.position;
  camera.reference=fit.reference;
  // Clip distances are presentation parameters and must span fitted nodes.
  settings.near_clip=fit.nearClip;
  settings.far_clip=fit.farClip;
  syncCameraAnglesToActive();
  StructureRenderBatch.invalidate('cw_sources_fit');
  return {center:fit.reference,node_count:nodes.length,
    camera_distance:fit.distance,near_clip:fit.nearClip,
    far_clip:fit.farClip};
}
function mountProjectionSource(source, projection) {
  if (!source || typeof source.id !== 'string' || !source.id) throw new Error('CW source descriptor requires id');
  if (!projection || typeof projection !== 'object') throw new Error(`CW projection missing for ${source.id}`);
  assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== source.id);
  assertWorkspace().sources.push({ ...source });
  const scoped=displayProjectionModel(projection,source.ruleset_context);
  scoped.authoring_catalog=displayAuthoringCatalog(
    projection.authoring_catalog,source.ruleset_context);
  projections.set(source.id, scoped);
  ensurePrimaryProjection(source.id);
  StructureRenderBatch.invalidate(`cw_mounted:${source.id}`); renderSourcesPanel(); ProjectionVisibility.renderControls(); fitSourcesToView();
  return source.id;
}
function replaceProjectionModel(sourceId, projection) {
  const descriptor=sourceDescriptor(sourceId);
  if(!descriptor)throw Error(`CW model not found: ${sourceId}`);
  const existing=projections.get(sourceId);
  const scoped=displayProjectionModel(projection,descriptor.ruleset_context);
  scoped.authoring_catalog=displayAuthoringCatalog(
    projection.authoring_catalog??existing?.authoring_catalog,
    descriptor.ruleset_context);
  // Every accepted edit reuses the same source and projection identities,
  // with the verified local scope reapplied before a frame is rendered.
  projections.set(sourceId,scoped);
  // Notify the Structure host of an accepted revision, not a model copy.
  // The host can reload its own canonical source snapshot if it is stale.
  if(window.parent!==window&&typeof scoped.source_revision==='string')
    window.parent.postMessage({
      type:'structure:cw3d:revision',
      source_id:sourceId,source_revision:scoped.source_revision,
    },location.origin);
  ensurePrimaryProjection(sourceId);
  const visibleTypes=new Set((scoped.canonical_relation_records??[])
    .map(record=>record.link_type_ref).filter(Boolean));
  const invalid=[];
  for(const instance of assertWorkspace().projections){
    if(instance.source_id!==sourceId)continue;
    const current=instance.topology_ref;
    if(typeof current==='string'&&current.startsWith('link:')
      &&!visibleTypes.has(current.slice(5))){
      invalid.push(current);
      // Explicitly recorded presentation fallback: a removed Link type
      // cannot continue claiming an active canonical topology.
      instance.topology_unavailable=current;
      instance.topology_ref='structure_tree';
    }
  }
  if(invalid.length){
    status('CW projection topology unavailable after accepted update: '+
      [...new Set(invalid)].join(', ')+'; showing StructureTree');
  }
  StructureRenderBatch.invalidate(`cw_reprojected:${sourceId}`); renderSourcesPanel(); ProjectionVisibility.renderControls();
  return projection;
}
function removeSource(sourceId) {
  assertWorkspace().sources = assertWorkspace().sources.filter(source => source.id !== sourceId);
  assertWorkspace().projections = assertWorkspace().projections.filter(instance => instance.source_id !== sourceId);
  projections.delete(sourceId);
  state.selectedProjectionIds.clear(); state.activeProjectionId = null; state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate(`cw_removed:${sourceId}`); renderSourcesPanel(); ProjectionVisibility.renderControls();
}
function setSourceVisible(sourceId, visible) { const source = sourceDescriptor(sourceId); if (!source) return; source.visible = Boolean(visible); StructureRenderBatch.invalidate(`cw_visibility:${sourceId}`); renderSourcesPanel(); }
function sourceStats() { return { total: assertWorkspace().sources.length, attached: projections.size, projections: assertWorkspace().projections.length, nodes: [...projections.values()].reduce((sum, model) => sum + Number(model.summary?.semantic_nodes || 0), 0) }; }
function sourceRow(source) {
  const mounted = projections.has(source.id); const checkbox = SDOM.input({ type: 'checkbox', checked: source.visible }); checkbox.onchange = () => setSourceVisible(source.id, checkbox.checked);
  const remove = SDOM.button('Remove', { dataset: { sourceAction: 'remove', sourceId: source.id } });
  return SDOM.h('div', { className: 'workspace-source-row' }, [checkbox, SDOM.h('strong', { text: source.name }), SDOM.h('code', { text: source.id }), SDOM.h('small', { text: mounted ? `${projections.get(source.id).summary?.semantic_nodes || 0} nodes` : 'CW not attached' }), remove]);
}
function renderSourcesPanel() {
  const list = document.querySelector('#workspaceSourcesList'); if (!list || !state.workspace) return; const sources = assertWorkspace().sources;
  SDOM.replace(list, sources.length ? sources.map(sourceRow) : SDOM.h('div', { text: 'No CW models' }));
  const summary = document.querySelector('#workspaceSourcesSummary');
  if (summary) { const stats = sourceStats(); summary.textContent = `${stats.total} CW models · ${stats.projections} projections · ${stats.nodes} nodes`; }
}
function resetTransientSourcesForWorkspace(workspace) {
  observedWorkspace = workspace; projections.clear(); state.selectedProjectionIds.clear(); state.selectedProjectionPositions.clear(); state.activeProjectionId = null; state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate('cw_workspace_replaced'); renderSourcesPanel(); ProjectionVisibility.renderControls();
}
function observeWorkspace() { if (state.workspace && state.workspace !== observedWorkspace) resetTransientSourcesForWorkspace(state.workspace); }
function installUi() {
  if (document.querySelector('#workspaceSourcesButton')) return;
  observedWorkspace = state.workspace;
  const toolbar = $('#toolbar');
  const addButton = SDOM.button('Add CW', { id: 'addCWSource', title: 'Load a self-contained CW package.' });
  const sourcesButton = SDOM.button('CW Models', { id: 'workspaceSourcesButton', title: 'Manage loaded CW models' });
  const panel = SDOM.h('aside', { id: 'workspaceSourcesPanel', hidden: true, className: 'workspace-sources-panel' }, [SDOM.h('h3', { text: 'CW Models' }), SDOM.h('div', { id: 'workspaceSourcesSummary', className: 'muted' }), SDOM.h('div', { id: 'workspaceSourcesList', className: 'workspace-sources-list' }), SDOM.button('Fit CW', { id: 'fitWorkspaceSources' }), SDOM.button('Close', { id: 'closeWorkspaceSources' })]);
  toolbar.append(addButton, sourcesButton); document.body.appendChild(panel);
  sourcesButton.onclick = () => { panel.hidden = false; renderSourcesPanel(); };
  $('#closeWorkspaceSources').onclick = () => { panel.hidden = true; }; $('#fitWorkspaceSources').onclick = () => fitSourcesToView();
  $('#workspaceSourcesList').addEventListener('click', event => { const button = event.target.closest('button[data-source-action]'); if (button?.dataset.sourceAction === 'remove') removeSource(button.dataset.sourceId); });
  renderSourcesPanel();
}

StructureRenderPipeline.addBeforeFrame('cw-source-lifecycle', observeWorkspace, -100);
StructureRenderPipeline.addPass('cw-sources', drawSources, 100);
window.addEventListener('load', installUi, { once: true });

function acceptedSourceRevision(sourceId){
  const revision=projections.get(sourceId)?.source_revision;
  if(typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))
    throw Error('CW accepted source revision missing; reload before editing');
  return revision;
}
const WorkspaceSources = Object.freeze({
  acceptedSourceRevision, mountProjectionSource, replaceProjectionModel, removeSource,
  setSourceVisible, applySharedProjectionVisibility, fitSourcesToView,centerSources,
  renderSourcesPanel, resetTransientSourcesForWorkspace,
  // Spatial presentation creates additional Projection instances, never CW data.
  createProjectionInstance,
  pickNodeAt,pickCanonicalTargetAt,nodesInScreenBox,sourceNodeScreenBounds,
  stats: sourceStats, projections, sourceScenes,
  viewModes: ProjectionViewModes.modes, dimensionalities: ProjectionViewModes.dimensionalities, exactEntityIdentity, validateProjectionIdentityUniqueness,
  activeProjectionContext, projectionContextForRenderId, detachProjectionFromNode, setProjectionDepth, setProjectionHierarchy, setProjectionDimensionality,
  setProjectionTopology, setProjectionViewMode,
  setProjectionTranslation,setProjectionRotation,setProjectionScale,
  resetProjectionLayout,snapProjectionRotation90,
  navigateProjectionRoot,hierarchySubtreeDragState,setHierarchyNodePositions,
  localToWorld, projectionInstance, projectionDescriptors, hierarchyState,
});

registerService('workspaceSources', WorkspaceSources);
export { WorkspaceSources };
