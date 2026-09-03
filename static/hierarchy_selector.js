// Projection Abstraction controls over mounted StructureTree sources.
// Hierarchy, root, depth, dimensionality and view mode belong to the Projection;
// selection is independent.
import {
  SDOM, $, status, assertWorkspace, state, service,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';

let observedSignature = '';
let selector = null;
let sourceLabel = null;
let depthSelector = null;
let dimensionalitySelector = null;
let viewSelector = null;
let detachButton = null;
let upButton = null;
let downButton = null;
let leftButton = null;
let rightButton = null;

function workspaceSources() { return service('workspaceSources', false); }
function activeContext() {
  if (!state.workspace) return null;
  return workspaceSources()?.activeProjectionContext() || null;
}
function activeSourceModel() {
  const context = activeContext();
  if (!context?.instance || !context?.model) return null;
  const source = assertWorkspace().sources.find(item => item.id === context.instance.source_id) || null;
  return { source, model: context.model, instance: context.instance, node: context.node, scene: context.scene };
}
function hierarchyDefinitions(model) { return RepositoryProjectionScene.hierarchyDefinitions(model); }

function signatureFor(item) {
  if (!item) return '';
  const defs = hierarchyDefinitions(item.model);
  return [
    item.instance.id,
    item.instance.hierarchy_id,
    item.instance.root_projection_id,
    item.instance.depth ?? 'all',
    item.instance.dimensionality || '3d',
    item.instance.view_mode || 'semantic_space',
    state.activeProjectionId || '',
    ...defs.map(def => `${def.hierarchy_id}:${def.label}`),
  ].join('|');
}

function navigationTarget(item, direction) {
  if (!item) return null;
  return workspaceSources().navigateProjectionRoot(item.instance.id, direction, true);
}
function navigate(direction) {
  const item = activeSourceModel();
  if (!item) return false;
  const target = workspaceSources().navigateProjectionRoot(item.instance.id, direction, false);
  if (!target) {
    const missing = {
      up: 'child',
      down: 'parent',
      left: 'previous sibling',
      right: 'next sibling',
    }[direction];
    status(`Projection · no ${missing} from current root`);
    return false;
  }
  observedSignature = '';
  status(`Projection root · ${target}`);
  return true;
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
  upButton.disabled = !navigationTarget(item, 'up');
  downButton.disabled = !navigationTarget(item, 'down');
  leftButton.disabled = !navigationTarget(item, 'left');
  rightButton.disabled = !navigationTarget(item, 'right');
}

function options(values, includeAll = true) {
  const result = values.map(value => SDOM.option(String(value), String(value)));
  if (includeAll) result.push(SDOM.option('all', 'All'));
  return result;
}
function ensureOption(select, value) {
  if (![...select.options].some(option => option.value === value)) select.appendChild(SDOM.option(value, value));
}
function viewModeOptions() {
  const modes = workspaceSources()?.viewModes || [];
  return modes.map(mode => SDOM.option(mode.id, mode.label));
}
function dimensionalityOptions() {
  const dimensions = workspaceSources()?.dimensionalities || [];
  return dimensions.map(item => SDOM.option(item.id, item.label));
}

function installUi() {
  if (selector) return;
  const toolbar = $('#toolbar');
  sourceLabel = SDOM.h('span', {
    id: 'activeHierarchySource',
    className: 'muted',
    text: '',
    title: 'Active Projection Abstraction instance',
  });
  selector = SDOM.select({
    id: 'activeHierarchySelector',
    title: 'Hierarchy used by the active Projection Abstraction',
    disabled: true,
  });
  dimensionalitySelector = SDOM.select({
    id: 'projectionDimensionality',
    title: 'Projection dimensionality. Every View is available as both 2D and 3D.',
    disabled: true,
  });
  dimensionalitySelector.replaceChildren(...dimensionalityOptions());
  viewSelector = SDOM.select({
    id: 'projectionViewMode',
    title: 'Representation used by the active Projection Abstraction',
    disabled: true,
  });
  viewSelector.replaceChildren(...viewModeOptions());
  depthSelector = SDOM.select({
    id: 'hierarchyLevelCount',
    title: 'Projection depth from its current root',
    disabled: true,
  });
  depthSelector.replaceChildren(...options([1, 2, 3, 4, 5, 6, 8]));
  detachButton = SDOM.button('Detach Projection', {
    id: 'detachProjection',
    title: 'Create a new depth-1 Projection Abstraction rooted at the selected node',
  });
  detachButton.disabled = true;

  leftButton = SDOM.button('←', { id: 'hierarchyLeft', title: 'Use previous sibling as Projection root' });
  upButton = SDOM.button('↑', { id: 'hierarchyUp', title: 'Use child as Projection root' });
  downButton = SDOM.button('↓', { id: 'hierarchyDown', title: 'Use parent as Projection root' });
  rightButton = SDOM.button('→', { id: 'hierarchyRight', title: 'Use next sibling as Projection root' });
  leftButton.disabled = true;
  upButton.disabled = true;
  downButton.disabled = true;
  rightButton.disabled = true;

  const wrapper = SDOM.h('span', {
    id: 'activeHierarchyControl',
    title: 'Projection Abstraction controls: hierarchy, root, depth, dimensionality and representation.',
  }, [
    SDOM.h('label', {}, ['Hierarchy ', selector]),
    sourceLabel,
    SDOM.h('label', {}, [' · Dim ', dimensionalitySelector]),
    SDOM.h('label', {}, [' · View ', viewSelector]),
    SDOM.h('label', {}, [' · Depth ', depthSelector]),
    detachButton,
    leftButton,
    upButton,
    downButton,
    rightButton,
  ]);
  toolbar.appendChild(wrapper);

  selector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    workspaceSources().setProjectionHierarchy(item.instance.id, selector.value);
    observedSignature = '';
    status(`Projection hierarchy · ${selector.value}`);
  };
  dimensionalitySelector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    workspaceSources().setProjectionDimensionality(item.instance.id, dimensionalitySelector.value);
    observedSignature = '';
    status(`Projection dimensionality · ${dimensionalitySelector.value.toUpperCase()}`);
  };
  viewSelector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    workspaceSources().setProjectionViewMode(item.instance.id, viewSelector.value);
    observedSignature = '';
    status(`Projection view · ${viewSelector.options[viewSelector.selectedIndex]?.text || viewSelector.value}`);
  };
  depthSelector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    const value = depthSelector.value === 'all' ? null : Number(depthSelector.value);
    workspaceSources().setProjectionDepth(item.instance.id, value);
    observedSignature = '';
    status(`Projection depth · ${depthSelector.value}`);
  };
  detachButton.onclick = () => {
    const item = activeSourceModel();
    if (!item?.node) return;
    workspaceSources().detachProjectionFromNode(item.node);
    observedSignature = '';
  };

  leftButton.onclick = () => navigate('left');
  upButton.onclick = () => navigate('up');
  downButton.onclick = () => navigate('down');
  rightButton.onclick = () => navigate('right');

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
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

