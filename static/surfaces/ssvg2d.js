import { SsvgEditor } from '../ssvg/editor.js';
import { readZipEntries } from '../ssvg/core/zip_reader.js';

let root = null;
let editor = null;
let style = null;
let cwPicker = null;

async function loadPersistedState() {
  const response = await fetch('/api/ssvg/state', { cache: 'no-store' });
  const payload = await response.json();
  if (!payload.ok) throw new Error(payload.error ?? 'failed to load SSVG state');
  return payload.state ?? null;
}

async function persistState(state) {
  // Canonical semantics are edited continuously in document.cw. If this
  // workspace originated from a CW package, commit that canonical Model
  // transactionally before persisting noncanonical projection/workspace state.
  // Export therefore only packages the already-current CW source.
  const sourceId = state.cw_source?.source_id ?? null;
  if (sourceId) {
    const cwResponse = await fetch('/api/cw/model/replace', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        source_id: sourceId,
        document: state.document.cw,
      }),
    });
    const cwPayload = await cwResponse.json();
    if (!cwResponse.ok || !cwPayload.ok) {
      throw new Error(cwPayload.error ?? `CW persist failed: ${cwResponse.status}`);
    }
  }

  const response = await fetch('/api/ssvg/state', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(state),
  });
  const payload = await response.json();
  if (!payload.ok) throw new Error(payload.error ?? 'failed to persist SSVG state');
  return payload.state;
}


const CW_TEXT_SUFFIXES = new Set(['.json', '.cwn', '.cw']);
const cwTextDecoder = new TextDecoder('utf-8');

function cwSuffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}

function bytesAsBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

function cwPackageEntries(entries) {
  const paths = [...entries.keys()];
  const formatEntries = paths.filter(path =>
    path === 'Format/CW.json' || path.endsWith('/Format/CW.json')
  );
  if (formatEntries.length !== 1) {
    throw new Error(`CW import requires exactly one Format/CW.json; found ${formatEntries.length}`);
  }

  const formatPath = formatEntries[0];
  const root = formatPath.slice(0, -'Format/CW.json'.length);
  const modelManifest = `${root}Model/model.cw`;
  if (!entries.has(modelManifest)) throw new Error('CW import requires Model/model.cw');

  const selected = paths.filter(path => {
    if (!path.startsWith(root)) return false;
    const relative = path.slice(root.length);
    if (relative.startsWith('Format/')) return CW_TEXT_SUFFIXES.has(cwSuffix(relative));
    if (relative.startsWith('Model/')) return relative.toLowerCase().endsWith('.cw');
    if (relative.startsWith('Assets/')) return true;
    return false;
  });

  const name = root
    ? root.replace(/\/$/, '').split('/').pop() || 'CW'
    : 'CW';
  return { root, name, selected };
}

function cwPayloadEntries(entries, selection) {
  return selection.selected.map(path => {
    const bytes = entries.get(path);
    const relative = path.slice(selection.root.length);
    if (relative.startsWith('Assets/')) {
      return { path, content_base64: bytesAsBase64(bytes) };
    }
    return { path, content: cwTextDecoder.decode(bytes) };
  });
}

async function importCwArchive(file) {
  const entries = await readZipEntries(file);
  const selection = cwPackageEntries(entries);
  const sourceId = `ssvg:cw:${Date.now()}`;
  const response = await fetch('/api/cw/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      source_id: sourceId,
      files: cwPayloadEntries(entries, selection),
    }),
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error ?? `CW import failed: ${response.status}`);
  }
  editor.importCanonicalCw(payload.document, {
    source_id: sourceId,
    name: selection.name || file.name.replace(/\.(?:cwpkg|zip)$/i, '') || 'CW',
    projection: payload.projection,
  });
}

