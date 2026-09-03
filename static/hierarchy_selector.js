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
let upButton = null;
let downButton = null;

function hierarchyDefinitions(model) {
  const declared = Array.isArray(model?.available_hierarchies) && model.available_hierarchies.length
    ? model.available_hierarchies
    : model?.hierarchies;
  if (!Array.isArray(declared)) return [];
  return declared
    .filter(item => item && typeof item.hierarchy_id === 'string' && item.hierarchy_id)
    .map(item => ({
      hierarchy_id: item.hierarchy_id,
      label: item.label || item.hierarchy_id,
      kind: item.kind || null,
      default: Boolean(item.default),
    }));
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
    item.model.active_hierarchy_id || '',
    view?.start_level ?? '',
    view?.level_count ?? 'all',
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
  RepositoryProjectionScene.ensureProjectionVisible(model, projectionId);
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
    status(`hierarchy · no ${direction === 'up' ? 'child' : 'parent'} from current selection`);
    return false;
  }
  return selectProjection(item.model, target);
}

function updateNavigationButtons(item) {
  if (!upButton || !downButton) return;
  if (!item) {
    upButton.disabled = true;
    downButton.disabled = true;
    return;
  }
  let current = state.activeProjectionId;
  if (!current || !item.model.nodes.some(node => node?.projection_id === current)) current = RepositoryProjectionScene.defaultHierarchyAnchor(item.model);
  if (!current) {
    upButton.disabled = true;
    downButton.disabled = true;
    return;
  }
  const index = RepositoryProjectionScene.hierarchyIndex(item.model);
  const node = item.model.nodes.find(candidate => candidate?.projection_id === current);
  const ref = node?.canonical_ref || node?.structural_ref || null;
  const membership = ref ? index?.membershipByRef.get(ref) : null;
  upButton.disabled = !(ref && (index?.childrenByParent.get(ref) || []).length);
  downButton.disabled = !(membership?.parent_ref);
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
    title: 'Number of hierarchy levels shown at once',
    disabled: true,
  });
  levelSelector.replaceChildren(
    ...[1, 2, 3, 4, 5, 6, 8].map(value => SDOM.option(String(value), String(value))),
    SDOM.option('all', 'All'),
  );
  upButton = SDOM.button('↑', { id: 'hierarchyUp', title: 'Move selection one level up into the hierarchy' });
  downButton = SDOM.button('↓', { id: 'hierarchyDown', title: 'Move selection one level down toward the hierarchy root' });
  upButton.disabled = true;
  downButton.disabled = true;

  const wrapper = SDOM.h('span', {
    id: 'activeHierarchyControl',
    title: 'Hierarchy changes grouping, placement and navigation only; canonical semantics remain unchanged.',
  }, [
    SDOM.h('label', {}, ['Hierarchy ', selector]),
    sourceLabel,
    SDOM.h('label', {}, [' · Levels ', levelSelector]),
    upButton,
    downButton,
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
    if (state.activeProjectionId) RepositoryProjectionScene.ensureProjectionVisible(item.model, state.activeProjectionId);
    StructureRenderBatch.invalidate(`hierarchy_levels:${item.source.id}:${levelSelector.value}`);
    observedSignature = '';
    status(`hierarchy levels · ${levelSelector.value}`);
  };
  upButton.onclick = () => navigate('up');
  downButton.onclick = () => navigate('down');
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
    selector.replaceChildren(SDOM.option('', 'No hierarchy'));
    levelSelector.disabled = true;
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
  const levelValue = view.level_count === null ? 'all' : String(view.level_count);
  if (![...levelSelector.options].some(option => option.value === levelValue)) {
    levelSelector.appendChild(SDOM.option(levelValue, levelValue));
  }
  levelSelector.value = levelValue;
  levelSelector.disabled = false;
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
