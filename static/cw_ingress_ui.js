// CW ingress chooser. File mode accepts one monolithic .cw or .json model;
// folder mode accepts either a self-contained CW package (Format + Model) or
// the legacy sharded model.cw + Entity .cw layout.
import {
  SDOM, $, status, fetchJson, assertWorkspace,
} from './structure_runtime.js';
import { WorkspaceSources } from './cw_sources.js';
import { reportStructureError } from './ui_shell.js';

const FILE_SUFFIXES = new Set(['.cw', '.json']);
const PACKAGE_FORMAT_SUFFIXES = new Set(['.json', '.cwn']);
const attachedIngress = new Map();
let pendingSourceId = null;
let pendingMode = null;

function suffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}
function relativePath(file) {
  return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
}
function basename(path) {
  const parts = String(path).split('/');
  return parts[parts.length - 1] || '';
}
function stem(path) {
  const name = basename(path);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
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
  if (!cwEntries.length) return null;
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
  if (!selected.some(file => relativePath(file) === `${root}Format/CW.json`)) {
    throw new Error('CW package Format/CW.json is missing');
  }
  if (!selected.some(file => relativePath(file) === `${root}Model/model.cw`)) {
    throw new Error('CW package Model/model.cw is missing');
  }
  return selected;
}
function selectIngressFiles(files, mode) {
  const received = [...files];
  if (mode === 'file') {
    if (received.length !== 1) throw new Error('Select exactly one monolithic CW file');
    const path = relativePath(received[0]);
    if (!FILE_SUFFIXES.has(suffix(path))) throw new Error('Monolithic CW file must use .cw or .json');
    return received;
  }
  if (mode !== 'folder') throw new Error(`Unsupported CW ingress mode: ${mode}`);

  const packageFiles = packageSemanticFiles(received);
  if (packageFiles) return packageFiles;

  const selected = received.filter(file => suffix(relativePath(file)) === '.cw');
  if (!selected.length) throw new Error('Selected folder contains no CW package or .cw artifacts');
  const manifests = selected.filter(file => basename(relativePath(file)) === 'model.cw');
  if (manifests.length !== 1) throw new Error(`Legacy sharded CW folder requires exactly one model.cw; found ${manifests.length}`);
  return selected;
}
function ingressName(files, mode) {
  const first = relativePath(files[0]);
  if (mode === 'file') return stem(first) || 'CW';
  return first.includes('/') ? first.split('/')[0] : stem(first) || 'CW';
}
function ingressOrigin(files, mode) {
  const first = relativePath(files[0]);
  return mode === 'file' ? first : first;
}
function inferredMode(source) {
  const origin = typeof source?.origin === 'string' ? source.origin.replace(/\\/g, '/') : '';
  if (origin.includes('/')) return 'folder';
  return FILE_SUFFIXES.has(suffix(origin)) ? 'file' : null;
}

async function projectIngress(sourceId, files, mode) {
  const source = sourceDescriptor(sourceId);
  if (!source) throw new Error(`CW model not found: ${sourceId}`);
  const selected = selectIngressFiles(files, mode);
  const payloadFiles = [];
  for (const file of selected) payloadFiles.push({ path: relativePath(file), content: await file.text() });
  status(`reading CW ${source.name || sourceId} · ${mode} · ${payloadFiles.length} artifact${payloadFiles.length === 1 ? '' : 's'}`);
  const payload = await fetchJson('/api/cw/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, files: payloadFiles }),
  });
  WorkspaceSources.projections.set(sourceId, payload.projection);
  attachedIngress.set(sourceId, { mode, files: selected });
  WorkspaceSources.renderSourcesPanel();
  WorkspaceSources.fitSourcesToView();
  status(`CW loaded: ${source.name || sourceId}`);
  return payload.projection;
}

