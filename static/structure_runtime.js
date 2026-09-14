// Structure browser host runtime.
// Workspace owns projection/session state only. Canonical semantics live in mounted CW sources.
import { SDOM } from './webgui/sdom.js';
import { Vec3, Mat4 } from './webgui/s3d.js';
import { WorkspaceRead } from './core/workspace.js';
import { ProjectionSource } from './core/projection_source.js';
import { AppState } from './core/app_state.js';
import { Selection } from './core/selection.js';

const state = AppState.state;
const services = new Map();

function $(selector) {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`required DOM element missing: ${selector}`);
  return element;
}
function status(text) { $('#status').textContent = String(text); }
function assertWorkspace() { return WorkspaceRead.assertWorkspace(state.workspace); }
function projectionModel() { return ProjectionSource.current(state); }
function installProjectionModel(model) {
  ProjectionSource.assertNotWorkspace(model, state.workspace);
  return ProjectionSource.install(state, model);
}
function clearProjectionModel() { ProjectionSource.clear(state); }
function viewSettings() { return WorkspaceRead.viewSettings(assertWorkspace()); }
function cameraSettings() { return WorkspaceRead.cameraSettings(assertWorkspace()); }
function linkSettings() { return WorkspaceRead.linkSettings(assertWorkspace()); }
function eventSettings() { return WorkspaceRead.eventSettings(assertWorkspace()); }
function nodeMasterSize() { return WorkspaceRead.requiredNumber(viewSettings(), 'node_master_size', 'settings.view'); }
function nodeHalfSize() { return .45 * nodeMasterSize(); }
function gridSize() { return WorkspaceRead.requiredNumber(viewSettings(), 'grid_size', 'settings.view'); }
function fetchJson(url, options) {
  return fetch(url, options).then(async response => {
    const payload = await response.json();
    if (!payload.ok) throw new Error(payload.error);
    return payload;
  });
}

function registerService(name, api) {
  if (services.has(name)) throw new Error(`Structure service already registered: ${name}`);
  services.set(name, api);
  return api;
}
function service(name, required = true) {
  const value = services.get(name);
  if (!value && required) throw new Error(`Structure service is not registered: ${name}`);
  return value ?? null;
}
function callService(name, method, ...args) {
  const api = service(name);
  if (typeof api[method] !== 'function') throw new Error(`Structure service ${name}.${method} is unavailable`);
  return api[method](...args);
}
function maybeService(name, method, ...args) {
  const api = service(name, false);
  return typeof api?.[method] === 'function' ? api[method](...args) : undefined;
}

function setSelection(ids) {
  const next = Selection.replace(ids);
  state.selected = next.selected;
  state.activeEntityId = next.activeEntityId;
  return next;
}
function clearSelection() {
  const next = Selection.clear();
  state.selected = next.selected;
  state.activeEntityId = next.activeEntityId;
  return next;
}
function toggleSelection(ids) {
  const next = Selection.toggle(state.selected, state.activeEntityId, ids);
  state.selected = next.selected;
  state.activeEntityId = next.activeEntityId;
  return next;
}
function setActiveEntity(id) {
  state.activeEntityId = id && state.selected.has(id) ? id : null;
  return state.activeEntityId;
}

export {
  SDOM,
  Vec3,
  Mat4,
  WorkspaceRead,
  ProjectionSource,
  state,
  $,
  status,
  assertWorkspace,
  projectionModel,
  installProjectionModel,
  clearProjectionModel,
  viewSettings,
  cameraSettings,
  linkSettings,
  eventSettings,
  nodeMasterSize,
  nodeHalfSize,
  gridSize,
  fetchJson,
  registerService,
  service,
  callService,
  maybeService,
  setSelection,
  clearSelection,
  toggleSelection,
  setActiveEntity,
};
