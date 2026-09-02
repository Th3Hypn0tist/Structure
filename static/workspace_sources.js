// Workspace source registry: 0..N read-only sources mounted beside the editable local model.
import {
  SDOM, $, status, fetchJson, assertWorkspace, state, WorkspaceRead, cameraSettings, registerService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { project, viewProjection } from './scene_view.js';
import { reportStructureError } from './ui_shell.js';

const REPOSITORY_SUFFIXES = new Set(['.json', '.md']);
const CODEBASE_SUFFIXES = new Set([
  '.py', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.html', '.htm', '.css',
  '.c', '.h', '.cc', '.cpp', '.cxx', '.hpp', '.hh', '.cs', '.java', '.kt', '.kts',
  '.go', '.rs', '.php', '.hgi',
]);
const projections = new Map();
const attachedFiles = new Map();
let pickerTargetSourceId = null;
let pickerMode = 'repository';
let observedWorkspace = null;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}

function relativePath(file) {
  return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
}

function sourceName(files, fallback = 'Source') {
  const relative = relativePath(files[0]);
  const first = relative.split('/')[0];
  return first || fallback;
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'source';
}

function nextSourceId(name, sourceType) {
  const used = new Set(assertWorkspace().sources.map(source => source.id));
  const prefix = sourceType === 'codebase' ? 'code' : 'repo';
  const base = `${prefix}:${slug(name)}`;
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}:${index}`)) index += 1;
  return `${base}:${index}`;
}

function descriptor(sourceId) {
  return assertWorkspace().sources.find(source => source.id === sourceId) || null;
}

function profileForSource(source) {
  if (!source) throw new Error('workspace source descriptor is required');
  if (source.source_type === 'codebase' || source.adapter === 'pure-codebase') {
    return {
      mode: 'codebase',
      suffixes: CODEBASE_SUFFIXES,
      emptyError: 'selected codebase contains no supported source files',
      noun: 'codebase',
    };
  }
  return {
    mode: 'repository',
    suffixes: REPOSITORY_SUFFIXES,
    emptyError: 'selected repository contains no .json or .md files',
    noun: 'repository',
  };
}

function visibleMountedSources() {
  return assertWorkspace().sources.filter(source => source.visible && projections.has(source.id));
}

function sourceStats() {
  const sources = assertWorkspace().sources;
  let nodes = 0;
  let abstractions = 0;
  let unresolved = 0;
  for (const source of sources) {
    const model = projections.get(source.id);
    if (!model) continue;
    nodes += model.summary.projected_nodes;
    abstractions += model.summary.declared_abstractions || 0;
    unresolved += model.files.filter(file => file.unresolved_count > 0).length;
  }
  return {
    total: sources.length,
    attached: sources.filter(source => projections.has(source.id)).length,
    visible: visibleMountedSources().length,
    nodes,
    abstractions,
    unresolved,
  };
}

function updateStatus(prefix = 'workspace') {
  const stats = sourceStats();
  status(`${prefix} · ${stats.total} sources · ${stats.attached} attached · ${stats.nodes} nodes · ${stats.abstractions} abstractions`);
}

async function projectFiles(sourceId, files) {
  const source = descriptor(sourceId);
  if (!source) throw new Error(`workspace source not found: ${sourceId}`);
  const profile = profileForSource(source);
  const supported = [...files].filter(file => profile.suffixes.has(suffix(relativePath(file))));
  if (!supported.length) throw new Error(profile.emptyError);
  status(`reading ${source.name || profile.noun} · ${supported.length} files`);
  const payloadFiles = [];
  for (const file of supported) payloadFiles.push({ path: relativePath(file), content: await file.text() });
  const payload = await fetchJson('/api/repository/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, files: payloadFiles }),
  });
  projections.set(sourceId, payload.projection);
  attachedFiles.set(sourceId, [...files]);
  StructureRenderBatch.invalidate(`workspace_source_loaded:${sourceId}`);
  renderSourcesPanel();
  updateStatus(`source ${source.name || sourceId} loaded`);
  return payload.projection;
}

async function addSource(files, sourceType) {
  const name = sourceName(files, sourceType === 'codebase' ? 'Codebase' : 'Repository');
  const sourceId = nextSourceId(name, sourceType);
  const source = {
    id: sourceId,
    name,
    source_type: sourceType,
    adapter: sourceType === 'codebase' ? 'pure-codebase' : 'repository-auto',
    read_only: true,
    visible: true,
  };
  assertWorkspace().sources.push(source);
  try {
    await projectFiles(sourceId, files);
    fitSourcesToView();
  } catch (error) {
    assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== sourceId);
    projections.delete(sourceId);
    attachedFiles.delete(sourceId);
    throw error;
  }
  return sourceId;
}

async function addRepository(files) {
  return addSource(files, 'repository');
}

async function addCodebase(files) {
  return addSource(files, 'codebase');
}

function pickerForSource(source) {
  return source.source_type === 'codebase' ? $('#workspaceCodebasePicker') : $('#workspaceSourcePicker');
}

async function reloadSource(sourceId) {
  const source = descriptor(sourceId);
  if (!source) throw new Error(`workspace source not found: ${sourceId}`);
  const files = attachedFiles.get(sourceId);
  if (!files) {
    pickerTargetSourceId = sourceId;
    pickerMode = profileForSource(source).mode;
    pickerForSource(source).click();
    return;
  }
  await projectFiles(sourceId, files);
}

function removeSource(sourceId) {
  assertWorkspace().sources = assertWorkspace().sources.filter(source => source.id !== sourceId);
  projections.delete(sourceId);
  attachedFiles.delete(sourceId);
  if (state.activeProjectionId && state.selectedProjectionIds?.has(state.activeProjectionId)) {
    state.selectedProjectionIds.clear();
    state.activeProjectionId = null;
  }
  StructureRenderBatch.invalidate(`workspace_source_removed:${sourceId}`);
  renderSourcesPanel();
  updateStatus('source removed');
}

function setSourceVisible(sourceId, visible) {
  const source = descriptor(sourceId);
  if (!source) throw new Error(`workspace source not found: ${sourceId}`);
  source.visible = Boolean(visible);
  StructureRenderBatch.invalidate(`workspace_source_visibility:${sourceId}`);
  renderSourcesPanel();
  updateStatus('source visibility changed');
}

function drawSources() {
  let groupOffset = 0;
  for (const source of assertWorkspace().sources) {
    const model = projections.get(source.id);
    if (!source.visible || !model) continue;
    RepositoryProjectionScene.drawProjectionModel(model, groupOffset);
    groupOffset += Math.max(1, model.files.length) + 2;
  }
}

function sourceScenes() {
  const scenes = [];
  let groupOffset = 0;
  for (const source of assertWorkspace().sources) {
    const model = projections.get(source.id);
    if (!source.visible || !model) continue;
    scenes.push(RepositoryProjectionScene.buildScene(model, groupOffset));
    groupOffset += Math.max(1, model.files.length) + 2;
  }
  return scenes;
}

function sourceNodeScreenBounds(node, vp = viewProjection()) {
  const points = [];
  for (const x of [-node.half_size[0], node.half_size[0]]) {
    for (const y of [-node.half_size[1], node.half_size[1]]) {
      for (const z of [-node.half_size[2], node.half_size[2]]) {
        const screen = project([node.position[0] + x, node.position[1] + y, node.position[2] + z], vp);
        if (screen) points.push(screen);
      }
    }
  }
  if (!points.length) return null;
  return {
    minX: Math.min(...points.map(point => point[0])),
    maxX: Math.max(...points.map(point => point[0])),
    minY: Math.min(...points.map(point => point[1])),
    maxY: Math.max(...points.map(point => point[1])),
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
  for (const scene of sourceScenes()) {
    for (const node of scene.nodes) {
      const bounds = sourceNodeScreenBounds(node, vp);
      if (!bounds) continue;
      if (
        x >= bounds.minX - 4 * density && x <= bounds.maxX + 4 * density
        && y >= bounds.minY - 4 * density && y <= bounds.maxY + 4 * density
        && bounds.depth < bestDepth
      ) {
        winner = node;
        bestDepth = bounds.depth;
      }
    }
  }
  return winner;
}

function length3(vector) {
  return Math.hypot(vector[0], vector[1], vector[2]);
}

function normalize3(vector) {
  const length = length3(vector);
  if (length <= 1e-9) return [0, 0, 1];
  return vector.map(value => value / length);
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function fitSourcesToView() {
  const nodes = sourceScenes().flatMap(scene => scene.nodes);
  if (!nodes.length) return;
  const canvas = $('#scene');
  const width = Math.max(1, canvas.width || canvas.clientWidth || 1);
  const height = Math.max(1, canvas.height || canvas.clientHeight || 1);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const node of nodes) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], node.position[axis] - node.half_size[axis]);
    max[axis] = Math.max(max[axis], node.position[axis] + node.half_size[axis]);
  }

  const center = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2);
  const camera = assertWorkspace().camera;
  const backward = normalize3([
    camera.position[0] - camera.reference[0],
    camera.position[1] - camera.reference[1],
    camera.position[2] - camera.reference[2],
  ]);
  const forward = backward.map(value => -value);
  let right = cross3(forward, [0, 1, 0]);
  right = length3(right) <= 1e-9 ? [1, 0, 0] : normalize3(right);
  const up = normalize3(cross3(right, forward));
  const verticalHalfFov = camera.fov * Math.PI / 360;
  const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * (width / height));
  const tanVertical = Math.tan(verticalHalfFov);
  const tanHorizontal = Math.tan(horizontalHalfFov);
  if (tanVertical <= 0 || tanHorizontal <= 0) throw new Error('source fit requires a valid camera FOV');

  let distance = 0;
  let nearestOffset = -Infinity;
  let farthestOffset = Infinity;
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
    const offset = [x - center[0], y - center[1], z - center[2]];
    const lateral = Math.abs(dot3(offset, right));
    const vertical = Math.abs(dot3(offset, up));
    const towardCamera = dot3(offset, backward);
    distance = Math.max(distance, towardCamera + lateral / tanHorizontal, towardCamera + vertical / tanVertical);
    nearestOffset = Math.max(nearestOffset, towardCamera);
    farthestOffset = Math.min(farthestOffset, towardCamera);
  }

  const settings = cameraSettings();
  const nearClip = WorkspaceRead.requiredNumber(settings, 'near_clip', 'settings.camera_defaults');
  const currentFarClip = WorkspaceRead.requiredNumber(settings, 'far_clip', 'settings.camera_defaults');
  distance = Math.max(distance * 1.18, nearestOffset + nearClip * 2);
  const requiredFarClip = Math.max(100, (distance - farthestOffset) * 1.15);
  if (currentFarClip < requiredFarClip) settings.far_clip = Math.ceil(requiredFarClip);

  state.lookAtEntityId = null;
  camera.reference = center;
  camera.position = [
    center[0] + backward[0] * distance,
    center[1] + backward[1] * distance,
    center[2] + backward[2] * distance,
  ];
  camera.yaw = Math.atan2(forward[0], -forward[2]);
  camera.pitch = Math.asin(Math.max(-1, Math.min(1, forward[1])));
  StructureRenderBatch.invalidate('workspace_sources_fit');
  return { center, distance, far_clip: settings.far_clip, node_count: nodes.length };
}

function sourceRow(source) {
  const mounted = projections.has(source.id);
  const model = projections.get(source.id);
  const checkbox = SDOM.input({ type: 'checkbox', checked: source.visible });
  checkbox.onchange = () => setSourceVisible(source.id, checkbox.checked);
  const reload = SDOM.button(mounted ? 'Reload' : 'Attach', { dataset: { sourceAction: 'reload', sourceId: source.id } });
  const remove = SDOM.button('Remove', { dataset: { sourceAction: 'remove', sourceId: source.id } });
  let detail = source.source_type === 'codebase' ? 'detached codebase' : 'detached repository';
  if (mounted) {
    detail = `${model.summary.loaded_files} files · ${model.summary.projected_nodes} nodes`;
    if (source.source_type === 'codebase') {
      const langs = Object.entries(model.summary.target_languages || {}).map(([lang, count]) => `${lang}:${count}`).join(' ');
      detail += ` · ${model.summary.event_surfaces || 0} events · ${model.summary.projected_dependencies || 0} deps`;
      if (langs) detail += ` · ${langs}`;
    } else {
      detail += ` · ${model.summary.declared_abstractions || 0} abstractions`;
    }
  }
  return SDOM.h('div', { className: 'workspace-source-row' }, [
    checkbox,
    SDOM.h('strong', { text: source.name }),
    SDOM.h('code', { text: source.id }),
    SDOM.h('small', { text: detail }),
    reload,
    remove,
  ]);
}

function renderSourcesPanel() {
  const list = $('#workspaceSourcesList');
  if (!list || !state.workspace) return;
  const sources = assertWorkspace().sources;
  SDOM.replace(list, sources.length ? sources.map(sourceRow) : SDOM.h('div', { text: 'No workspace sources' }));
  const stats = sourceStats();
  $('#workspaceSourcesSummary').textContent = `${stats.total} sources · ${stats.attached} attached · ${stats.visible} visible · ${stats.nodes} nodes · ${stats.abstractions} abstractions`;
}

function resetTransientSourcesForWorkspace(workspace) {
  observedWorkspace = workspace;
  projections.clear();
  attachedFiles.clear();
  state.selectedProjectionIds?.clear();
  state.activeProjectionId = null;
  StructureRenderBatch.invalidate('workspace_sources_workspace_replaced');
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

  const addRepoButton = SDOM.button('Add Repo', { id: 'addRepositorySource', title: 'Add canonical/JSON/Markdown repository source' });
  const addCodebaseButton = SDOM.button('Add Codebase', { id: 'addCodebaseSource', title: 'Add source code as a pure codebase projection' });
  const sourcesButton = SDOM.button('Sources', { id: 'workspaceSourcesButton', title: 'Manage Workspace sources' });
  const repoPicker = SDOM.input({ id: 'workspaceSourcePicker', type: 'file', multiple: true, hidden: true, attrs: { webkitdirectory: '', directory: '', accept: '.json,.md,application/json,text/markdown' } });
  const codePicker = SDOM.input({ id: 'workspaceCodebasePicker', type: 'file', multiple: true, hidden: true, attrs: { webkitdirectory: '', directory: '', accept: [...CODEBASE_SUFFIXES].join(',') } });
  const panel = SDOM.h('aside', { id: 'workspaceSourcesPanel', hidden: true, className: 'workspace-sources-panel' }, [
    SDOM.h('h3', { text: 'Workspace Sources' }),
    SDOM.h('div', { id: 'workspaceSourcesSummary', className: 'muted' }),
    SDOM.h('div', { id: 'workspaceSourcesList', className: 'workspace-sources-list' }),
    SDOM.button('Fit Sources', { id: 'fitWorkspaceSources' }),
    SDOM.button('Close', { id: 'closeWorkspaceSources' }),
  ]);
  toolbar.insertBefore(addRepoButton, exportButton);
  toolbar.insertBefore(addCodebaseButton, exportButton);
  toolbar.insertBefore(sourcesButton, exportButton);
  toolbar.appendChild(repoPicker);
  toolbar.appendChild(codePicker);
  document.body.appendChild(panel);

  addRepoButton.onclick = () => {
    pickerTargetSourceId = null;
    pickerMode = 'repository';
    repoPicker.click();
  };
  addCodebaseButton.onclick = () => {
    pickerTargetSourceId = null;
    pickerMode = 'codebase';
    codePicker.click();
  };
  sourcesButton.onclick = () => { panel.hidden = false; renderSourcesPanel(); };
  $('#closeWorkspaceSources').onclick = () => { panel.hidden = true; };
  $('#fitWorkspaceSources').onclick = () => fitSourcesToView();
  $('#workspaceSourcesList').addEventListener('click', event => {
    const button = event.target.closest('button[data-source-action]');
    if (!button) return;
    const sourceId = button.dataset.sourceId;
    if (button.dataset.sourceAction === 'remove') removeSource(sourceId);
    else reloadSource(sourceId).catch(error => reportStructureError(error, { type: 'workspace_source_reload', source_id: sourceId }));
  });

  const handlePicker = async (picker, mode) => {
    try {
      if (!picker.files?.length) return;
      if (pickerTargetSourceId) await projectFiles(pickerTargetSourceId, picker.files);
      else if (mode === 'codebase') await addCodebase(picker.files);
      else await addRepository(picker.files);
    } catch (error) {
      reportStructureError(error, { type: mode === 'codebase' ? 'workspace_codebase_load' : 'workspace_source_load' });
      status(`source error: ${error.message}`);
    } finally {
      pickerTargetSourceId = null;
      pickerMode = 'repository';
      picker.value = '';
    }
  };
  repoPicker.onchange = () => handlePicker(repoPicker, 'repository');
  codePicker.onchange = () => handlePicker(codePicker, 'codebase');
  renderSourcesPanel();
}

StructureRenderPipeline.addBeforeFrame('workspace-source-lifecycle', observeWorkspace, -100);
StructureRenderPipeline.addPass('workspace-sources', drawSources, 100);
window.addEventListener('load', installUi, { once: true });

const WorkspaceSources = Object.freeze({
  addRepository,
  addCodebase,
  reloadSource,
  removeSource,
  setSourceVisible,
  fitSourcesToView,
  renderSourcesPanel,
  resetTransientSourcesForWorkspace,
  pickNodeAt,
  sourceNodeScreenBounds,
  stats: sourceStats,
  projections,
});

registerService('workspaceSources', WorkspaceSources);
export { WorkspaceSources };