function refreshSelector() {
  if (!selector) return;
  const item = activeSourceModel();
  const signature = signatureFor(item);
  if (signature === observedSignature) return;
  observedSignature = signature;

  if (!item) {
    selector.disabled = true;
    selector.replaceChildren(SDOM.option('', 'No Projection'));
    dimensionalitySelector.disabled = true;
    viewSelector.disabled = true;
    depthSelector.disabled = true;
    detachButton.disabled = true;
    sourceLabel.textContent = '';
    updateNavigationButtons(null);
    return;
  }

  const defs = hierarchyDefinitions(item.model);
  selector.replaceChildren(...defs.map(def => SDOM.option(def.hierarchy_id, def.label)));
  ensureOption(selector, item.instance.hierarchy_id);
  selector.value = item.instance.hierarchy_id;
  selector.disabled = defs.length <= 1;

  dimensionalitySelector.replaceChildren(...dimensionalityOptions());
  ensureOption(dimensionalitySelector, item.instance.dimensionality || '3d');
  dimensionalitySelector.value = item.instance.dimensionality || '3d';
  dimensionalitySelector.disabled = false;

  viewSelector.replaceChildren(...viewModeOptions());
  ensureOption(viewSelector, item.instance.view_mode || 'semantic_space');
  viewSelector.value = item.instance.view_mode || 'semantic_space';
  viewSelector.disabled = false;

  const depthValue = item.instance.depth === null ? 'all' : String(item.instance.depth);
  ensureOption(depthSelector, depthValue);
  depthSelector.value = depthValue;
  depthSelector.disabled = false;
  detachButton.disabled = !item.node;

  const sourceName = item.source?.name || item.instance.source_id;
  sourceLabel.textContent = ` · ${sourceName} · ${item.instance.detached ? 'detached' : 'primary'}`;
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
});