async function exportCurrentCw() {
  if (!editor?.cwSource?.source_id) {
    throw new Error('Export CW requires a CW package import so Format/NodeTypes authority is explicit');
  }

  // document.cw is committed continuously by persistState(). Export itself
  // performs no semantic write: it only ZIPs the already-current CW package.
  // Save commits the current COMPLETE CW directly, rather than waiting on a
  // projection-state debounce. Reuse the existing canonical replace endpoint.
  // No second model or new persistence authority is introduced.
  clearTimeout(editor.persistTimer);
  editor.persistTimer = null;
  while (editor.workspace.persistInFlight) {
    await new Promise(resolve => setTimeout(resolve, 15));
  }
  editor.workspace.pendingPersist = null;
  const modelResponse = await fetch('/api/cw/model/replace', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      source_id: editor.cwSource.source_id,
      document: editor.document.cw,
    }),
  });
  const modelResult = await modelResponse.json();
  if (!modelResponse.ok || !modelResult.ok) {
    throw new Error(modelResult.error ?? `CW model commit failed: ${modelResponse.status}`);
  }
  const filename = `${editor.cwSource.name || 'CW'}.cwpkg`;
  const response = await fetch('/api/cw/export', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      source_id: editor.cwSource.source_id,
      filename,
    }),
  });
  if (!response.ok) {
    let message = `CW export failed: ${response.status} ${response.statusText}`;
    try {
      const payload = await response.json();
      if (payload?.error) message = payload.error;
    } catch {
      // binary/error fallback
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
  editor.setStatus(`CW saved · ${editor.cwSource.name || editor.cwSource.source_id}`);
}

function installCwIo() {
  if (!editor?.toolbar || cwPicker) return;

  cwPicker = document.createElement('input');
  cwPicker.type = 'file';
  cwPicker.accept = '.cwpkg,application/zip';
  cwPicker.multiple = false;
  cwPicker.hidden = true;
  root.append(cwPicker);

  const importButton = document.createElement('button');
  importButton.type = 'button';
  importButton.textContent = 'Open';
  importButton.title = 'Open CW package (.cwpkg)';

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.textContent = 'Save';
  exportButton.title = 'Save canonical CW package (.cwpkg)';

  const supportedTypes = document.createElement('span');
  supportedTypes.className = 'muted';
  supportedTypes.textContent = 'Supported: .cwpkg';

  const firstToolbarButton = editor.toolbar.querySelector('button');
  editor.toolbar.insertBefore(importButton, firstToolbarButton);
  editor.toolbar.insertBefore(exportButton, firstToolbarButton);
  editor.toolbar.insertBefore(supportedTypes, firstToolbarButton);

  importButton.addEventListener('click', () => cwPicker.click());
  cwPicker.addEventListener('change', async () => {
    try {
      if (cwPicker.files?.length) await importCwArchive(cwPicker.files[0]);
    } catch (error) {
      editor.setStatus(`CW import failed · ${error.message}`);
      editor.diagnostics?.captureError?.(error, 'cw_import');
    } finally {
      cwPicker.value = '';
    }
  });
  exportButton.addEventListener('click', async () => {
    try {
      await exportCurrentCw();
    } catch (error) {
      editor.setStatus(`CW export failed · ${error.message}`);
      editor.diagnostics?.captureError?.(error, 'cw_export');
    }
  });
}

async function mount() {
  if (!style) {
    style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/static/ssvg/editor.css';
    style.dataset.surfaceStyle = 'ssvg';
    document.head.append(style);
  }
  root = document.createElement('main');
  root.id = 'surface-ssvg';
  root.hidden = true;
  document.body.append(root);

  let persistedState = null;
  let persistedStateError = null;
  try {
    persistedState = await loadPersistedState();
  } catch (error) {
    // Persisted projection state is noncanonical editor state. An obsolete or
    // invalid local snapshot must never prevent the current editor from
    // mounting. Do not interpret/migrate legacy state implicitly: start from
    // current empty state and surface the rejection explicitly.
    persistedStateError = error;
  }

  editor = new SsvgEditor(root, {
    persistedState,
    onPersist: persistState,
  });
  installCwIo();
  if (persistedStateError) {
    editor.setStatus(`persisted SSVG state rejected · ${persistedStateError.message}`);
  }
}

async function activate(context) {
  root.hidden = false;
  if (context?.projection_type && !editor.document.projections.length) editor.addProjection(context.projection_type);
}

async function deactivate() {
  if (root) root.hidden = true;
}

async function unmount() {
  root?.remove();
  root = null;
  editor = null;
  cwPicker = null;
}

export const SsvgSurface = Object.freeze({
  id: 'ssvg',
  label: 'SSVG 2D',
  hidden: false,
  mount,
  activate,
  deactivate,
  unmount,
  editor: () => editor,
});
