// Workspace source registry: 0..N read-only repository sources mounted beside the editable local model.
import { SDOM, $, status, fetchJson, assertWorkspace, state } from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { reportStructureError } from './ui_shell.js';

const SUPPORTED = new Set(['.json', '.md']);
const projections = new Map();
const attachedFiles = new Map();
let pickerTargetSourceId = null;
let observedWorkspace = null;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}

function relativePath(file) {
  return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
}

function repositoryName(files) {
  const relative = relativePath(files[0]);
  const first = relative.split('/')[0];
  return first || 'Repository';
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'repo';
}

function nextSourceId(name) {
  const used = new Set(assertWorkspace().sources.map(source => source.id));
  const base = `repo:${slug(name)}`;
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}:${index}`)) index += 1;
  return `${base}:${index}`;
}

function descriptor(sourceId) {
  return assertWorkspace().sources.find(source => source.id === sourceId) || null;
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
  const supported = [...files].filter(file => SUPPORTED.has(suffix(relativePath(file))));
  if (!supported.length) throw new Error('selected repository contains no .json or .md files');
  status(`reading ${descriptor(sourceId)?.name || 'repository'} · ${supported.length} files`);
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
  updateStatus(`source ${descriptor(sourceId)?.name || sourceId} loaded`);
  return payload.projection;
}

async function addRepository(files) {
  const name = repositoryName(files);
  const sourceId = nextSourceId(name);
  assertWorkspace().sources.push({
    id: sourceId,
    name,
    source_type: 'repository',
    adapter: 'repository-auto',
    read_only: true,
    visible: true,
  });
  try {
    await projectFiles(sourceId, files);
    fitSourcesToView();
  } catch (error) {
    assertWorkspace().sources = assertWorkspace().sources.filter(source => source.id !== sourceId);
    projections.delete(sourceId);
    attachedFiles.delete(sourceId);
    throw error;
  }
  return sourceId;
}

async function reloadSource(sourceId) {
  const files = attachedFiles.get(sourceId);
  if (!files) {
    pickerTargetSourceId = sourceId;
    $('#workspaceSourcePicker').click();
    return;
  }
  await projectFiles(sourceId, files);
}

function removeSource(sourceId) {
  assertWorkspace().sources = assertWorkspace().sources.filter(source => source.id !== sourceId);
  projections.delete(sourceId);
  attachedFiles.delete(sourceId);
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

function fitSourcesToView() {
  const nodes = sourceScenes().flatMap(scene => scene.nodes);
  if (!nodes.length) return;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const node of nodes) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], node.position[axis] - node.half_size[axis]);
    max[axis] = Math.max(max[axis], node.position[axis] + node.half_size[axis]);
  }
  const center = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2);
  const span = Math.max(8, max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const camera = assertWorkspace().camera;
  camera.reference = center;
  camera.position = [center[0] + span * .55, center[1] + span * .42, center[2] + span * 1.25];
}

function sourceRow(source) {
  const mounted = projections.has(source.id);
  const model = projections.get(source.id);
  const checkbox = SDOM.input({ type: 'checkbox', checked: source.visible });
  checkbox.onchange = () => setSourceVisible(source.id, checkbox.checked);
  const reload = SDOM.button(mounted ? 'Reload' : 'Attach', { dataset: { sourceAction: 'reload', sourceId: source.id } });
  const remove = SDOM.button('Remove', { dataset: { sourceAction: 'remove', sourceId: source.id } });
  const detail = mounted
    ? `${model.summary.loaded_files} files · ${model.summary.projected_nodes} nodes · ${model.summary.declared_abstractions || 0} abstractions`
    : 'detached · attach repository directory';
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
  const addButton = SDOM.button('Add Repo', { id: 'addRepositorySource', title: 'Add a repository as a read-only Workspace source' });
  const sourcesButton = SDOM.button('Sources', { id: 'workspaceSourcesButton', title: 'Manage Workspace sources' });
  const picker = SDOM.input({ id: 'workspaceSourcePicker', type: 'file', multiple: true, hidden: true, attrs: { webkitdirectory: '', directory: '', accept: '.json,.md,application/json,text/markdown' } });
  const panel = SDOM.h('aside', { id: 'workspaceSourcesPanel', hidden: true, className: 'workspace-sources-panel' }, [
    SDOM.h('h3', { text: 'Workspace Sources' }),
    SDOM.h('div', { id: 'workspaceSourcesSummary', className: 'muted' }),
    SDOM.h('div', { id: 'workspaceSourcesList', className: 'workspace-sources-list' }),
    SDOM.button('Fit Sources', { id: 'fitWorkspaceSources' }),
    SDOM.button('Close', { id: 'closeWorkspaceSources' }),
  ]);
  toolbar.insertBefore(addButton, exportButton);
  toolbar.insertBefore(sourcesButton, exportButton);
  toolbar.appendChild(picker);
  document.body.appendChild(panel);

  addButton.onclick = () => { pickerTargetSourceId = null; picker.click(); };
  sourcesButton.onclick = () => { panel.hidden = false; renderSourcesPanel(); };
  $('#closeWorkspaceSources').onclick = () => { panel.hidden = true; };
  $('#fitWorkspaceSources').onclick = () => { fitSourcesToView(); StructureRenderBatch.invalidate('workspace_sources_fit'); };
  $('#workspaceSourcesList').addEventListener('click', event => {
    const button = event.target.closest('button[data-source-action]');
    if (!button) return;
    const sourceId = button.dataset.sourceId;
    if (button.dataset.sourceAction === 'remove') removeSource(sourceId);
    else reloadSource(sourceId).catch(error => reportStructureError(error, { type: 'workspace_source_reload', source_id: sourceId }));
  });
  picker.onchange = async () => {
    try {
      if (!picker.files?.length) return;
      if (pickerTargetSourceId) await projectFiles(pickerTargetSourceId, picker.files);
      else await addRepository(picker.files);
    } catch (error) {
      reportStructureError(error, { type: 'workspace_source_load' });
      status(`source error: ${error.message}`);
    } finally {
      pickerTargetSourceId = null;
      picker.value = '';
    }
  };
  renderSourcesPanel();
}

StructureRenderPipeline.addBeforeFrame('workspace-source-lifecycle', observeWorkspace, -100);
StructureRenderPipeline.addPass('workspace-sources', drawSources, 100);
window.addEventListener('load', installUi, { once: true });

export const WorkspaceSources = Object.freeze({
  addRepository,
  reloadSource,
  removeSource,
  setSourceVisible,
  fitSourcesToView,
  renderSourcesPanel,
  resetTransientSourcesForWorkspace,
  stats: sourceStats,
  projections,
});