async function addIngress(files, mode) {
  const selected = selectIngressFiles(files, mode);
  const name = ingressName(selected, mode);
  const source = {
    id: nextSourceId(name),
    name,
    transport: 'cw',
    origin: ingressOrigin(selected, mode),
    read_only: true,
    visible: true,
  };
  assertWorkspace().sources.push(source);
  try {
    await projectIngress(source.id, selected, mode);
  } catch (error) {
    assertWorkspace().sources = assertWorkspace().sources.filter(item => item.id !== source.id);
    WorkspaceSources.projections.delete(source.id);
    attachedIngress.delete(source.id);
    WorkspaceSources.renderSourcesPanel();
    throw error;
  }
  return source.id;
}

function beginPick(mode, sourceId = null) {
  pendingMode = mode;
  pendingSourceId = sourceId;
  $('#cwIngressDialog').hidden = true;
  if (mode === 'file') $('#cwMonolithPicker').click();
  else $('#cwFolderPicker').click();
}

async function handlePicker(picker, mode) {
  try {
    if (!picker.files?.length) return;
    if (pendingSourceId) await projectIngress(pendingSourceId, picker.files, mode);
    else await addIngress(picker.files, mode);
  } catch (error) {
    reportStructureError(error, { type: 'cw_ingress', ingress_mode: mode, source_id: pendingSourceId });
    status(`CW error: ${error.message}`);
  } finally {
    pendingSourceId = null;
    pendingMode = null;
    picker.value = '';
  }
}

function installUi() {
  const oldAddButton = $('#addCWSource');
  const addButton = oldAddButton.cloneNode(true);
  addButton.title = 'Load a CW package folder, legacy sharded CW folder, or monolithic .cw/.json file.';
  oldAddButton.replaceWith(addButton);

  const filePicker = SDOM.input({
    id: 'cwMonolithPicker', type: 'file', hidden: true,
    attrs: { accept: '.cw,.json' },
  });
  const folderPicker = SDOM.input({
    id: 'cwFolderPicker', type: 'file', multiple: true, hidden: true,
    attrs: { webkitdirectory: '', directory: '' },
  });
  const dialog = SDOM.dialog({
    id: 'cwIngressDialog',
    title: 'Add CW',
    children: [
      SDOM.h('div', { className: 'popup-buttons' }, [
        SDOM.button('CW file (.cw / .json)', { id: 'addCWFile' }),
        SDOM.button('CW package / folder', { id: 'addCWFolder' }),
        SDOM.button('Cancel', { id: 'cancelCWIngress' }),
      ]),
      SDOM.h('small', { className: 'muted', text: 'Package = Format/ + Model/. Legacy folder = model.cw plus .cw Entity shards.' }),
    ],
  });
  document.body.append(filePicker, folderPicker, dialog);

  addButton.onclick = () => { pendingSourceId = null; pendingMode = null; dialog.hidden = false; };
  $('#addCWFile').onclick = () => beginPick('file');
  $('#addCWFolder').onclick = () => beginPick('folder');
  $('#cancelCWIngress').onclick = () => { dialog.hidden = true; pendingSourceId = null; pendingMode = null; };
  filePicker.onchange = () => handlePicker(filePicker, 'file');
  folderPicker.onchange = () => handlePicker(folderPicker, 'folder');

  $('#workspaceSourcesList').addEventListener('click', event => {
    const button = event.target.closest('button[data-source-action]');
    if (!button) return;
    const sourceId = button.dataset.sourceId;
    if (button.dataset.sourceAction === 'remove') {
      attachedIngress.delete(sourceId);
      return;
    }
    if (button.dataset.sourceAction !== 'reload') return;
    const source = sourceDescriptor(sourceId);
    const attached = attachedIngress.get(sourceId);
    const mode = attached?.mode || inferredMode(source);
    if (!mode) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (attached?.files?.length) {
      projectIngress(sourceId, attached.files, mode).catch(error => {
        reportStructureError(error, { type: 'cw_reload', ingress_mode: mode, source_id: sourceId });
        status(`CW error: ${error.message}`);
      });
    } else beginPick(mode, sourceId);
  }, true);
}

window.addEventListener('load', installUi, { once: true });

export const CWIngressUi = Object.freeze({ selectIngressFiles, projectIngress, addIngress });
