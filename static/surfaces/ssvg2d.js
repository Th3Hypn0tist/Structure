import { SsvgEditor } from '../ssvg/editor.js';

let root = null;
let editor = null;
let style = null;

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
  editor = new SsvgEditor(root);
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
