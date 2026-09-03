// Selectable hierarchy projection over mounted source models.
import {
  SDOM, $, status, assertWorkspace, state, service, clearSelection,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';

let observedSignature = '';
let selector = null;
let sourceLabel = null;
let levelSelector = null;
let selectionDepthSelector = null;
let upButton = null;
let downButton = null;
let leftButton = null;
let rightButton = null;

function hierarchyDefinitions(model) {
  return RepositoryProjectionScene.hierarchyDefinitions(model);
}

function mountedSourceModels() {
  const workspaceSources = service('workspaceSources', false);
  if (!workspaceSources || !state.workspace) return [];
  const descriptors = assertWorkspace().sources;
  return descriptors
    .map(source => ({ source, model: workspaceSources.projections.get(source.id) }))
    .filter(item => item.source.visible && item.model && hierarchyDefinitions(item.model).length);
}

function modelContainingProjection(projectionId) {
  if (!projectionId) return null;
  return mountedSourceModels().find(({ model }) =>
    Array.isArray(model.nodes) && model.nodes.some(node => node?.projection_id === projectionId)
  ) || null;
}

function activeSourceModel() {
  return modelContainingProjection(state.activeProjectionId) || mountedSourceModels()[0] || null;
}

function signatureFor(item) {
  if (!item) return '';
  const defs = hierarchyDefinitions(item.model);
  const view = RepositoryProjectionScene.hierarchyView(item.model);
  return [
    item.source.id,
    item.model.active_hierarchy_id || view?.hierarchy_id || '',
    view?.start_level ?? '',
    view?.hierarchy_depth ?? 'all',
    view?.selection_depth ?? 'all',
    state.activeProjectionId || '',
    ...defs.map(def => `${def.hierarchy_id}:${def.label}`),
  ].join('|');
}

function selectProjection(model, projectionId) {
  if (!projectionId) return false;
  const node = model.nodes.find(item => item?.projection_id === projectionId);
  if (!node) return false;
  clearSelection();
  state.selectedProjectionIds.clear();
  state.selectedProjectionIds.add(projectionId);
  state.activeProjectionId = projectionId;
  StructureRenderBatch.invalidate(`hierarchy_navigation:${projectionId}`);
  status(`hierarchy selection · ${node.canonical_ref || node.structural_ref || node.label || projectionId}`);
  observedSignature = '';
  return true;
}

function navigationTarget(item, direction) {
  if (!item) return null;
  let current = state.activeProjectionId;
  if (!current || !item.model.nodes.some(node => node?.projection_id === current)) {
    current = RepositoryProjectionScene.defaultHierarchyAnchor(item.model);
  }
  if (!current) return null;
  return RepositoryProjectionScene.hierarchyNavigationTarget(item.model, current, direction);
}

function navigate(direction) {
  const item = activeSourceModel();
  if (!item) return false;
  const target = navigationTarget(item, direction);
  if (!target) {
    const missing = {
      up: 'child',
      down: 'parent',
      left: 'previous node on this hierarchy level',
      right: 'next node on this hierarchy level',
    }[direction];
    status(`hierarchy · no ${missing} from current selection`);
    return false;
  }
  return selectProjection(item.model, target);
}

function updateNavigationButtons(item) {
  if (!upButton || !downButton || !leftButton || !rightButton) return;
  if (!item) {
    upButton.disabled = true;
    downButton.disabled = true;
    leftButton.disabled = true;
    rightButton.disabled = true;
    return;
  }
  let current = state.activeProjectionId;
  if (!current || !item.model.nodes.some(node => node?.projection_id === current)) current = RepositoryProjectionScene.defaultHierarchyAnchor(item.model);
  if (!current) {
    upButton.disabled = true;
    downButton.disabled = true;
    leftButton.disabled = true;
    rightButton.disabled = true;
    return;
  }
  upButton.disabled = !RepositoryProjectionScene.hierarchyNavigationTarget(item.model, current, 'up', { preview: true });
  downButton.disabled = !RepositoryProjectionScene.hierarchyNavigationTarget(item.model, current, 'down', { preview: true });
  leftButton.disabled = !RepositoryProjectionScene.hierarchyNavigationTarget(item.model, current, 'left', { preview: true });
  rightButton.disabled = !RepositoryProjectionScene.hierarchyNavigationTarget(item.model, current, 'right', { preview: true });
}

function options(values, includeAll = true) {
  const result = values.map(value => SDOM.option(String(value), String(value)));
  if (includeAll) result.push(SDOM.option('all', 'All'));
  return result;
}

function installUi() {
  if (selector) return;
  const toolbar = $('#toolbar');
  sourceLabel = SDOM.h('span', {
    id: 'activeHierarchySource',
    className: 'muted',
    text: '',
    title: 'Source whose hierarchy projection is active',
  });
  selector = SDOM.select({
    id: 'activeHierarchySelector',
    title: 'Select hierarchy projection for the active mounted source',
    disabled: true,
  });
  levelSelector = SDOM.select({
    id: 'hierarchyLevelCount',
    title: 'Hierarchy depth shown below the selected node, or root window when nothing is selected',
    disabled: true,
  });
  levelSelector.replaceChildren(...options([1, 2, 3, 4, 5, 6, 8]));
  selectionDepthSelector = SDOM.select({
    id: 'selectionDepth',
    title: 'Dependency generations shown upward from the selected node; downstream dependents remain fully visible',
    disabled: true,
  });
  selectionDepthSelector.replaceChildren(...options([1, 2, 3, 4, 5, 6, 8, 10]));

  leftButton = SDOM.button('←', { id: 'hierarchyLeft', title: 'Move selection to previous node on the same hierarchy level' });
  upButton = SDOM.button('↑', { id: 'hierarchyUp', title: 'Move selection one hierarchy level deeper' });
  downButton = SDOM.button('↓', { id: 'hierarchyDown', title: 'Move selection one hierarchy level toward root' });
  rightButton = SDOM.button('→', { id: 'hierarchyRight', title: 'Move selection to next node on the same hierarchy level' });
  leftButton.disabled = true;
  upButton.disabled = true;
  downButton.disabled = true;
  rightButton.disabled = true;

  const wrapper = SDOM.h('span', {
    id: 'activeHierarchyControl',
    title: 'Hierarchy and dependency focus are projection-only controls; canonical semantics remain unchanged.',
  }, [
    SDOM.h('label', {}, ['Hierarchy ', selector]),
    sourceLabel,
    SDOM.h('label', {}, [' · Hierarchy depth ', levelSelector]),
    SDOM.h('label', {}, [' · Select depth ', selectionDepthSelector]),
    leftButton,
    upButton,
    downButton,
    rightButton,
  ]);
  toolbar.appendChild(wrapper);

  selector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    const hierarchyId = selector.value;
    const available = new Set(hierarchyDefinitions(item.model).map(def => def.hierarchy_id));
    if (!available.has(hierarchyId)) throw new Error(`hierarchy is not available for ${item.source.id}: ${hierarchyId}`);
    item.model.active_hierarchy_id = hierarchyId;
    item.model.hierarchy_view = null;
    state.selectedProjectionIds.clear();
    state.activeProjectionId = null;
    StructureRenderBatch.invalidate(`hierarchy_changed:${item.source.id}:${hierarchyId}`);
    observedSignature = '';
    status(`hierarchy · ${item.source.name || item.source.id} · ${hierarchyId}`);
  };

  levelSelector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    const value = levelSelector.value === 'all' ? null : Number(levelSelector.value);
    RepositoryProjectionScene.setHierarchyLevelCount(item.model, value);
    StructureRenderBatch.invalidate(`hierarchy_depth:${item.source.id}:${levelSelector.value}`);
    observedSignature = '';
    status(`hierarchy depth · ${levelSelector.value}`);
  };

  selectionDepthSelector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    const value = selectionDepthSelector.value === 'all' ? null : Number(selectionDepthSelector.value);
    RepositoryProjectionScene.setSelectionDepth(item.model, value);
    StructureRenderBatch.invalidate(`selection_depth:${item.source.id}:${selectionDepthSelector.value}`);
    observedSignature = '';
    status(`select depth · ${selectionDepthSelector.value}`);
  };

  leftButton.onclick = () => navigate('left');
  upButton.onclick = () => navigate('up');
  downButton.onclick = () => navigate('down');
  rightButton.onclick = () => navigate('right');

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    const direction = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    }[event.key];
    if (!direction || !activeSourceModel()) return;
    event.preventDefault();
    navigate(direction);
  });

  refreshSelector();
}

