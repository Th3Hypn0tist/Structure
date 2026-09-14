// CW package ingress chooser. Structure accepts self-contained CW packages only.
import {
  SDOM, $, status, fetchJson, assertWorkspace,
} from './structure_runtime.js';
import { WorkspaceSources } from './cw_sources.js';
import { reportStructureError } from './ui_shell.js';

const PACKAGE_FORMAT_SUFFIXES = new Set(['.json', '.cwn']);
const attachedIngress = new Map();
let pendingSourceId = null;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}
function relativePath(file) {
  return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
}
function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'cw';
}
function nextSourceId(name) {
  const used = new Set(assertWorkspace().sources.map(source => source.id));
  const base = `cw:${slug(name)}`;
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}:${index}`)) index += 1;
  return `${base}:${index}`;
}
function sourceDescriptor(sourceId) {
  return assertWorkspace().sources.find(source => source.id === sourceId) || null;
}
function packageRootForPath(path) {
  const marker = 'Format/CW.json';
  if (path === marker) return '';
  if (!path.endsWith(`/${marker}`)) return null;
  return path.slice(0, -marker.length);
}
function packageSemanticFiles(received) {
  const cwEntries = received
    .map(file => ({ file, path: relativePath(file) }))
    .filter(item => packageRootForPath(item.path) !== null);
  if (cwEntries.length !== 1) throw new Error(`CW package requires exactly one Format/CW.json; found ${cwEntries.length}`);
  const root = packageRootForPath(cwEntries[0].path);
  const formatPrefix = `${root}Format/`;
  const modelPrefix = `${root}Model/`;
  const selected = received.filter(file => {
    const path = relativePath(file);
    if (path.startsWith(formatPrefix)) return PACKAGE_FORMAT_SUFFIXES.has(suffix(path));
    if (path.startsWith(modelPrefix)) return suffix(path) === '.cw';
    return false;
  });
  if (!selected.some(file => relativePath(file) === `${root}Format/CW.json`)) throw new Error('CW package Format/CW.json is missing');
  if (!selected.some(file => relativePath(file) === `${root}Model/model.cw`)) throw new Error('CW package Model/model.cw is missing');
  return { root, selected };
}
function ingressName(root) {
  if (!root) return 'CW';
  const normalized = root.endsWith('/') ? root.slice(0, -1) : root;
  const parts = normalized.split('/');
  return parts[parts.length - 1] || 'CW';
}

async function projectIngress(sourceId, files) {
  const source = sourceDescriptor(sourceId);
  if (!source) throw new Error(`CW model not found: ${sourceId}`);
  const { selected } = packageSemanticFiles([...files]);
  const payloadFiles = [];
  for (const file of selected) payloadFiles.push({ path: relativePath(file), content: await file.text() });
  status(`reading CW ${source.name || sourceId} · package · ${payloadFiles.length} artifacts`);
  const payload = await fetchJson('/api/cw/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, files: payloadFiles }),
  });
  WorkspaceSources.projections.set(sourceId, payload.projection);
  attachedIngress.set(sourceId, { files: selected });
  WorkspaceSources.renderSourcesPanel();
  WorkspaceSources.fitSourcesToView();
  status(`CW loaded: ${source.name || sourceId}`);
  return payload.projection;
}

async function addIngress(files) {
  const { root, selected } = packageSemanticFiles([...files]);
  const name = ingressName(root);
  const source = {
    id: nextSourceId(name),
    name,
    transport: 'cw',
    origin: root || name,
    read_only: true,
    visible: true,
  };
  assertWorkspace().sources.push(source);
  try {
    await projectIngress(source.id, selected);
  } catch (error) {
    assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== source.id);
    WorkspaceSources.projections.delete(source.id);
    attachedIngress.delete(source.id);
    WorkspaceSources.renderSourcesPanel();
    throw error;
  }
  return source.id;
}

function beginPick(sourceId = null) {
  pendingSourceId = sourceId;
  $('#cwFolderPicker').click();
}

async function handlePicker(picker) {
  try {
    if (!picker.files?.length) return;
    if (pendingSourceId) await projectIngress(pendingSourceId, picker.files);
    else await addIngress(picker.files);
  } catch (error) {
    reportStructureError(error, { type: 'cw_ingress', ingress_mode: 'package', source_id: pendingSourceId });
    status(`CW error: ${error.message}`);
  } finally {
    pendingSourceId = null;
    picker.value = '';
  }
}

function installUi() {
  const oldAddButton = $('#addCWSource');
  const addButton = oldAddButton.cloneNode(true);
  addButton.title = 'Load a self-contained CW package folder.';
  oldAddButton.replaceWith(addButton);

  const folderPicker = SDOM.input({
    id: 'cwFolderPicker', type: 'file', multiple: true, hidden: true,
    attrs: { webkitdirectory: '', directory: '' },
  });
  document.body.append(folderPicker);

  addButton.onclick = () => beginPick();
  folderPicker.onchange = () => handlePicker(folderPicker);

  $('#workspaceSourcesList').addEventListener('click', event => {
    const button = event.target.closest('button[data-source-action]');
    if (!button || button.dataset.sourceAction !== 'reload') return;
    const sourceId = button.dataset.sourceId;
    const attached = attachedIngress.get(sourceId);
    event.preventDefault();
    event.stopImmediatePropagation();
    if (attached?.files?.length) {
      projectIngress(sourceId, attached.files).catch(error => {
        reportStructureError(error, { type: 'cw_reload', ingress_mode: 'package', source_id: sourceId });
        status(`CW error: ${error.message}`);
      });
    } else beginPick(sourceId);
  }, true);
}

window.addEventListener('load', installUi, { once: true });

export const CWIngressUi = Object.freeze({ packageSemanticFiles, projectIngress, addIngress });
