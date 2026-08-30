// Canonical Structure browser host runtime.
// Shared state and feature composition live here as explicit module APIs.
import { SDOM } from './webgui/sdom.js';
import { Vec3, Mat4 } from './webgui/s3d.js';
import { WorkspaceRead } from './core/workspace.js';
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
function viewSettings() { return WorkspaceRead.viewSettings(assertWorkspace()); }
function cameraSettings() { return WorkspaceRead.cameraSettings(assertWorkspace()); }
function linkSettings() { return WorkspaceRead.linkSettings(assertWorkspace()); }
function eventSettings() { return WorkspaceRead.eventSettings(assertWorkspace()); }
function nodeMasterSize() { return WorkspaceRead.requiredNumber(viewSettings(), 'node_master_size', 'settings.view_defaults'); }
function nodeHalfSize() { return .45 * nodeMasterSize(); }
function gridSize() { return WorkspaceRead.requiredNumber(viewSettings(), 'grid_size', 'settings.view_defaults'); }
function nodeTypeMap() { return new Map(assertWorkspace().node_types.map(item => [item.id, item])); }
function rulesetMap() { return new Map(assertWorkspace().rulesets.map(item => [item.id, item])); }
function colorSpaceMap() { return new Map(assertWorkspace().color_spaces.map(item => [item.id, item])); }
function linkProperties() {
  return assertWorkspace().entities.flatMap(owner => owner.properties
    .filter(property => property.property_type_ref === 'link')
    .map(property => ({ owner, property })));
}
function derivedDependencyProperties() {
  return (state.derivedDependencies ?? []).map(property => ({
    owner: entityForCanonicalRef(property.value.child_ref),
    property,
    derived: true,
    locked: true,
  }));
}
function canonicalIndex() {
  const index = new Map();
  for (const entity of assertWorkspace().entities) {
    index.set(entity.id, { ref: entity.id, kind: 'entity', owner: entity, object: entity });
    for (const property of entity.properties) {
      index.set(property.id, { ref: property.id, kind: 'property', propertyType: property.property_type_ref, owner: entity, object: property });
    }
  }
  return index;
}
function entityForCanonicalRef(ref) { return canonicalIndex().get(ref)?.owner ?? null; }
function nextId(prefix) {
  const used = new Set([
    ...assertWorkspace().entities.map(entity => entity.id),
    ...assertWorkspace().entities.flatMap(entity => entity.properties.map(property => property.id)),
  ]);
  let index = 1;
  let id;
  do id = `${prefix}_${String(index++).padStart(4, '0')}`;
  while (used.has(id));
  return id;
}
function fetchJson(url, options) {
  return fetch(url, options).then(async response => {
    const payload = await response.json();
    if (!payload.ok) throw new Error(payload.error);
    if (payload.readiness !== undefined) maybeService('readiness', 'set', payload.readiness);
    if (payload.derived_dependencies !== undefined) state.derivedDependencies = payload.derived_dependencies;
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
  state,
  $,
  status,
  assertWorkspace,
  viewSettings,
  cameraSettings,
  linkSettings,
  eventSettings,
  nodeMasterSize,
  nodeHalfSize,
  gridSize,
  nodeTypeMap,
  rulesetMap,
  colorSpaceMap,
  linkProperties,
  derivedDependencyProperties,
  canonicalIndex,
  entityForCanonicalRef,
  nextId,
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
