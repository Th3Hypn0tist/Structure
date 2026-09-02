// Browser-side repository loader for the first read-only Structure repository view.
// Only CW/JSON and Markdown are read. Other repository files remain untouched.
import {
  SDOM, $, status, fetchJson, installProjectionModel, clearProjectionModel, assertWorkspace,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';
import { reportStructureError } from './ui_shell.js';

const SUPPORTED = new Set(['.json', '.md']);
let activeModel = null;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}

function relativePath(file) {
  return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
}

function fitRepositoryScene(model) {
  const scene = RepositoryProjectionScene.buildScene(model);
  if (!scene.nodes.length) return;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const node of scene.nodes) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], node.position[axis] - node.half_size[axis]);
    max[axis] = Math.max(max[axis], node.position[axis] + node.half_size[axis]);
  }
  const center = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2);
  const span = Math.max(8, max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const camera = assertWorkspace().camera;
  camera.reference = center;
  camera.position = [center[0] + span * .55, center[1] + span * .42, center[2] + span * 1.25];
}

function activate(model) {
  activeModel = installProjectionModel(model);
  fitRepositoryScene(activeModel);
  StructureRenderPipeline.setBackend('repository-projection', () => RepositoryProjectionScene.drawProjectionModel(activeModel));
  return activeModel;
}

function deactivate() {
  activeModel = null;
  clearProjectionModel();
  StructureRenderPipeline.clearBackend('repository-projection');
  status('workspace view');
}

async function loadDirectory(fileList) {
  const files = [...fileList];
  const supported = files.filter(file => SUPPORTED.has(suffix(relativePath(file))));
  if (!supported.length) throw new Error('selected repository contains no .json or .md files');
  status(`reading repo · ${supported.length} files`);
  const payloadFiles = [];
  for (const file of supported) payloadFiles.push({ path: relativePath(file), content: await file.text() });
  const payload = await fetchJson('/api/repository/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ files: payloadFiles }),
  });
  const model = activate(payload.projection);
  const summary = model.summary;
  status(`repo · ${summary.loaded_files} files · ${summary.projected_nodes} nodes · read-only`);
  return model;
}

function installControls() {
  const toolbar = $('#toolbar');
  const loadButton = SDOM.button('Load Repo', { id: 'loadRepo', title: 'Read .json and .md files from a repository directory' });
  const exitButton = SDOM.button('Workspace', { id: 'exitRepo', hidden: true, title: 'Return to canonical workspace view' });
  const picker = SDOM.input({
    id: 'repoDirectory',
    type: 'file',
    multiple: true,
    hidden: true,
    attrs: { webkitdirectory: '', directory: '', accept: '.json,.md,application/json,text/markdown' },
  });
  const settings = $('#settingsButton');
  toolbar.insertBefore(loadButton, settings);
  toolbar.insertBefore(exitButton, settings);
  toolbar.appendChild(picker);

  loadButton.onclick = () => picker.click();
  exitButton.onclick = () => {
    deactivate();
    exitButton.hidden = true;
    loadButton.hidden = false;
  };
  picker.onchange = async () => {
    try {
      if (!picker.files?.length) return;
      await loadDirectory(picker.files);
      loadButton.hidden = true;
      exitButton.hidden = false;
    } catch (error) {
      reportStructureError(error, { type: 'repository_load' });
      status(`repo error: ${error.message}`);
    } finally {
      picker.value = '';
    }
  };
}

window.addEventListener('load', installControls, { once: true });

export const RepositoryLoader = Object.freeze({ loadDirectory, activate, deactivate, fitRepositoryScene });
