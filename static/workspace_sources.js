// Workspace Repo registry and runtime Projection Abstraction instances.
// Acquisition transport, StructureTree semantics and Projection view state stay separate.
import {
  SDOM, $, status, fetchJson, assertWorkspace, state, registerService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { RepositoryProjectionRenderer } from './repository_projection_renderer.js';
import { ProjectionViewModes } from './projection_view_modes.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { Drawing } from './drawing.js';
import { project, viewProjection } from './scene_view.js';
import { reportStructureError } from './ui_shell.js';

const REPO_SUFFIXES = new Set([
  '.json', '.md',
  '.py', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.html', '.htm', '.css',
  '.c', '.h', '.cc', '.cpp', '.cxx', '.hpp', '.hh', '.cs', '.java', '.kt', '.kts',
  '.go', '.rs', '.php', '.hgi',
]);
const ACQUISITION_TRANSPORTS = Object.freeze(['directory', 'github', 'url']);
const SAME_ENTITY_RGB = Object.freeze([.95, .82, .12]);
const RELATION_VIEW_MODES = new Set(['dependencies', 'relations', 'semantic_space', 'semantic_map']);

const projections = new Map();
const projectionInstances = new Map();
const attachedFiles = new Map();
let projectionSerial = 1;
let pickerTargetSourceId = null;
let observedWorkspace = null;
let sameEntityOverlayVisible = true;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}
function relativePath(file) { return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/'); }
function repoName(files, fallback = 'Repo') { return relativePath(files[0]).split('/')[0] || fallback; }
function slug(value) { return String(value).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'repo'; }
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
  const base = `repo:${slug(name)}`;
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}:${index}`)) index += 1;
  return `${base}:${index}`;
}
function descriptor(sourceId) { return assertWorkspace().sources.find(source => source.id === sourceId) || null; }
function visibleMountedSources() { return assertWorkspace().sources.filter(source => source.visible && projections.has(source.id)); }

function hierarchyIdFor(model) {
  const defs = RepositoryProjectionScene.hierarchyDefinitions(model);
  return model.active_hierarchy_id || defs.find(item => item.default)?.hierarchy_id || defs[0]?.hierarchy_id || null;
}
function projectionViewModel(instance) {
  const model = projections.get(instance.source_id);
  if (!model) throw new Error(`Projection source is not mounted: ${instance.source_id}`);
  return {
    ...model,
    active_hierarchy_id: instance.hierarchy_id,
    hierarchy_view: {
      hierarchy_id: instance.hierarchy_id,
      hierarchy_depth: instance.depth,
      level_count: instance.depth,
      anchor_projection_id: instance.root_projection_id,
      last_child_by_parent: instance.last_child_by_parent,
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
    id: `projection:${sourceId}:primary`,
    abstraction_kind: 'projection',
    source_id: sourceId,
    hierarchy_id: hierarchyId,
    root_projection_id: root,
    depth: RepositoryProjectionScene.DEFAULT_HIERARCHY_LEVEL_COUNT,
    dimensionality: '3d',
    view_mode: 'semantic_space',
    translation: [0, 0, 0],
    rotation_deg: [0, 0, 0],
    primary: true,
    detached: false,
    order: 0,
    last_child_by_parent: {},
  };
  projectionInstances.set(instance.id, instance);
  return instance;
}
function instancesForSource(sourceId) {
  ensurePrimaryProjection(sourceId);
  return [...projectionInstances.values()]
    .filter(instance => instance.source_id === sourceId)
    .sort((a, b) => Number(a.order) - Number(b.order) || a.id.localeCompare(b.id));
}
function nextProjectionInstanceId(sourceId) {
  let id;
  do id = `projection:${sourceId}:detached:${projectionSerial++}`;
  while (projectionInstances.has(id));
  return id;
}
function scopedNodeId(instanceId, sourceProjectionId) { return `${instanceId}::${sourceProjectionId}`; }

function applySharedProjectionVisibility(scene) {
  return {
    ...scene,
    links: scene.links.filter(link => link.implementation_evidence || ProjectionVisibility.isProjectedLinkVisible(link.link_kind, link.ruleset_ref || null)),
  };
}
function applyProjectionTransform(scene, instance) {
  const translation = vector3(instance.translation || [0, 0, 0], `Projection ${instance.id} translation`);
  const rotation = vector3(instance.rotation_deg || [0, 0, 0], `Projection ${instance.id} rotation`);
  const center = sceneCentroid(scene.nodes);
  const nodes = scene.nodes.map(node => ({
    ...node,
    position: rotatePointAround(node.position, center, rotation).map((value, axis) => value + translation[axis]),
  }));
  return { ...scene, nodes };
}
function scopeScene(scene, instance) {
  const transformed = applyProjectionTransform(scene, instance);
  const idMap = new Map(transformed.nodes.map(node => [node.projection_id, scopedNodeId(instance.id, node.projection_id)]));
  const nodes = transformed.nodes.map(node => {
    const sourceProjectionId = node.projection_id;
    const renderId = idMap.get(sourceProjectionId);
    state.selectedProjectionPositions?.set(renderId, node.position);
    return {
      ...node,
      source_projection_id: sourceProjectionId,
      projection_instance_id: instance.id,
      projection_id: renderId,
      render_id: renderId,
    };
  });
  const links = transformed.links.map(link => ({
    ...link,
    source_link_projection_id: link.projection_id,
    projection_instance_id: instance.id,
    projection_id: `${instance.id}::${link.projection_id}`,
    source_projection_id: idMap.get(link.source_projection_id),
    target_projection_id: idMap.get(link.target_projection_id),
  })).filter(link => link.source_projection_id && link.target_projection_id);
  return {
    ...transformed,
    projection_instance_id: instance.id,
    projection_abstraction: instance,
    nodes,
    links,
  };
}

function exactEntityIdentity(node) {
  if (typeof node?.canonical_binding_ref === 'string' && node.canonical_binding_ref && node.canonical_binding_state !== 'UNRESOLVED') return node.canonical_binding_ref;
  if (typeof node?.canonical_ref === 'string' && node.canonical_ref) return node.canonical_ref;
  if (typeof node?.observed_entity_ref === 'string' && node.observed_entity_ref) return node.observed_entity_ref;
  if (typeof node?.entity_id === 'string' && node.entity_id) return node.entity_id;
  if (typeof node?.structural_ref === 'string' && node.structural_ref) return node.structural_ref;
  return null;
}
function validateProjectionIdentityUniqueness(scene) {
  const seen = new Map();
  for (const node of scene.nodes) {
    const identity = exactEntityIdentity(node);
    if (!identity) continue;
    if (seen.has(identity)) throw new Error(`Projection ${scene.projection_instance_id} contains duplicate Entity identity ${identity}`);
    seen.set(identity, node.projection_id);
  }
  return scene;
}
function drawThickIdentityLine(start, end) {
  Drawing.line(start, end, SAME_ENTITY_RGB);
  Drawing.line([start[0], start[1], start[2] - .018], [end[0], end[1], end[2] - .018], SAME_ENTITY_RGB);
  Drawing.line([start[0], start[1], start[2] + .018], [end[0], end[1], end[2] + .018], SAME_ENTITY_RGB);
}
function drawSameEntityOverlay(scenes) {
  if (!sameEntityOverlayVisible || scenes.length < 2) return;
  const byIdentity = new Map();
  for (const scene of scenes) {
    validateProjectionIdentityUniqueness(scene);
    for (const node of scene.nodes) {
      const identity = exactEntityIdentity(node);
      if (!identity) continue;
      if (!byIdentity.has(identity)) byIdentity.set(identity, []);
      byIdentity.get(identity).push({ scene, node });
    }
  }
  for (const matches of byIdentity.values()) {
    for (let left = 0; left < matches.length; left++) for (let right = left + 1; right < matches.length; right++) {
      const a = matches[left];
      const b = matches[right];
      if (a.scene.projection_instance_id === b.scene.projection_instance_id) continue;
      drawThickIdentityLine(a.node.position, b.node.position);
    }
  }
}

function nodeIdentityForRelation(node) {
  for (const field of ['structural_ref', 'observed_entity_ref', 'entity_id', 'canonical_ref']) {
    if (typeof node?.[field] === 'string' && node[field]) return node[field];
  }
  return null;
}
function implementationRelationScene(instance, groupOffset) {
  if (!RELATION_VIEW_MODES.has(instance.view_mode)) return null;
  const model = projections.get(instance.source_id);
  const evidence = Array.isArray(model?.implementation_dependency_evidence) ? model.implementation_dependency_evidence : [];
  if (!evidence.length) return null;

  const byRef = new Map();
  const byProjectionId = new Map();
  for (const node of model.nodes || []) {
    const identity = nodeIdentityForRelation(node);
    if (identity) byRef.set(identity, node);
    if (node?.projection_id) byProjectionId.set(node.projection_id, node);
  }
  const rootNode = byProjectionId.get(instance.root_projection_id);
  const rootRef = nodeIdentityForRelation(rootNode);
  if (!rootNode || !rootRef || !byRef.has(rootRef)) return null;

  const outgoing = new Map();
  for (const item of evidence) {
    if (!item || item.resolution_status !== 'RESOLVED') continue;
    const sourceRef = item.source_entity_ref;
    const targetRef = item.target_entity_ref;
    if (!byRef.has(sourceRef) || !byRef.has(targetRef)) continue;
    if (!outgoing.has(sourceRef)) outgoing.set(sourceRef, []);
    outgoing.get(sourceRef).push(item);
  }
  for (const items of outgoing.values()) items.sort((a, b) => String(a.target_entity_ref).localeCompare(String(b.target_entity_ref)));
  if (!outgoing.has(rootRef)) return null;

  const maxDepth = instance.depth === null ? Infinity : Math.max(0, Number(instance.depth));
  const depthByRef = new Map([[rootRef, 0]]);
  const queue = [rootRef];
  while (queue.length) {
    const sourceRef = queue.shift();
    const depth = depthByRef.get(sourceRef) || 0;
    if (depth >= maxDepth) continue;
    for (const relation of outgoing.get(sourceRef) || []) {
      const targetRef = relation.target_entity_ref;
      if (!depthByRef.has(targetRef) || depth + 1 < depthByRef.get(targetRef)) {
        depthByRef.set(targetRef, depth + 1);
        queue.push(targetRef);
      }
    }
  }

  const levels = new Map();
  for (const [ref, depth] of depthByRef) {
    if (!levels.has(depth)) levels.set(depth, []);
    levels.get(depth).push(byRef.get(ref));
  }
  const positions = new Map();
  const groupX = groupOffset * 4.0;
  for (const [depth, nodes] of [...levels.entries()].sort((a, b) => a[0] - b[0])) {
    nodes.sort((a, b) => String(a.label || a.source_path || '').localeCompare(String(b.label || b.source_path || '')));
    const firstX = -(nodes.length - 1) * 1.6;
    nodes.forEach((node, index) => positions.set(node.projection_id, [groupX + firstX + index * 3.2, 2.2 + depth * 3.0, 0]));
  }

  const visibleProjectionIds = new Set([...depthByRef.keys()].map(ref => byRef.get(ref)?.projection_id).filter(Boolean));
  const nodes = (model.nodes || []).filter(node => visibleProjectionIds.has(node.projection_id)).map(node => ({
    ...node,
    position: positions.get(node.projection_id) || [groupX, 2.2, 0],
  }));
  const links = [];
  for (const item of evidence) {
    if (!item || item.resolution_status !== 'RESOLVED') continue;
    const source = byRef.get(item.source_entity_ref);
    const target = byRef.get(item.target_entity_ref);
    if (!source || !target || !visibleProjectionIds.has(source.projection_id) || !visibleProjectionIds.has(target.projection_id)) continue;
    links.push({
      projection_id: item.evidence_id || `implementation:${source.projection_id}:${target.projection_id}`,
      source_id: model.source_id,
      source_projection_id: source.projection_id,
      target_projection_id: target.projection_id,
      link_kind: 'implementation_import',
      implementation_evidence: true,
      semantic_status: 'evidence',
      evidence_kind: item.evidence_kind || 'implementation_import',
      canonical_dependency_status: item.canonical_dependency_status || 'UNRESOLVED',
    });
  }
  for (const link of model.links || []) {
    if (link.link_kind !== 'dependency') continue;
    if (!visibleProjectionIds.has(link.source_projection_id) || !visibleProjectionIds.has(link.target_projection_id)) continue;
    links.push(link);
  }
  return {
    kind: 'repository_renderer_scene',
    source_id: model.source_id,
    active_hierarchy_id: instance.hierarchy_id,
    hierarchy_view: projectionViewModel(instance).hierarchy_view,
    relation_topology: 'implementation_import',
    nodes,
    links,
    summary: model.summary,
  };
}
function projectionScene(instance, groupOffset) {
  const relationBase = implementationRelationScene(instance, groupOffset);
  const base = relationBase || RepositoryProjectionScene.buildScene(projectionViewModel(instance), groupOffset);
  const visible = applySharedProjectionVisibility(base);
  const viewed = ProjectionViewModes.apply(visible, instance.view_mode || 'semantic_space', instance.dimensionality || '3d');
  return validateProjectionIdentityUniqueness(scopeScene(viewed, instance));
}
function sourceScenes() {
  const scenes = [];
  let groupOffset = 0;
  for (const source of assertWorkspace().sources) {
    if (!source.visible || !projections.has(source.id)) continue;
    for (const instance of instancesForSource(source.id)) {
      scenes.push(projectionScene(instance, groupOffset));
      groupOffset += 3;
    }
  }
  return scenes;
}
function drawSources() {
  const scenes = sourceScenes();
  for (const scene of scenes) RepositoryProjectionRenderer.drawScene(scene);
  drawSameEntityOverlay(scenes);
}

function projectionContextForRenderId(renderId) {
  if (!renderId) return null;
  for (const scene of sourceScenes()) {
    const node = scene.nodes.find(item => item.projection_id === renderId);
    if (!node) continue;
    const instance = projectionInstances.get(scene.projection_instance_id);
    const model = projections.get(instance.source_id);
    return { scene, node, instance, model };
  }
  return null;
}
function activeProjectionContext() {
  if (!state.workspace) return null;
  return projectionContextForRenderId(state.activeProjectionId)
    || (state.activeProjectionInstanceId ? (() => {
      const instance = projectionInstances.get(state.activeProjectionInstanceId);
      if (!instance) return null;
      return { instance, model: projections.get(instance.source_id), scene: null, node: null };
    })() : null)
    || (() => {
      const first = sourceScenes()[0];
      if (!first) return null;
      const instance = projectionInstances.get(first.projection_instance_id);
      return { scene: first, node: first.nodes[0] || null, instance, model: projections.get(instance.source_id) };
    })();
}
function detachProjectionFromNode(nodeOrRenderId) {
  const context = typeof nodeOrRenderId === 'string'
    ? projectionContextForRenderId(nodeOrRenderId)
    : projectionContextForRenderId(nodeOrRenderId?.projection_id);
  if (!context?.node || !context.instance) throw new Error('Detach Projection requires a projected StructureTree node');
  const sourceProjectionId = context.node.source_projection_id;
  const instance = {
    id: nextProjectionInstanceId(context.instance.source_id),
    abstraction_kind: 'projection',
    source_id: context.instance.source_id,
    hierarchy_id: context.instance.hierarchy_id,
    root_projection_id: sourceProjectionId,
    depth: 1,
    dimensionality: context.instance.dimensionality || '3d',
    view_mode: context.instance.view_mode || 'semantic_space',
    translation: [0, 0, 0],
    rotation_deg: [...(context.instance.rotation_deg || [0, 0, 0])],
    primary: false,
    detached: true,
    order: Math.max(0, ...instancesForSource(context.instance.source_id).map(item => Number(item.order) || 0)) + 1,
    last_child_by_parent: {},
  };
  projectionInstances.set(instance.id, instance);
  const renderId = scopedNodeId(instance.id, sourceProjectionId);
  state.selectedProjectionIds.clear();
  state.selectedProjectionIds.add(renderId);
  state.activeProjectionId = renderId;
  state.activeProjectionInstanceId = instance.id;
  StructureRenderBatch.invalidate(`projection_detached:${instance.id}`);
  status(`Projection detached · depth 1 · ${context.node.canonical_ref || context.node.label || sourceProjectionId}`);
  return instance;
}
function setProjectionDepth(instanceId, depth) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  if (depth === null || depth === 'all' || Number(depth) === 0) instance.depth = null;
  else {
    const value = Number(depth);
    if (!Number.isInteger(value) || value < 1 || value > 32) throw new Error('Projection depth must be 1..32 or all');
    instance.depth = value;
  }
  StructureRenderBatch.invalidate(`projection_depth:${instanceId}`);
  return instance;
}
function setProjectionHierarchy(instanceId, hierarchyId) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const model = projections.get(instance.source_id);
  const available = new Set(RepositoryProjectionScene.hierarchyDefinitions(model).map(item => item.hierarchy_id));
  if (!available.has(hierarchyId)) throw new Error(`Hierarchy is not available for Projection ${instanceId}: ${hierarchyId}`);
  instance.hierarchy_id = hierarchyId;
  const viewModel = projectionViewModel(instance);
  const index = RepositoryProjectionScene.hierarchyIndex(viewModel);
  const currentRef = index?.refByProjectionId.get(instance.root_projection_id);
  if (!currentRef) instance.root_projection_id = RepositoryProjectionScene.defaultHierarchyAnchor(viewModel);
  instance.last_child_by_parent = {};
  StructureRenderBatch.invalidate(`projection_hierarchy:${instanceId}:${hierarchyId}`);
  return instance;
}
function setProjectionDimensionality(instanceId, dimensionality) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.dimensionality = ProjectionViewModes.requireDimensionality(dimensionality);
  StructureRenderBatch.invalidate(`projection_dimensionality:${instanceId}:${instance.dimensionality}`);
  return instance;
}
function setProjectionViewMode(instanceId, modeId) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  ProjectionViewModes.requireMode(modeId);
  instance.view_mode = modeId;
  StructureRenderBatch.invalidate(`projection_view_mode:${instanceId}:${modeId}`);
  return instance;
}
function setProjectionTranslation(instanceId, translation) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  instance.translation = vector3(translation, 'Projection translation');
  StructureRenderBatch.invalidate(`projection_translation:${instanceId}`);
  return instance;
}
function setProjectionRotation(instanceId, rotationDeg, snapToRightAngles = false) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) throw new Error(`Projection instance not found: ${instanceId}`);
  const rotation = vector3(rotationDeg, 'Projection rotation');
  instance.rotation_deg = snapToRightAngles ? snapProjectionRotation90(rotation) : rotation.map(normalizeDegrees);
  StructureRenderBatch.invalidate(`projection_rotation:${instanceId}`);
  return instance;
}
function navigateProjectionRoot(instanceId, direction, preview = false) {
  const instance = projectionInstances.get(instanceId);
  if (!instance) return null;
  const viewModel = projectionViewModel(instance);
  const target = RepositoryProjectionScene.hierarchyNavigationTarget(viewModel, instance.root_projection_id, direction, { preview });
  if (!preview && target) {
    instance.root_projection_id = target;
    instance.last_child_by_parent = viewModel.hierarchy_view.last_child_by_parent || {};
    state.activeProjectionInstanceId = instance.id;
    const renderId = scopedNodeId(instance.id, target);
    state.selectedProjectionIds.clear();
    state.selectedProjectionIds.add(renderId);
    state.activeProjectionId = renderId;
    StructureRenderBatch.invalidate(`projection_root:${instance.id}:${direction}`);
  }
  return target;
}

function sourceStats() {
  const sources = assertWorkspace().sources;
  let nodes = 0;
  let abstractions = 0;
  let unresolved = 0;
  for (const source of sources) {
    const model = projections.get(source.id);
    if (!model) continue;
    nodes += Number(model.summary?.semantic_nodes ?? model.summary?.projected_nodes ?? 0);
    abstractions += Number(model.summary?.directory_abstractions ?? 0) + Number(model.summary?.derived_abstractions ?? 0);
    unresolved += (model.files || []).filter(file => Number(file?.unresolved_count || 0) > 0).length;
  }
  return {
    total: sources.length,
    attached: sources.filter(source => projections.has(source.id)).length,
    visible: visibleMountedSources().length,
    projections: projectionInstances.size,
    nodes,
    abstractions,
    unresolved,
  };
}
function updateStatus(prefix = 'workspace') {
  const stats = sourceStats();
  status(`${prefix} · ${stats.total} repos · ${stats.projections} projections · ${stats.nodes} nodes · ${stats.abstractions} abstractions`);
}

async function projectFiles(sourceId, files) {
  const source = descriptor(sourceId);
  if (!source) throw new Error(`workspace Repo not found: ${sourceId}`);
  const supported = [...files].filter(file => REPO_SUFFIXES.has(suffix(relativePath(file))));
  if (!supported.length) throw new Error('selected Repo contains no supported text files');
  status(`reading Repo ${source.name || sourceId} · ${supported.length} files`);
  const payloadFiles = [];
  for (const file of supported) payloadFiles.push({ path: relativePath(file), content: await file.text() });
  const payload = await fetchJson('/api/repository/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, files: payloadFiles }),
  });
  projections.set(sourceId, payload.projection);
  attachedFiles.set(sourceId, [...files]);
  removeProjectionInstancesForSource(sourceId);
  ensurePrimaryProjection(sourceId);
  StructureRenderBatch.invalidate(`workspace_repo_loaded:${sourceId}`);
  renderSourcesPanel();
  updateStatus(`Repo ${source.name || sourceId} loaded`);
  return payload.projection;
}
function repoDescriptor(name, transport, origin = name) {
  if (!ACQUISITION_TRANSPORTS.includes(transport)) throw new Error(`unsupported Repo transport: ${transport}`);
  return { id: nextSourceId(name), name, transport, origin: String(origin || name), read_only: true, visible: true };
}
async function addRepo(files, transport = 'directory') {
  if (transport !== 'directory') throw new Error(`Repo transport not implemented in browser host yet: ${transport}`);
  const name = repoName(files);
  const source = repoDescriptor(name, transport, name);
  assertWorkspace().sources.push(source);
  try {
    await projectFiles(source.id, files);
    fitSourcesToView();
  } catch (error) {
    assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== source.id);
    projections.delete(source.id);
    attachedFiles.delete(source.id);
    removeProjectionInstancesForSource(source.id);
    throw error;
  }
  return source.id;
}
async function reloadSource(sourceId) {
  const source = descriptor(sourceId);
  if (!source) throw new Error(`workspace Repo not found: ${sourceId}`);
  if (source.transport !== 'directory') throw new Error(`Repo transport not implemented in browser host yet: ${source.transport}`);
  const files = attachedFiles.get(sourceId);
  if (!files) {
    pickerTargetSourceId = sourceId;
    $('#workspaceRepoPicker').click();
    return;
  }
  await projectFiles(sourceId, files);
}
function removeSource(sourceId) {
  assertWorkspace().sources = assertWorkspace().sources.filter(source => source.id !== sourceId);
  projections.delete(sourceId);
  attachedFiles.delete(sourceId);
  removeProjectionInstancesForSource(sourceId);
  state.selectedProjectionIds.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate(`workspace_repo_removed:${sourceId}`);
  renderSourcesPanel();
  updateStatus('Repo removed');
}
function setSourceVisible(sourceId, visible) {
  const source = descriptor(sourceId);
  if (!source) throw new Error(`workspace Repo not found: ${sourceId}`);
  source.visible = Boolean(visible);
  StructureRenderBatch.invalidate(`workspace_repo_visibility:${sourceId}`);
  renderSourcesPanel();
  updateStatus('Repo visibility changed');
}

function sourceNodeScreenBounds(node, vp = viewProjection()) {
  const points = [];
  for (const x of [-node.half_size[0], node.half_size[0]]) for (const y of [-node.half_size[1], node.half_size[1]]) for (const z of [-node.half_size[2], node.half_size[2]]) {
    const screen = project([node.position[0] + x, node.position[1] + y, node.position[2] + z], vp);
    if (screen) points.push(screen);
  }
  if (!points.length) return null;
  return {
    minX: Math.min(...points.map(point => point[0])),
    maxX: Math.max(...points.map(point => point[0])),
    minY: Math.min(...points.map(point => point[1])),
    maxY: Math.min(...points.map(point => point[1])) + Math.max(...points.map(point => point[1])) - Math.min(...points.map(point => point[1])),
    depth: Math.min(...points.map(point => point[2])),
  };
}
function pickNodeAt(clientX, clientY) {
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const vp = viewProjection();
  let winner = null;
  let bestDepth = Infinity;
  for (const scene of sourceScenes()) for (const node of scene.nodes) {
    const bounds = sourceNodeScreenBounds(node, vp);
    if (!bounds) continue;
    if (x >= bounds.minX - 4 * density && x <= bounds.maxX + 4 * density && y >= bounds.minY - 4 * density && y <= bounds.maxY + 4 * density && bounds.depth < bestDepth) {
      winner = node;
      bestDepth = bounds.depth;
    }
  }
  return winner;
}
function nodesInScreenBox(box) {
  const density = devicePixelRatio || 1;
  const left = Math.min(box.startX, box.currentX) * density;
  const right = Math.max(box.startX, box.currentX) * density;
  const top = Math.min(box.startY, box.currentY) * density;
  const bottom = Math.max(box.startY, box.currentY) * density;
  const vp = viewProjection();
  const result = [];
  for (const scene of sourceScenes()) for (const node of scene.nodes) {
    const center = project(node.position, vp);
    if (center && center[0] >= left && center[0] <= right && center[1] >= top && center[1] <= bottom) result.push(node);
  }
  return result;
}
function fitSourcesToView() {
  const nodes = sourceScenes().flatMap(scene => scene.nodes);
  if (!nodes.length) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const node of nodes) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], node.position[axis] - node.half_size[axis]);
    max[axis] = Math.max(max[axis], node.position[axis] + node.half_size[axis]);
  }
  const center = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2);
  const camera = assertWorkspace().camera;
  const span = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 4);
  state.lookAtEntityId = null;
  camera.reference = center;
  camera.position = [center[0], center[1] + span * .3, center[2] + span * 1.7];
  camera.yaw = 0;
  camera.pitch = Math.atan2(center[1] - camera.position[1], Math.max(.001, camera.position[2] - center[2]));
  StructureRenderBatch.invalidate('workspace_repos_fit');
  return { center, node_count: nodes.length };
}

function sourceRow(source) {
  const mounted = projections.has(source.id);
  const model = projections.get(source.id);
  const checkbox = SDOM.input({ type: 'checkbox', checked: source.visible });
  checkbox.onchange = () => setSourceVisible(source.id, checkbox.checked);
  const reload = SDOM.button(mounted ? 'Reload' : 'Attach', { dataset: { sourceAction: 'reload', sourceId: source.id } });
  const remove = SDOM.button('Remove', { dataset: { sourceAction: 'remove', sourceId: source.id } });
  let detail = `detached Repo · ${source.transport}`;
  if (mounted) {
    const classes = Object.entries(model.summary?.content_classification || {}).map(([kind, count]) => `${kind}:${count}`).join(' ');
    detail = `${source.transport} · ${model.summary?.loaded_files || 0} files · ${instancesForSource(source.id).length} projections`;
    if (classes) detail += ` · ${classes}`;
  }
  return SDOM.h('div', { className: 'workspace-source-row' }, [checkbox, SDOM.h('strong', { text: source.name }), SDOM.h('code', { text: source.id }), SDOM.h('small', { text: detail }), reload, remove]);
}
function renderSourcesPanel() {
  const list = $('#workspaceSourcesList');
  if (!list || !state.workspace) return;
  const sources = assertWorkspace().sources;
  SDOM.replace(list, sources.length ? sources.map(sourceRow) : SDOM.h('div', { text: 'No Repos' }));
  const stats = sourceStats();
  $('#workspaceSourcesSummary').textContent = `${stats.total} repos · ${stats.attached} attached · ${stats.projections} projections · ${stats.nodes} nodes`;
}
function resetTransientSourcesForWorkspace(workspace) {
  observedWorkspace = workspace;
  projections.clear();
  projectionInstances.clear();
  attachedFiles.clear();
  state.selectedProjectionIds.clear();
  state.selectedProjectionPositions.clear();
  state.projectionPositionOffsets.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate('workspace_repos_workspace_replaced');
  renderSourcesPanel();
}
function observeWorkspace() {
  if (!state.workspace || state.workspace === observedWorkspace) return;
  resetTransientSourcesForWorkspace(state.workspace);
}

function installUi() {
  observedWorkspace = state.workspace;
  const toolbar = $('#toolbar');
  const exportButton = $('#exportCw');
  const loadWorkspace = $('#load');
  loadWorkspace.textContent = 'Load Workspace';
  loadWorkspace.title = 'Load a saved Structure Workspace';

  const addRepoButton = SDOM.button('Add Repo', { id: 'addRepositorySource', title: 'Acquire a Repo StructureTree' });
  const sourcesButton = SDOM.button('Repos', { id: 'workspaceSourcesButton', title: 'Manage Repo StructureTrees' });
  const sameEntityButton = SDOM.button('==', { id: 'sameEntityOverlay', title: 'Show identical Entity identities across different Projection Abstractions' });
  sameEntityButton.setAttribute('aria-pressed', 'true');
  const repoPicker = SDOM.input({ id: 'workspaceRepoPicker', type: 'file', multiple: true, hidden: true, attrs: { webkitdirectory: '', directory: '', accept: [...REPO_SUFFIXES].join(',') } });
  const panel = SDOM.h('aside', { id: 'workspaceSourcesPanel', hidden: true, className: 'workspace-sources-panel' }, [
    SDOM.h('h3', { text: 'Repo StructureTrees' }),
    SDOM.h('div', { id: 'workspaceSourcesSummary', className: 'muted' }),
    SDOM.h('div', { id: 'workspaceSourcesList', className: 'workspace-sources-list' }),
    SDOM.button('Fit Repos', { id: 'fitWorkspaceSources' }),
    SDOM.button('Close', { id: 'closeWorkspaceSources' }),
  ]);
  toolbar.insertBefore(addRepoButton, exportButton);
  toolbar.insertBefore(sourcesButton, exportButton);
  toolbar.insertBefore(sameEntityButton, exportButton);
  toolbar.appendChild(repoPicker);
  document.body.appendChild(panel);

  addRepoButton.onclick = () => { pickerTargetSourceId = null; repoPicker.click(); };
  sourcesButton.onclick = () => { panel.hidden = false; renderSourcesPanel(); };
  sameEntityButton.onclick = () => {
    sameEntityOverlayVisible = !sameEntityOverlayVisible;
    sameEntityButton.setAttribute('aria-pressed', String(sameEntityOverlayVisible));
    StructureRenderBatch.invalidate('same_entity_overlay');
    status(`Same Entity overlay · ${sameEntityOverlayVisible ? 'on' : 'off'}`);
  };
  $('#closeWorkspaceSources').onclick = () => { panel.hidden = true; };
  $('#fitWorkspaceSources').onclick = () => fitSourcesToView();
  $('#workspaceSourcesList').addEventListener('click', event => {
    const button = event.target.closest('button[data-source-action]');
    if (!button) return;
    const sourceId = button.dataset.sourceId;
    if (button.dataset.sourceAction === 'remove') removeSource(sourceId);
    else reloadSource(sourceId).catch(error => reportStructureError(error, { type: 'workspace_repo_reload', source_id: sourceId }));
  });
  repoPicker.onchange = async () => {
    try {
      if (!repoPicker.files?.length) return;
      if (pickerTargetSourceId) await projectFiles(pickerTargetSourceId, repoPicker.files);
      else await addRepo(repoPicker.files, 'directory');
    } catch (error) {
      reportStructureError(error, { type: 'workspace_repo_load' });
      status(`Repo error: ${error.message}`);
    } finally {
      pickerTargetSourceId = null;
      repoPicker.value = '';
    }
  };
  renderSourcesPanel();
}

StructureRenderPipeline.addBeforeFrame('workspace-source-lifecycle', observeWorkspace, -100);
StructureRenderPipeline.addPass('workspace-sources', drawSources, 100);
window.addEventListener('load', installUi, { once: true });

const WorkspaceSources = Object.freeze({
  addRepo,
  repoDescriptor,
  acquisitionTransports: ACQUISITION_TRANSPORTS,
  projectFiles,
  reloadSource,
  removeSource,
  setSourceVisible,
  applySharedProjectionVisibility,
  fitSourcesToView,
  renderSourcesPanel,
  resetTransientSourcesForWorkspace,
  pickNodeAt,
  nodesInScreenBox,
  sourceNodeScreenBounds,
  stats: sourceStats,
  projections,
  projectionInstances,
  sourceScenes,
  viewModes: ProjectionViewModes.modes,
  dimensionalities: ProjectionViewModes.dimensionalities,
  exactEntityIdentity,
  validateProjectionIdentityUniqueness,
  activeProjectionContext,
  projectionContextForRenderId,
  detachProjectionFromNode,
  setProjectionDepth,
  setProjectionHierarchy,
  setProjectionDimensionality,
  setProjectionViewMode,
  setProjectionTranslation,
  setProjectionRotation,
  snapProjectionRotation90,
  navigateProjectionRoot,
});

registerService('workspaceSources', WorkspaceSources);
export { WorkspaceSources };
