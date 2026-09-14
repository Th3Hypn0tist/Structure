// Active Projection hierarchy/root navigation.
import {
  SDOM, $, status, assertWorkspace, state, service,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { RepositoryProjectionScene } from './repository_projection_scene.js';

let observedSignature = '';
let sourceLabel = null;
let hierarchySelect = null;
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
function hierarchyState(item) { return item ? workspaceSources().hierarchyState(item.instance) : null; }
function signatureFor(item) {
  if (!item) return '';
  const current = hierarchyState(item);
  return [item.instance.id, item.instance.hierarchy_ref, current?.root_ref || '', state.activeProjectionId || ''].join('|');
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
    const missing = { up: 'child', down: 'parent', left: 'previous sibling', right: 'next sibling' }[direction];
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
    upButton.disabled = true; downButton.disabled = true; leftButton.disabled = true; rightButton.disabled = true;
    return;
  }
  upButton.disabled = !navigationTarget(item, 'up');
  downButton.disabled = !navigationTarget(item, 'down');
  leftButton.disabled = !navigationTarget(item, 'left');
  rightButton.disabled = !navigationTarget(item, 'right');
}
function syncHierarchySelect(item) {
  if (!hierarchySelect) return;
  if (!item) { SDOM.replace(hierarchySelect, []); hierarchySelect.disabled = true; return; }
  const definitions = hierarchyDefinitions(item.model);
  SDOM.replace(hierarchySelect, definitions.map(definition => SDOM.option(definition.hierarchy_id, definition.label || definition.hierarchy_id)));
  hierarchySelect.value = item.instance.hierarchy_ref;
  hierarchySelect.disabled = definitions.length <= 1;
}
function installUi() {
  if (sourceLabel) return;
  const toolbar = $('#toolbar');
  sourceLabel = SDOM.h('span', { id: 'activeHierarchySource', className: 'muted', text: '', title: 'Active Projection instance' });
  hierarchySelect = SDOM.select({ id: 'activeHierarchySelect', title: 'Projection hierarchy' });
  leftButton = SDOM.button('←', { id: 'hierarchyLeft', title: 'Use previous sibling as Projection root' });
  upButton = SDOM.button('↑', { id: 'hierarchyUp', title: 'Use child as Projection root' });
  downButton = SDOM.button('↓', { id: 'hierarchyDown', title: 'Use parent as Projection root' });
  rightButton = SDOM.button('→', { id: 'hierarchyRight', title: 'Use next sibling as Projection root' });
  const wrapper = SDOM.h('span', { id: 'activeHierarchyControl', title: 'Projection hierarchy and root navigation' }, [sourceLabel, hierarchySelect, leftButton, upButton, downButton, rightButton]);
  toolbar.appendChild(wrapper);
  hierarchySelect.onchange = () => {
    const item = activeSourceModel(); if (!item) return;
    workspaceSources().setProjectionHierarchy(item.instance.id, hierarchySelect.value);
    observedSignature = '';
    status(`Projection hierarchy · ${hierarchySelect.value}`);
  };
  leftButton.onclick = () => navigate('left');
  upButton.onclick = () => navigate('up');
  downButton.onclick = () => navigate('down');
  rightButton.onclick = () => navigate('right');
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[event.key];
    if (!direction || !activeSourceModel()) return;
    event.preventDefault();
    navigate(direction);
  });
  refreshSelector();
}
function refreshSelector() {
  if (!sourceLabel) return;
  const item = activeSourceModel();
  const signature = signatureFor(item);
  if (signature === observedSignature) return;
  observedSignature = signature;
  if (!item) {
    sourceLabel.textContent = '';
    syncHierarchySelect(null);
    updateNavigationButtons(null);
    return;
  }
  const sourceName = item.source?.name || item.instance.source_id;
  sourceLabel.textContent = `${sourceName} · ${item.instance.id}`;
  syncHierarchySelect(item);
  updateNavigationButtons(item);
}

window.addEventListener('load', installUi, { once: true });
StructureRenderPipeline.addBeforeFrame('hierarchy-selector-refresh', refreshSelector, -80);

export const HierarchySelector = Object.freeze({ hierarchyDefinitions, activeSourceModel, refreshSelector, navigate, navigationTarget });
