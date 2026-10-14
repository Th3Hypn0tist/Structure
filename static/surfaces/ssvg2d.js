import { SsvgEditor } from '../ssvg/editor.js';

let root = null;
let editor = null;
let style = null;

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
