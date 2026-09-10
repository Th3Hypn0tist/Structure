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
function canonicalIdentity(context) {
  const node = context?.node;
  if (!node || node.semantic_status !== 'canonical') return null;
  return node.canonical_ref || node.canonical_binding_ref || node.entity_id || null;
}
function selectionDescriptor() {
  const selected = state.selectedProjectionIds;
  if (!selected?.size) return null;
  if (selected.size !== 1 || !state.activeProjectionId) return { kind: 'multiple', count: selected.size };
  const context = WorkspaceSources.projectionContextForRenderId(state.activeProjectionId);
  if (!context?.node || !context?.instance) return null;
  const entityRef = canonicalIdentity(context);
  if (!entityRef) {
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
function jsonTextarea(value) {
  const textarea = document.createElement('textarea');
  textarea.className = 'cw-canonical-json';
  textarea.spellcheck = false;
  textarea.rows = 8;
  textarea.value = JSON.stringify(value, null, 2);
  return textarea;
}
function propertyEditor(property) {
  const typeInput = SDOM.input({ type: 'text', value: property.property_type_ref || '' });
  const rulesetInput = SDOM.input({ type: 'text', value: property.ruleset_ref || '' });
  const valueInput = jsonTextarea(property.value ?? {});
  const root = SDOM.h('section', { className: 'cw-property-authoring-row', dataset: { propertyId: property.id } }, [
    SDOM.h('div', { className: 'cw-property-authoring-heading' }, [
      SDOM.h('strong', { text: property.name || property.id }),
      SDOM.h('code', { text: property.id }),
    ]),
    SDOM.field('Property type', typeInput),
    SDOM.field('Ruleset', rulesetInput),
    SDOM.field('Value', valueInput),
  ]);
  return { property, root, typeInput, rulesetInput, valueInput };
}
function mutationSet(targetRef, path, value) {
  return { target_ref: targetRef, op: 'set', path, value };
}
function sameJson(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
function collectMutations(entity, controls) {
  const mutations = [];
  const name = controls.nameInput.value.trim();
  if (!name) throw new Error('CW Entity name is required');
  if (name !== entity.name) mutations.push(mutationSet(entity.id, ['name'], name));

  const typeText = controls.typeInput.value.trim();
  const entityType = typeText || null;
  if (entityType !== (entity.entity_type_ref ?? null)) {
    mutations.push(mutationSet(entity.id, ['entity_type_ref'], entityType));
  }

  for (const row of controls.properties) {
    const property = row.property;
    const propertyType = row.typeInput.value.trim();
    const rulesetRef = row.rulesetInput.value.trim();
    if (!propertyType) throw new Error(`${property.id}: Property type is required`);
    if (!rulesetRef) throw new Error(`${property.id}: Ruleset is required`);
    if (propertyType !== property.property_type_ref) {
      mutations.push(mutationSet(property.id, ['property_type_ref'], propertyType));
    }
    if (rulesetRef !== property.ruleset_ref) {
      mutations.push(mutationSet(property.id, ['ruleset_ref'], rulesetRef));
    }
    let value;
    try {
      value = JSON.parse(row.valueInput.value);
    } catch (error) {
      throw new Error(`${property.id}: Value is not valid JSON (${error.message})`);
    }
    if (!sameJson(value, property.value)) mutations.push(mutationSet(property.id, ['value'], value));
  }
  return mutations;
}
async function fetchEntity(descriptor) {
  return fetchJson('/api/cw/entity', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: descriptor.source_id, entity_ref: descriptor.entity_ref }),
  });
}
async function applyCanonicalChanges(entity, descriptor, controls, apply) {
  let mutations;
  try {
    mutations = collectMutations(entity, controls);
  } catch (error) {
    status(`CW edit rejected: ${error.message}`);
    return;
  }
  if (!mutations.length) {
    status('CW Entity unchanged');
    return;
  }
  apply.disabled = true;
  try {
    const payload = await fetchJson('/api/cw/mutate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source_id, mutations }),
    });
    WorkspaceSources.projections.set(descriptor.source_id, payload.projection);
    StructureRenderBatch.invalidate(`cw_mutated:${descriptor.entity_ref}`);
    const refreshed = await fetchEntity(descriptor);
    renderEntity(refreshed.entity, descriptor);
    status(`CW accepted: ${mutations.length} canonical change${mutations.length === 1 ? '' : 's'}`);
  } catch (error) {
    reportStructureError(error, { type: 'cw_edit', source_id: descriptor.source_id, entity_ref: descriptor.entity_ref });
    status(`CW edit rejected: ${error.message}`);
  } finally {
    apply.disabled = false;
  }
}
function renderEntity(entity, descriptor) {
  showPanel();
  current = { entity, descriptor };
  const nameInput = SDOM.input({ type: 'text', value: entity.name || '' });
  const typeInput = SDOM.input({ type: 'text', value: entity.entity_type_ref || '', placeholder: 'null / unresolved' });
  const properties = (entity.properties || []).map(propertyEditor);
  const apply = SDOM.button('Apply canonical changes');
  const controls = { nameInput, typeInput, properties };
  apply.onclick = () => applyCanonicalChanges(entity, descriptor, controls, apply);

  const children = [
    SDOM.h('div', { className: 'entity-id-row' }, ['ID ', SDOM.h('code', { text: descriptor.entity_ref })]),
    SDOM.field('Name', nameInput),
    SDOM.field('Entity type', typeInput),
    SDOM.h('div', {}, ['Status ', SDOM.h('code', { text: entity.status || 'unresolved' })]),
    SDOM.h('div', { className: 'muted', text: `${(entity.properties || []).length} Properties · ${propertySummary(entity)}` }),
    ...properties.map(item => item.root),
    apply,
    SDOM.h('small', { className: 'muted', text: 'One Apply is one transaction. Structure edits a CW artifact candidate, validates the complete candidate, rebuilds its projections, and accepts it only if the candidate remains valid. Canonical IDs are not editable.' }),
  ];
  replaceBody(children);
}
async function loadCanonicalSelection(descriptor) {
  const serial = ++loadSerial;
  showPanel();
  replaceBody([SDOM.h('div', { className: 'muted', text: `Loading ${descriptor.entity_ref}…` })]);
  try {
    const payload = await fetchEntity(descriptor);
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
