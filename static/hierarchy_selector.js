// Selectable hierarchy projection over mounted source models.
import {
  SDOM, $, status, assertWorkspace, state, service,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';

let observedSignature = '';
let selector = null;
let sourceLabel = null;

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
  return [
    item.source.id,
    item.model.active_hierarchy_id || '',
    ...defs.map(def => `${def.hierarchy_id}:${def.label}`),
  ].join('|');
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
  const wrapper = SDOM.h('label', {
    id: 'activeHierarchyControl',
    title: 'Hierarchy changes grouping and visual parentage only; canonical semantics remain unchanged.',
  }, ['Hierarchy ', selector, sourceLabel]);
  toolbar.appendChild(wrapper);

  selector.onchange = () => {
    const item = activeSourceModel();
    if (!item) return;
    const hierarchyId = selector.value;
    const available = new Set(hierarchyDefinitions(item.model).map(def => def.hierarchy_id));
    if (!available.has(hierarchyId)) throw new Error(`hierarchy is not available for ${item.source.id}: ${hierarchyId}`);
    item.model.active_hierarchy_id = hierarchyId;
    StructureRenderBatch.invalidate(`hierarchy_changed:${item.source.id}:${hierarchyId}`);
    observedSignature = '';
    status(`hierarchy · ${item.source.name || item.source.id} · ${hierarchyId}`);
  };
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
    sourceLabel.textContent = '';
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
}

window.addEventListener('load', installUi, { once: true });
StructureRenderPipeline.addBeforeFrame('hierarchy-selector-refresh', refreshSelector, -80);

export const HierarchySelector = Object.freeze({
  hierarchyDefinitions,
  activeSourceModel,
  refreshSelector,
});
