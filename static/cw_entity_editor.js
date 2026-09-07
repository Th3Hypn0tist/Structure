// Canonical CW Entity editing host. Projection state is never mutated as semantic authority.
import {
  SDOM, $, state, status, fetchJson, maybeService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { WorkspaceSources } from './cw_sources.js';
import { reportStructureError } from './ui_shell.js';

let observedSelectionKey = null;
let loadSerial = 0;
let current = null;

const panel = SDOM.h('section', { id: 'cwEntityEditor', className: 'entity-info-section', hidden: true }, [
  SDOM.h('button', { className: 'entity-info-heading', text: 'CW Entity', attrs: { 'aria-expanded': 'true' } }),
  SDOM.h('div', { id: 'cwEntityEditorBody', className: 'entity-info-body' }),
]);
$('#entityEditor').appendChild(panel);

function workspaceEditorElements() {
  return { empty: $('#entityEditorEmpty'), fields: $('#entityEditorFields') };
}
function showPanel() {
  const { empty, fields } = workspaceEditorElements();
  empty.hidden = true;
  fields.hidden = true;
  panel.hidden = false;
}
function hidePanel() {
  panel.hidden = true;
  maybeService('entityEditor', 'render');
}
function replaceBody(children) { SDOM.replace($('#cwEntityEditorBody'), children); }
function propertySummary(entity) {
  const counts = new Map();
  for (const property of entity.properties || []) {
    const type = property?.property_type_ref || 'unknown';
    counts.set(type, (counts.get(type) || 0) + 1);
  }
  return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([type, count]) => `${type}: ${count}`).join(' · ') || 'no Properties';
}
function selectionDescriptor() {
  const selected = state.selectedProjectionIds;
  if (!selected?.size) return null;
  if (selected.size !== 1 || !state.activeProjectionId) return { kind: 'multiple', count: selected.size };
  const context = WorkspaceSources.projectionContextForRenderId(state.activeProjectionId);
  if (!context?.node || !context?.instance) return null;
  const entityRef = WorkspaceSources.exactEntityIdentity(context.node);
  if (!entityRef || !String(entityRef).startsWith('#FILE:')) {
    return { kind: 'derived', label: context.node.label || context.node.structural_ref || context.node.projection_id };
  }
  return {
    kind: 'canonical',
    render_id: state.activeProjectionId,
    source_id: context.instance.source_id,
    entity_ref: entityRef,
  };
}
function selectionKey(descriptor) {
  if (!descriptor) return '';
  if (descriptor.kind === 'canonical') return `${descriptor.source_id}::${descriptor.entity_ref}`;
  return `${descriptor.kind}:${descriptor.count || descriptor.label || ''}`;
}
function renderNonCanonical(descriptor) {
  showPanel();
  current = null;
  const text = descriptor.kind === 'multiple'
    ? `${descriptor.count} CW projection nodes selected. Select one canonical Entity to edit.`
    : `Derived topology node ${descriptor.label || ''} has no independent canonical Entity to edit.`;
  replaceBody([SDOM.h('div', { className: 'muted', text })]);
}
function renderEntity(entity, descriptor) {
  showPanel();
  current = { entity, descriptor };
  const nameInput = SDOM.input({ type: 'text', value: entity.name || '' });
  const apply = SDOM.button('Apply name');
  apply.onclick = async () => {
    const name = nameInput.value.trim();
    if (!name) { status('CW Entity name is required'); return; }
    apply.disabled = true;
    try {
      const payload = await fetchJson('/api/cw/entity/rename', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ source_id: descriptor.source_id, entity_ref: descriptor.entity_ref, name }),
      });
      WorkspaceSources.projections.set(descriptor.source_id, payload.projection);
      current = { entity: payload.entity, descriptor };
      StructureRenderBatch.invalidate(`cw_entity_renamed:${descriptor.entity_ref}`);
      renderEntity(payload.entity, descriptor);
      status(`CW updated: ${descriptor.entity_ref}`);
    } catch (error) {
      reportStructureError(error, { type: 'cw_edit', source_id: descriptor.source_id, entity_ref: descriptor.entity_ref });
      status(`CW edit rejected: ${error.message}`);
    } finally {
      apply.disabled = false;
    }
  };
  replaceBody([
    SDOM.h('div', { className: 'entity-id-row' }, ['ID ', SDOM.h('code', { text: descriptor.entity_ref })]),
    SDOM.field('Name', nameInput),
    SDOM.h('div', {}, ['Type ', SDOM.h('code', { text: entity.entity_type_ref || 'unresolved' })]),
    SDOM.h('div', {}, ['Status ', SDOM.h('code', { text: entity.status || 'unresolved' })]),
    SDOM.h('div', { className: 'muted', text: `${(entity.properties || []).length} Properties · ${propertySummary(entity)}` }),
    apply,
    SDOM.h('small', { className: 'muted', text: 'Edits the mounted CW artifact. The candidate is accepted only after the shared CW ingress validates and rebuilds the projection.' }),
  ]);
}
async function loadCanonicalSelection(descriptor) {
  const serial = ++loadSerial;
  showPanel();
  replaceBody([SDOM.h('div', { className: 'muted', text: `Loading ${descriptor.entity_ref}…` })]);
  try {
    const payload = await fetchJson('/api/cw/entity', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source_id, entity_ref: descriptor.entity_ref }),
    });
    if (serial !== loadSerial || selectionKey(selectionDescriptor()) !== selectionKey(descriptor)) return;
    renderEntity(payload.entity, descriptor);
  } catch (error) {
    if (serial !== loadSerial) return;
    reportStructureError(error, { type: 'cw_edit_load', source_id: descriptor.source_id, entity_ref: descriptor.entity_ref });
    showPanel();
    replaceBody([SDOM.h('div', { className: 'muted', text: `CW Entity unavailable: ${error.message}` })]);
  }
}
function observeSelection() {
  const descriptor = selectionDescriptor();
  const key = selectionKey(descriptor);
  if (key === observedSelectionKey) return;
  observedSelectionKey = key;
  loadSerial += 1;
  if (!descriptor) { current = null; hidePanel(); return; }
  if (descriptor.kind !== 'canonical') { renderNonCanonical(descriptor); return; }
  loadCanonicalSelection(descriptor);
}

StructureRenderPipeline.addBeforeFrame('cw-entity-editor-selection', observeSelection, -80);

export const CWEntityEditor = Object.freeze({ selectionDescriptor, observeSelection });
