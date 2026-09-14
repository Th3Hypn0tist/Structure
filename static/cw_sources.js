// Structure source host. Structure acquires and projects CW only.
import {
  SDOM, $, status, fetchJson, assertWorkspace, state, registerService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { RepositoryProjectionRenderer } from './repository_projection_renderer.js';
import { ProjectionViewModes } from './projection_view_modes.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { project, viewProjection } from './scene_view.js';
import { reportStructureError } from './ui_shell.js';

const CW_SUFFIX = '.cw';
const projections = new Map();
const projectionInstances = new Map();
const attachedFiles = new Map();
let projectionSerial = 1;
let pickerTargetSourceId = null;
let observedWorkspace = null;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}
function relativePath(file) { return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/'); }
function cwFiles(files) { return [...files].filter(file => suffix(relativePath(file)) === CW_SUFFIX); }
function modelName(files, fallback = 'CW') {
  const first = relativePath(files[0]);
  return first.includes('/') ? first.split('/')[0] : fallback;
}
function slug(value) { return String(value).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'cw'; }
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
function rotatePointAround(point, center, rotationDeg) {
  const radians = rotationDeg.map(value => normalizeDegrees(value) * Math.PI / 180);
  let [x, y, z] = point.map((value, axis) => value - center[axis]);
  let c = Math.cos(radians[0]); let s = Math.sin(radians[0]);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(radians[1]); s = Math.sin(radians[1]);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(radians[2]); s = Math.sin(radians[2]);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x + center[0], y + center[1], z + center[2]];
}
function sceneCentroid(nodes) {
  if (!nodes.length) return [0, 0, 0];
  return [0, 1, 2].map(axis => nodes.reduce((sum, node) => sum + node.position[axis], 0) / nodes.length);
}

