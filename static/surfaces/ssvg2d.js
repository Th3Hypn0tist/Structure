import { SsvgEditor } from '../ssvg/editor.js';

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

function cwRelativePath(file) {
  return (file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
}

function cwPackageSelection(files) {
  const received = [...files];
  const formatEntries = received
    .map(file => ({ file, path: cwRelativePath(file) }))
    .filter(item => item.path === 'Format/CW.json' || item.path.endsWith('/Format/CW.json'));
  if (formatEntries.length !== 1) {
    throw new Error(`CW import requires exactly one Format/CW.json; found ${formatEntries.length}`);
  }

  const formatPath = formatEntries[0].path;
  const root = formatPath.slice(0, -'Format/CW.json'.length);
  const selected = received.filter(file => {
    const path = cwRelativePath(file);
    if (!path.startsWith(root)) return false;
    const relative = path.slice(root.length);
    if (relative.startsWith('Format/')) {
      const dot = relative.lastIndexOf('.');
      return dot >= 0 && CW_TEXT_SUFFIXES.has(relative.slice(dot).toLowerCase());
    }
    if (relative.startsWith('Model/')) return relative.toLowerCase().endsWith('.cw');
    if (relative.startsWith('Assets/')) return true;
    return false;
  });
  if (!selected.some(file => cwRelativePath(file) === `${root}Model/model.cw`)) {
    throw new Error('CW import requires Model/model.cw');
  }
  const name = root
    ? root.replace(/\/$/, '').split('/').pop() || 'CW'
    : 'CW';
  return { root, name, selected };
}

function fileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error(`failed to read ${file.name}`));
    reader.onload = () => {
      const value = String(reader.result || '');
      const comma = value.indexOf(',');
      if (comma < 0) reject(new Error(`invalid binary read result for ${file.name}`));
      else resolve(value.slice(comma + 1));
    };
    reader.readAsDataURL(file);
  });
}

async function cwPayloadFiles(selection) {
  const payload = [];
  for (const file of selection.selected) {
    const path = cwRelativePath(file);
    const relative = path.slice(selection.root.length);
    if (relative.startsWith('Assets/')) {
      payload.push({ path, content_base64: await fileAsBase64(file) });
    } else {
      payload.push({ path, content: await file.text() });
    }
  }
  return payload;
}

async function importCwFiles(files) {
  const selection = cwPackageSelection(files);
  const sourceId = `ssvg:cw:${Date.now()}`;
  const response = await fetch('/api/cw/projection', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      source_id: sourceId,
      files: await cwPayloadFiles(selection),
    }),
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error ?? `CW import failed: ${response.status}`);
  }
  editor.importCanonicalCw(payload.document, {
    source_id: sourceId,
    name: selection.name,
  });
}

async function exportCurrentCw() {
  if (!editor?.cwSource?.source_id) {
    throw new Error('Export CW requires a CW package import so Format/NodeTypes authority is explicit');
  }

  const replace = await fetch('/api/cw/model/replace', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      source_id: editor.cwSource.source_id,
      document: structuredClone(editor.document.cw),
    }),
  });
  const replacePayload = await replace.json();
  if (!replace.ok || !replacePayload.ok) {
    throw new Error(replacePayload.error ?? `CW model validation failed: ${replace.status}`);
  }

  const filename = `${editor.cwSource.name || 'CW'}.zip`;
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
  editor.setStatus(`CW exported · ${editor.cwSource.name || editor.cwSource.source_id}`);
}

function installCwIo() {
  if (!editor?.toolbar || cwPicker) return;

  cwPicker = document.createElement('input');
  cwPicker.type = 'file';
  cwPicker.multiple = true;
  cwPicker.hidden = true;
  cwPicker.setAttribute('webkitdirectory', '');
  cwPicker.setAttribute('directory', '');
  root.append(cwPicker);

  const importButton = document.createElement('button');
  importButton.type = 'button';
  importButton.textContent = 'Import CW';
  importButton.title = 'Import a self-contained canonical CW package folder';

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.textContent = 'Export CW';
  exportButton.title = 'Validate and export the current canonical CW model using the imported package Format';

  const firstToolbarButton = editor.toolbar.querySelector('button');
  editor.toolbar.insertBefore(importButton, firstToolbarButton);
  editor.toolbar.insertBefore(exportButton, firstToolbarButton);

  importButton.addEventListener('click', () => cwPicker.click());
  cwPicker.addEventListener('change', async () => {
    try {
      if (cwPicker.files?.length) await importCwFiles(cwPicker.files);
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
