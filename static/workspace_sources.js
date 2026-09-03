// Workspace Repo registry. Acquisition transport is separate from Repo content semantics.
import {
  SDOM, $, status, fetchJson, assertWorkspace, state, registerService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { RepositoryProjectionRenderer } from './repository_projection_renderer.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { project, viewProjection } from './scene_view.js';
import { reportStructureError } from './ui_shell.js';

const REPO_SUFFIXES = new Set([
  '.json', '.md',
  '.py', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.html', '.htm', '.css',
  '.c', '.h', '.cc', '.cpp', '.cxx', '.hpp', '.hh', '.cs', '.java', '.kt', '.kts',
  '.go', '.rs', '.php', '.hgi',
]);
const ACQUISITION_TRANSPORTS = Object.freeze(['directory', 'github', 'url']);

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

function repoName(files, fallback = 'Repo') {
  const relative = relativePath(files[0]);
  return relative.split('/')[0] || fallback;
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
    nodes += Number(model.summary?.semantic_nodes ?? model.summary?.projected_nodes ?? 0);
    abstractions += Number(model.summary?.directory_abstractions ?? 0) + Number(model.summary?.derived_abstractions ?? 0);
    unresolved += (model.files || []).filter(file => Number(file?.unresolved_count || 0) > 0).length;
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
  status(`${prefix} · ${stats.total} repos · ${stats.attached} attached · ${stats.nodes} nodes · ${stats.abstractions} abstractions`);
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
  StructureRenderBatch.invalidate(`workspace_repo_loaded:${sourceId}`);
  renderSourcesPanel();
  updateStatus(`Repo ${source.name || sourceId} loaded`);
  return payload.projection;
}

function repoDescriptor(name, transport, origin = name) {
  if (!ACQUISITION_TRANSPORTS.includes(transport)) throw new Error(`unsupported Repo transport: ${transport}`);
  return {
    id: nextSourceId(name),
    name,
    transport,
    origin: String(origin || name),
    read_only: true,
    visible: true,
  };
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
  if (state.activeProjectionId && state.selectedProjectionIds?.has(state.activeProjectionId)) {
    state.selectedProjectionIds.clear();
    state.activeProjectionId = null;
  }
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

function applySharedProjectionVisibility(scene) {
  return {
    ...scene,
    links: scene.links.filter(link => ProjectionVisibility.isProjectedLinkVisible(link.link_kind, link.ruleset_ref || null)),
  };
}

function drawSources() {
  let groupOffset = 0;
  for (const source of assertWorkspace().sources) {
    const model = projections.get(source.id);
    if (!source.visible || !model) continue;
    const scene = RepositoryProjectionScene.buildScene(model, groupOffset);
    RepositoryProjectionRenderer.drawScene(applySharedProjectionVisibility(scene));
    groupOffset += Math.max(1, model.files?.length || 1) + 2;
  }
}

function sourceScenes() {
  const scenes = [];
  let groupOffset = 0;
  for (const source of assertWorkspace().sources) {
    const model = projections.get(source.id);
    if (!source.visible || !model) continue;
    scenes.push(RepositoryProjectionScene.buildScene(model, groupOffset));
    groupOffset += Math.max(1, model.files?.length || 1) + 2;
  }
  return scenes;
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
    detail = `${source.transport} · ${model.summary?.loaded_files || 0} files · ${model.summary?.semantic_nodes || 0} nodes · ${model.summary?.directory_abstractions || 0} directories`;
    if (classes) detail += ` · ${classes}`;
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
  SDOM.replace(list, sources.length ? sources.map(sourceRow) : SDOM.h('div', { text: 'No Repos' }));
  const stats = sourceStats();
  $('#workspaceSourcesSummary').textContent = `${stats.total} repos · ${stats.attached} attached · ${stats.visible} visible · ${stats.nodes} nodes · ${stats.abstractions} abstractions`;
}

function resetTransientSourcesForWorkspace(workspace) {
  observedWorkspace = workspace;
  projections.clear();
  attachedFiles.clear();
  state.selectedProjectionIds?.clear();
  state.activeProjectionId = null;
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
  const repoPicker = SDOM.input({
    id: 'workspaceRepoPicker', type: 'file', multiple: true, hidden: true,
    attrs: { webkitdirectory: '', directory: '', accept: [...REPO_SUFFIXES].join(',') },
  });
  const panel = SDOM.h('aside', { id: 'workspaceSourcesPanel', hidden: true, className: 'workspace-sources-panel' }, [
    SDOM.h('h3', { text: 'Repo StructureTrees' }),
    SDOM.h('div', { id: 'workspaceSourcesSummary', className: 'muted' }),
    SDOM.h('div', { id: 'workspaceSourcesList', className: 'workspace-sources-list' }),
    SDOM.button('Fit Repos', { id: 'fitWorkspaceSources' }),
    SDOM.button('Close', { id: 'closeWorkspaceSources' }),
  ]);
  toolbar.insertBefore(addRepoButton, exportButton);
  toolbar.insertBefore(sourcesButton, exportButton);
  toolbar.appendChild(repoPicker);
  document.body.appendChild(panel);

  addRepoButton.onclick = () => { pickerTargetSourceId = null; repoPicker.click(); };
  sourcesButton.onclick = () => { panel.hidden = false; renderSourcesPanel(); };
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
  sourceNodeScreenBounds,
  stats: sourceStats,
  projections,
});

registerService('workspaceSources', WorkspaceSources);
export { WorkspaceSources };