function nextSourceId(name) {
  const used = new Set(assertWorkspace().sources.map(source => source.id));
  const base = `cw:${slug(name)}`;
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}:${index}`)) index += 1;
  return `${base}:${index}`;
}
function descriptor(sourceId) { return assertWorkspace().sources.find(source => source.id === sourceId) || null; }
function hierarchyIdFor(model) {
  const defs = RepositoryProjectionScene.hierarchyDefinitions(model);
  return model.active_hierarchy_id || defs.find(item => item.default)?.hierarchy_id || defs[0]?.hierarchy_id || null;
}
function projectionViewModel(instance) {
  const model = projections.get(instance.source_id);
  if (!model) throw new Error(`CW source is not mounted: ${instance.source_id}`);
  return {
    ...model,
    active_hierarchy_id: instance.hierarchy_id,
    hierarchy_view: {
      hierarchy_id: instance.hierarchy_id,
      hierarchy_depth: instance.depth,
      level_count: instance.depth,
      anchor_projection_id: instance.root_projection_id,
      last_child_by_parent: instance.last_child_by_parent,
      last_parent_by_child: instance.last_parent_by_child,
    },
  };
}
function removeProjectionInstancesForSource(sourceId) {
  for (const [id, instance] of projectionInstances) if (instance.source_id === sourceId) projectionInstances.delete(id);
}
function ensurePrimaryProjection(sourceId) {
  const existing = [...projectionInstances.values()].find(instance => instance.source_id === sourceId && instance.primary);
  if (existing) return existing;
  const model = projections.get(sourceId);
  if (!model) return null;
  const hierarchyId = hierarchyIdFor(model);
  if (!hierarchyId) return null;
  const viewModel = { ...model, active_hierarchy_id: hierarchyId, hierarchy_view: null };
  const root = RepositoryProjectionScene.defaultHierarchyAnchor(viewModel);
  if (!root) return null;
  const instance = {
    id: `projection:${sourceId}:primary`, abstraction_kind: 'projection', source_id: sourceId,
    hierarchy_id: hierarchyId, root_projection_id: root, depth: RepositoryProjectionScene.DEFAULT_HIERARCHY_LEVEL_COUNT,
    dimensionality: '3d', view_mode: 'semantic_space', translation: [0, 0, 0], rotation_deg: [0, 0, 0],
    primary: true, detached: false, order: 0, last_child_by_parent: {}, last_parent_by_child: {}, hierarchy_node_offsets: {},
  };
  projectionInstances.set(instance.id, instance);
  return instance;
}
function instancesForSource(sourceId) {
  ensurePrimaryProjection(sourceId);
  return [...projectionInstances.values()].filter(instance => instance.source_id === sourceId)
    .sort((a, b) => Number(a.order) - Number(b.order) || a.id.localeCompare(b.id));
}
function nextProjectionInstanceId(sourceId) {
  let id;
  do id = `projection:${sourceId}:detached:${projectionSerial++}`;
  while (projectionInstances.has(id));
  return id;
}
function scopedNodeId(instanceId, sourceProjectionId) { return `${instanceId}::${sourceProjectionId}`; }
function hierarchyOffsetStore(instance) {
  if (!instance.hierarchy_node_offsets || typeof instance.hierarchy_node_offsets !== 'object') instance.hierarchy_node_offsets = {};
  const hierarchyId = String(instance.hierarchy_id || 'cw_structure');
  if (!instance.hierarchy_node_offsets[hierarchyId] || typeof instance.hierarchy_node_offsets[hierarchyId] !== 'object') instance.hierarchy_node_offsets[hierarchyId] = {};
  return instance.hierarchy_node_offsets[hierarchyId];
}
function hierarchySubtreeDragState(instanceId, sourceProjectionId) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const index = RepositoryProjectionScene.hierarchyIndex(projectionViewModel(instance));
  const startRef = index?.refByProjectionId.get(sourceProjectionId);
  if (!index || !startRef || !index.memberRefs.has(startRef)) return [];
  const visited = new Set(); const queue = [startRef];
  while (queue.length) {
    const ref = queue.shift();
    if (!ref || visited.has(ref)) continue;
    visited.add(ref);
    for (const edge of index.childrenByParent.get(ref) || []) {
      const childRef = edge.member_ref || edge.child_ref || edge.target_ref || null;
      if (typeof childRef === 'string' && childRef) queue.push(childRef);
    }
  }
  const store = hierarchyOffsetStore(instance);
  return [...visited].map(ref => index.nodeByRef.get(ref)?.projection_id).filter(Boolean)
    .map(source_projection_id => ({ source_projection_id, offset: vector3(store[source_projection_id] || [0, 0, 0], 'Projection node offset') }));
}
function setHierarchyNodeOffsets(instanceId, updates) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const store = hierarchyOffsetStore(instance);
  for (const update of updates || []) store[update.source_projection_id] = vector3(update.offset, 'Projection node offset');
  StructureRenderBatch.invalidate(`projection_hierarchy_node_offsets:${instanceId}`);
  return instance;
}

function applySharedProjectionVisibility(scene) {
  return { ...scene, links: scene.links.filter(link => ProjectionVisibility.isProjectedLinkVisible(link.link_kind, link.ruleset_ref || null)) };
}
function applyProjectionTransform(scene, instance) {
  const translation = vector3(instance.translation || [0, 0, 0], 'Projection translation');
  const rotation = vector3(instance.rotation_deg || [0, 0, 0], 'Projection rotation');
  const offsets = hierarchyOffsetStore(instance);
  const offsetNodes = scene.nodes.map(node => {
    const offset = vector3(offsets[node.projection_id] || [0, 0, 0], 'Projection node offset');
    return { ...node, position: node.position.map((value, axis) => value + offset[axis]) };
  });
  const center = sceneCentroid(offsetNodes);
  return { ...scene, nodes: offsetNodes.map(node => ({ ...node, position: rotatePointAround(node.position, center, rotation).map((value, axis) => value + translation[axis]) })) };
}
function scopeScene(scene, instance) {
  const transformed = applyProjectionTransform(scene, instance);
  const idMap = new Map(transformed.nodes.map(node => [node.projection_id, scopedNodeId(instance.id, node.projection_id)]));
  const nodes = transformed.nodes.map(node => {
    const source_projection_id = node.projection_id;
    const projection_id = idMap.get(source_projection_id);
    state.selectedProjectionPositions?.set(projection_id, node.position);
    return { ...node, source_projection_id, projection_instance_id: instance.id, projection_id, render_id: projection_id };
  });
  const links = transformed.links.map(link => ({
    ...link, source_link_projection_id: link.projection_id, projection_instance_id: instance.id,
    projection_id: `${instance.id}::${link.projection_id}`,
    source_projection_id: idMap.get(link.source_projection_id), target_projection_id: idMap.get(link.target_projection_id),
  })).filter(link => link.source_projection_id && link.target_projection_id);
  return { ...transformed, projection_instance_id: instance.id, projection_abstraction: instance, nodes, links };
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
function projectionScene(instance, groupOffset) {
  const base = RepositoryProjectionScene.buildScene(projectionViewModel(instance), groupOffset);
  const visible = applySharedProjectionVisibility(base);
  const viewed = ProjectionViewModes.apply(visible, instance.view_mode || 'semantic_space', instance.dimensionality || '3d');
  return validateProjectionIdentityUniqueness(scopeScene(viewed, instance));
}
function sourceScenes() {
  const scenes = []; let groupOffset = 0;
  for (const source of assertWorkspace().sources) {
    if (!source.visible || !projections.has(source.id)) continue;
    for (const instance of instancesForSource(source.id)) { scenes.push(projectionScene(instance, groupOffset)); groupOffset += 3; }
  }
  return scenes;
}
function drawSources() { for (const scene of sourceScenes()) RepositoryProjectionRenderer.drawScene(scene); }
function projectionContextForRenderId(renderId) {
  if (!renderId) return null;
  for (const scene of sourceScenes()) {
    const node = scene.nodes.find(item => item.projection_id === renderId);
    if (!node) continue;
    const instance = projectionInstances.get(scene.projection_instance_id);
    return { scene, node, instance, model: projections.get(instance.source_id) };
  }
  return null;
}
function activeProjectionContext() {
  return projectionContextForRenderId(state.activeProjectionId) || (() => {
    const first = sourceScenes()[0]; if (!first) return null;
    const instance = projectionInstances.get(first.projection_instance_id);
    return { scene: first, node: first.nodes[0] || null, instance, model: projections.get(instance.source_id) };
  })();
}
function detachProjectionFromNode(nodeOrRenderId) {
  const context = typeof nodeOrRenderId === 'string' ? projectionContextForRenderId(nodeOrRenderId) : projectionContextForRenderId(nodeOrRenderId?.projection_id);
  if (!context?.node || !context.instance) throw new Error('Detach Projection requires a projected CW node');
  const sourceProjectionId = context.node.source_projection_id;
  const instance = {
    id: nextProjectionInstanceId(context.instance.source_id), abstraction_kind: 'projection', source_id: context.instance.source_id,
    hierarchy_id: context.instance.hierarchy_id, root_projection_id: sourceProjectionId, depth: 1,
    dimensionality: context.instance.dimensionality || '3d', view_mode: context.instance.view_mode || 'semantic_space',
    translation: [0, 0, 0], rotation_deg: [...(context.instance.rotation_deg || [0, 0, 0])], primary: false, detached: true,
    order: Math.max(0, ...instancesForSource(context.instance.source_id).map(item => Number(item.order) || 0)) + 1,
    last_child_by_parent: {}, last_parent_by_child: {}, hierarchy_node_offsets: {},
  };
  projectionInstances.set(instance.id, instance);
  const renderId = scopedNodeId(instance.id, sourceProjectionId);
  state.selectedProjectionIds.clear(); state.selectedProjectionIds.add(renderId);
  state.activeProjectionId = renderId; state.activeProjectionInstanceId = instance.id;
  StructureRenderBatch.invalidate(`projection_detached:${instance.id}`);
  return instance;
}
function setProjectionDepth(instanceId, depth) {
  const instance = projectionInstances.get(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.depth = depth === null || depth === 'all' || Number(depth) === 0 ? null : Number(depth);
  StructureRenderBatch.invalidate(`projection_depth:${instanceId}`); return instance;
}
function setProjectionHierarchy(instanceId, hierarchyId) {
  const instance = projectionInstances.get(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const available = new Set(RepositoryProjectionScene.hierarchyDefinitions(projections.get(instance.source_id)).map(item => item.hierarchy_id));
  if (!available.has(hierarchyId)) throw new Error(`Hierarchy is not available: ${hierarchyId}`);
  instance.hierarchy_id = hierarchyId;
  const viewModel = projectionViewModel(instance);
  const index = RepositoryProjectionScene.hierarchyIndex(viewModel);
  const currentRef = index?.refByProjectionId.get(instance.root_projection_id);
  if (!currentRef || !index?.memberRefs?.has(currentRef)) instance.root_projection_id = RepositoryProjectionScene.defaultHierarchyAnchor(viewModel);
  instance.last_child_by_parent = {}; instance.last_parent_by_child = {};
  StructureRenderBatch.invalidate(`projection_hierarchy:${instanceId}:${hierarchyId}`); return instance;
}
function setProjectionDimensionality(instanceId, dimensionality) {
  const instance = projectionInstances.get(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.dimensionality = ProjectionViewModes.requireDimensionality(dimensionality);
  StructureRenderBatch.invalidate(`projection_dimensionality:${instanceId}`); return instance;
}
function setProjectionViewMode(instanceId, modeId) {
  const instance = projectionInstances.get(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  ProjectionViewModes.requireMode(modeId); instance.view_mode = modeId;
  StructureRenderBatch.invalidate(`projection_view_mode:${instanceId}`); return instance;
}
function setProjectionTranslation(instanceId, translation) {
  const instance = projectionInstances.get(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.translation = vector3(translation, 'Projection translation'); StructureRenderBatch.invalidate(`projection_translation:${instanceId}`); return instance;
}
function setProjectionRotation(instanceId, rotationDeg, snapToRightAngles = false) {
  const instance = projectionInstances.get(instanceId); if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const rotation = vector3(rotationDeg, 'Projection rotation'); instance.rotation_deg = snapToRightAngles ? snapProjectionRotation90(rotation) : rotation.map(normalizeDegrees);
  StructureRenderBatch.invalidate(`projection_rotation:${instanceId}`); return instance;
}
function navigateProjectionRoot(instanceId, direction, preview = false) {
  const instance = projectionInstances.get(instanceId); if (!instance) return null;
  const viewModel = projectionViewModel(instance);
  const target = RepositoryProjectionScene.hierarchyNavigationTarget(viewModel, instance.root_projection_id, direction, { preview });
  if (!preview && target) {
    instance.root_projection_id = target;
    instance.last_child_by_parent = viewModel.hierarchy_view.last_child_by_parent || {};
    instance.last_parent_by_child = viewModel.hierarchy_view.last_parent_by_child || {};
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
  const nodes = sourceScenes().flatMap(scene => scene.nodes); if (!nodes.length) return null;
  const min = [Infinity, Infinity, Infinity]; const max = [-Infinity, -Infinity, -Infinity];
  for (const node of nodes) for (let axis = 0; axis < 3; axis++) { min[axis] = Math.min(min[axis], node.position[axis] - node.half_size[axis]); max[axis] = Math.max(max[axis], node.position[axis] + node.half_size[axis]); }
  const center = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2); const span = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 4); const camera = assertWorkspace().camera;
  state.lookAtEntityId = null; camera.reference = center; camera.position = [center[0], center[1] + span * .3, center[2] + span * 1.7]; camera.yaw = 0;
  StructureRenderBatch.invalidate('cw_sources_fit'); return { center, node_count: nodes.length };
}

function mountProjectionSource(source, projection) {
  if (!source || typeof source.id !== 'string' || !source.id) throw new Error('CW source descriptor requires id');
  if (!projection || typeof projection !== 'object') throw new Error(`CW projection missing for ${source.id}`);
  assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== source.id);
  assertWorkspace().sources.push({ ...source });
  projections.set(source.id, projection);
  attachedFiles.delete(source.id);
  removeProjectionInstancesForSource(source.id);
  ensurePrimaryProjection(source.id);
  StructureRenderBatch.invalidate(`cw_mounted:${source.id}`);
  renderSourcesPanel();
  fitSourcesToView();
  return source.id;
}
async function projectFiles(sourceId, files) {
  const source = descriptor(sourceId); if (!source) throw new Error(`CW model not found: ${sourceId}`);
  const received = [...files];
  const selected = cwFiles(received);
  if (!selected.length) throw new Error('No .cw artifacts found in selected folder');
  const payloadFiles = [];
  for (const file of selected) payloadFiles.push({ path: relativePath(file), content: await file.text() });
  const ignored = received.length - selected.length;
  status(`reading CW ${source.name || sourceId} · ${payloadFiles.length} artifacts${ignored ? ` · ignored ${ignored} non-CW file${ignored === 1 ? '' : 's'}` : ''}`);
  const payload = await fetchJson('/api/cw/projection', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source_id: sourceId, files: payloadFiles }) });
  projections.set(sourceId, payload.projection); attachedFiles.set(sourceId, selected); removeProjectionInstancesForSource(sourceId); ensurePrimaryProjection(sourceId);
  StructureRenderBatch.invalidate(`cw_loaded:${sourceId}`); renderSourcesPanel(); fitSourcesToView(); return payload.projection;
}
async function addCW(files) {
  const selected = cwFiles(files);
  if (!selected.length) throw new Error('No .cw artifacts found in selected folder');
  const name = modelName(selected); const source = { id: nextSourceId(name), name, transport: 'cw', origin: name, read_only: true, visible: true };
  assertWorkspace().sources.push(source);
  try { await projectFiles(source.id, selected); } catch (error) { assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== source.id); throw error; }
  return source.id;
}
async function reloadSource(sourceId) {
  const files = attachedFiles.get(sourceId); if (!files) { pickerTargetSourceId = sourceId; $('#workspaceCWPicker').click(); return; }
  await projectFiles(sourceId, files);
}
function removeSource(sourceId) {
  assertWorkspace().sources = assertWorkspace().sources.filter(source => source.id !== sourceId); projections.delete(sourceId); attachedFiles.delete(sourceId); removeProjectionInstancesForSource(sourceId);
  state.selectedProjectionIds.clear(); state.activeProjectionId = null; state.activeProjectionInstanceId = null; StructureRenderBatch.invalidate(`cw_removed:${sourceId}`); renderSourcesPanel();
}
function setSourceVisible(sourceId, visible) { const source = descriptor(sourceId); if (!source) return; source.visible = Boolean(visible); StructureRenderBatch.invalidate(`cw_visibility:${sourceId}`); renderSourcesPanel(); }
function sourceStats() { return { total: assertWorkspace().sources.length, attached: projections.size, projections: projectionInstances.size, nodes: [...projections.values()].reduce((sum, model) => sum + Number(model.summary?.semantic_nodes || 0), 0) }; }
function sourceRow(source) {
  const mounted = projections.has(source.id); const checkbox = SDOM.input({ type: 'checkbox', checked: source.visible }); checkbox.onchange = () => setSourceVisible(source.id, checkbox.checked);
  const reload = SDOM.button(mounted ? 'Reload' : 'Attach', { dataset: { sourceAction: 'reload', sourceId: source.id } }); const remove = SDOM.button('Remove', { dataset: { sourceAction: 'remove', sourceId: source.id } });
  return SDOM.h('div', { className: 'workspace-source-row' }, [checkbox, SDOM.h('strong', { text: source.name }), SDOM.h('code', { text: source.id }), SDOM.h('small', { text: mounted ? `${projections.get(source.id).summary?.semantic_nodes || 0} #FILE entities` : 'detached CW' }), reload, remove]);
}
function renderSourcesPanel() {
  const list = $('#workspaceSourcesList'); if (!list || !state.workspace) return; const sources = assertWorkspace().sources;
  SDOM.replace(list, sources.length ? sources.map(sourceRow) : SDOM.h('div', { text: 'No CW models' }));
  const stats = sourceStats(); $('#workspaceSourcesSummary').textContent = `${stats.total} CW models · ${stats.projections} projections · ${stats.nodes} #FILE entities`;
}
function resetTransientSourcesForWorkspace(workspace) {
  observedWorkspace = workspace; projections.clear(); projectionInstances.clear(); attachedFiles.clear(); state.selectedProjectionIds.clear(); state.selectedProjectionPositions.clear(); state.projectionPositionOffsets.clear(); state.activeProjectionId = null; state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate('cw_workspace_replaced'); renderSourcesPanel();
}
function observeWorkspace() { if (state.workspace && state.workspace !== observedWorkspace) resetTransientSourcesForWorkspace(state.workspace); }
function installUi() {
  observedWorkspace = state.workspace; const toolbar = $('#toolbar'); const exportButton = $('#exportCw');
  const addButton = SDOM.button('Add CW', { id: 'addCWSource', title: 'Load a CW model. Source code must be converted to CW before Structure.' });
  const sourcesButton = SDOM.button('CW Models', { id: 'workspaceSourcesButton', title: 'Manage loaded CW models' });
  const picker = SDOM.input({ id: 'workspaceCWPicker', type: 'file', multiple: true, hidden: true, attrs: { webkitdirectory: '', directory: '', accept: CW_SUFFIX } });
  const panel = SDOM.h('aside', { id: 'workspaceSourcesPanel', hidden: true, className: 'workspace-sources-panel' }, [SDOM.h('h3', { text: 'CW Models' }), SDOM.h('div', { id: 'workspaceSourcesSummary', className: 'muted' }), SDOM.h('div', { id: 'workspaceSourcesList', className: 'workspace-sources-list' }), SDOM.button('Fit CW', { id: 'fitWorkspaceSources' }), SDOM.button('Close', { id: 'closeWorkspaceSources' })]);
  toolbar.insertBefore(addButton, exportButton); toolbar.insertBefore(sourcesButton, exportButton); toolbar.appendChild(picker); document.body.appendChild(panel);
  addButton.onclick = () => { pickerTargetSourceId = null; picker.click(); }; sourcesButton.onclick = () => { panel.hidden = false; renderSourcesPanel(); }; $('#closeWorkspaceSources').onclick = () => { panel.hidden = true; }; $('#fitWorkspaceSources').onclick = () => fitSourcesToView();
  $('#workspaceSourcesList').addEventListener('click', event => { const button = event.target.closest('button[data-source-action]'); if (!button) return; const sourceId = button.dataset.sourceId; if (button.dataset.sourceAction === 'remove') removeSource(sourceId); else reloadSource(sourceId).catch(error => reportStructureError(error, { type: 'cw_reload', source_id: sourceId })); });
  picker.onchange = async () => { try { if (!picker.files?.length) return; if (pickerTargetSourceId) await projectFiles(pickerTargetSourceId, picker.files); else await addCW(picker.files); } catch (error) { reportStructureError(error, { type: 'cw_load' }); status(`CW error: ${error.message}`); } finally { pickerTargetSourceId = null; picker.value = ''; } };
  renderSourcesPanel();
}

StructureRenderPipeline.addBeforeFrame('cw-source-lifecycle', observeWorkspace, -100);
StructureRenderPipeline.addPass('cw-sources', drawSources, 100);
window.addEventListener('load', installUi, { once: true });

const WorkspaceSources = Object.freeze({
  addCW, projectFiles, mountProjectionSource, reloadSource, removeSource, setSourceVisible, applySharedProjectionVisibility, fitSourcesToView, renderSourcesPanel, resetTransientSourcesForWorkspace,
  pickNodeAt, nodesInScreenBox, sourceNodeScreenBounds, stats: sourceStats, projections, projectionInstances, sourceScenes,
  viewModes: ProjectionViewModes.modes, dimensionalities: ProjectionViewModes.dimensionalities, exactEntityIdentity, validateProjectionIdentityUniqueness,
  activeProjectionContext, projectionContextForRenderId, detachProjectionFromNode, setProjectionDepth, setProjectionHierarchy, setProjectionDimensionality,
  setProjectionViewMode, setProjectionTranslation, setProjectionRotation, snapProjectionRotation90, navigateProjectionRoot, hierarchySubtreeDragState, setHierarchyNodeOffsets,
});

registerService('workspaceSources', WorkspaceSources);
export { WorkspaceSources };