function ensureOption(select, value) {
  if (![...select.options].some(option => option.value === value)) select.appendChild(SDOM.option(value, value));
}

function refreshSelector() {
  if (!selector) return;
  const item = activeSourceModel();
  const signature = signatureFor(item);
  if (signature === observedSignature) return;
  observedSignature = signature;

  if (!item) {
    selector.disabled = true;
    selector.replaceChildren(SDOM.option('', 'No hierarchy'));
    levelSelector.disabled = true;
    selectionDepthSelector.disabled = true;
    sourceLabel.textContent = '';
    updateNavigationButtons(null);
    return;
  }

  const defs = hierarchyDefinitions(item.model);
  selector.replaceChildren(...defs.map(def => SDOM.option(def.hierarchy_id, def.label)));
  const fallback = defs.find(def => def.default)?.hierarchy_id || defs[0]?.hierarchy_id || '';
  const active = defs.some(def => def.hierarchy_id === item.model.active_hierarchy_id)
    ? item.model.active_hierarchy_id
    : fallback;
  if (active && item.model.active_hierarchy_id !== active) item.model.active_hierarchy_id = active;
  selector.value = active;
  selector.disabled = defs.length <= 1;
  sourceLabel.textContent = ` · ${item.source.name || item.source.id}`;

  const view = RepositoryProjectionScene.hierarchyView(item.model);
  const hierarchyValue = view.hierarchy_depth === null ? 'all' : String(view.hierarchy_depth);
  const selectionValue = view.selection_depth === null ? 'all' : String(view.selection_depth);
  ensureOption(levelSelector, hierarchyValue);
  ensureOption(selectionDepthSelector, selectionValue);
  levelSelector.value = hierarchyValue;
  selectionDepthSelector.value = selectionValue;
  levelSelector.disabled = false;
  selectionDepthSelector.disabled = false;
  updateNavigationButtons(item);
}

window.addEventListener('load', installUi, { once: true });
StructureRenderPipeline.addBeforeFrame('hierarchy-selector-refresh', refreshSelector, -80);

export const HierarchySelector = Object.freeze({
  hierarchyDefinitions,
  activeSourceModel,
  refreshSelector,
  navigate,
  navigationTarget,
  selectProjection,
});
