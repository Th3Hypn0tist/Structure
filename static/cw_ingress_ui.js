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
  // The server retains accepted packages across workspace changes; a name-
  // based counter against visible sources alone can overwrite a hidden source.
  const used = new Set(assertWorkspace().sources.map(source => source.id));
  let id;
  do { id = `cw:${slug(name)}:${crypto.randomUUID()}`; }
  while (used.has(id));
  return id;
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
function packageFiles(received) {
  const cwEntries = received
    .map(file => ({ file, path: relativePath(file) }))
    .filter(item => packageRootForPath(item.path) !== null);
  if (cwEntries.length !== 1) throw new Error(`CW package requires exactly one Format/CW.json; found ${cwEntries.length}`);
  const root = packageRootForPath(cwEntries[0].path);
  const formatPrefix = `${root}Format/`;
  const modelPrefix = `${root}Model/`;
  const assetsPrefix = `${root}Assets/`;
  const selected = received.filter(file => {
    const path = relativePath(file);
    if (path.startsWith(formatPrefix)) return PACKAGE_FORMAT_SUFFIXES.has(suffix(path));
    if (path.startsWith(modelPrefix)) return suffix(path) === '.cw';
    if (path.startsWith(assetsPrefix)) return true;
    return false;
  });
  if (!selected.some(file => relativePath(file) === `${root}Format/CW.json`)) throw new Error('CW package Format/CW.json is missing');
  if (!selected.some(file => relativePath(file) === `${root}Model/model.cw`)) throw new Error('CW package Model/model.cw is missing');
  return { root, assetsPrefix, selected };
}
function ingressName(root) {
  if (!root) return 'CW';
  const normalized = root.endsWith('/') ? root.slice(0, -1) : root;
  const parts = normalized.split('/');
  return parts[parts.length - 1] || 'CW';
}
function fileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error(`failed to read Asset ${file.name}`));
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      if (comma < 0) reject(new Error(`invalid binary read result for Asset ${file.name}`));
      else resolve(result.slice(comma + 1));
    };
    reader.readAsDataURL(file);
  });
}
async function payloadFilesFor(selected, assetsPrefix) {
  const payload = [];
  for (const file of selected) {
    const path = relativePath(file);
    if (path.startsWith(assetsPrefix)) payload.push({ path, content_base64: await fileAsBase64(file) });
    else payload.push({ path, content: await file.text() });
  }
  return payload;
}

async function projectIngress(sourceId, files) {
  const source = sourceDescriptor(sourceId);
  if (!source) throw new Error(`CW model not found: ${sourceId}`);
  // Capture the accepted version BEFORE reading replacement files; a
  // concurrent editor commit must not be hidden by the import.
  const expectedRevision = WorkspaceSources.acceptedSourceRevision(sourceId);
  const { selected, assetsPrefix } = packageFiles([...files]);
  const payloadFiles = await payloadFilesFor(selected, assetsPrefix);
  status(`reading CW ${source.name || sourceId} · package · ${payloadFiles.length} artifacts`);
  const payload = await fetchJson('/api/cw/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, files: payloadFiles,
      expected_revision: expectedRevision }),
  });
  if(WorkspaceSources.acceptedSourceRevision(sourceId)!==expectedRevision)
    throw Error('CW changed during package import; Reload CW before further editing');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  attachedIngress.set(sourceId, { files: selected });
  WorkspaceSources.fitSourcesToView();
  status(`CW loaded: ${source.name || sourceId}`);
  return payload.projection;
}

async function addIngress(files) {
  const { root, assetsPrefix, selected } = packageFiles([...files]);
  const name = ingressName(root);
  const source = {
    id: nextSourceId(name),
    name,
    transport: 'cw',
    origin: root || name,
    read_only: false,
    visible: true,
  };
  const payloadFiles = await payloadFilesFor(selected, assetsPrefix);
  const payload = await fetchJson('/api/cw/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: source.id, files: payloadFiles }),
  });
  WorkspaceSources.mountProjectionSource(source, payload.projection);
  attachedIngress.set(source.id, { files: selected });
  status(`CW loaded: ${source.name}`);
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
}

window.addEventListener('load', installUi, { once: true });

export const CWIngressUi = Object.freeze({ packageFiles, payloadFilesFor, projectIngress, addIngress });
