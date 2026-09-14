// CW-native canonical authoring controls.
// Workspace remains projection/session state only; every operation targets the mounted CW package.
import { SDOM, $, state, status, fetchJson, assertWorkspace } from './structure_runtime.js';
import { WorkspaceSources } from './cw_sources.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { reportStructureError } from './ui_shell.js';

function sourceDescriptor(sourceId) {
  return assertWorkspace().sources.find(source => source.id === sourceId) || null;
}

function activeContext() {
  return WorkspaceSources.activeProjectionContext();
}

function activeSource() {
  const context = activeContext();
  const sourceId = context?.instance?.source_id || null;
  if (!sourceId) throw new Error('Select a projected CW node first');
  const source = sourceDescriptor(sourceId);
  if (!source) throw new Error(`CW source not found: ${sourceId}`);
  if (source.read_only) throw new Error(`CW source is read-only: ${source.name || source.id}`);
  return source;
}

function activeCanonicalEntity() {
  const context = activeContext();
  const ref = context?.node?.canonical_ref || null;
  if (!context?.instance?.source_id || !ref) throw new Error('Select one canonical CW Entity first');
  const source = sourceDescriptor(context.instance.source_id);
  if (!source) throw new Error(`CW source not found: ${context.instance.source_id}`);
  if (source.read_only) throw new Error(`CW source is read-only: ${source.name || source.id}`);
  return { source, entity_ref: ref };
}

function replaceProjection(sourceId, payload, reason) {
  if (!payload?.projection) throw new Error('CW authoring response is missing projection');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  StructureRenderBatch.invalidate(reason);
}

function field(label, input) {
  return SDOM.h('label', { className: 'cw-authoring-field' }, [
    SDOM.h('span', { text: label }),
    input,
  ]);
}

function textInput(value = '', placeholder = '') {
  return SDOM.input({ type: 'text', value, placeholder });
}

function jsonInput(value = {}) {
  const input = document.createElement('textarea');
  input.rows = 10;
  input.spellcheck = false;
  input.value = JSON.stringify(value, null, 2);
  return input;
}

function dialog(title, body, onSubmit) {
  const element = document.createElement('dialog');
  element.className = 'cw-authoring-dialog';
  const form = SDOM.h('form', { attrs: { method: 'dialog' } }, [
    SDOM.h('h3', { text: title }),
    ...body,
  ]);
  const cancel = SDOM.button('Cancel', { type: 'button' });
  const submit = SDOM.button('Apply', { type: 'submit' });
  form.appendChild(SDOM.h('div', { className: 'cw-authoring-actions' }, [cancel, submit]));
  element.appendChild(form);
  document.body.appendChild(element);
  cancel.onclick = () => element.close('cancel');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      await onSubmit();
      element.close('ok');
    } catch (error) {
      reportStructureError(error, { type: 'cw_authoring' });
      status(`CW authoring rejected: ${error.message}`);
    } finally {
      submit.disabled = false;
    }
  });
  element.addEventListener('close', () => element.remove(), { once: true });
  element.showModal();
  return element;
}

function openCreateEntity() {
  let source;
  try { source = activeSource(); }
  catch (error) { status(error.message); return; }
  const id = textInput('', '#ABS:NewEntity');
  const name = textInput('', 'New Entity');
  const nodeType = textInput('ABS', 'ABS');
  const artifact = textInput('', 'optional, e.g. ABS/NewEntity.cw');
  dialog('Create CW Entity', [
    SDOM.h('div', { className: 'muted', text: source.name || source.id }),
    field('Canonical ID', id),
    field('Name', name),
    field('NodeType', nodeType),
    field('Artifact ref', artifact),
  ], async () => {
    const entityId = id.value.trim();
    const entityName = name.value.trim();
    const entityTypeRef = nodeType.value.trim();
    if (!entityId || !entityName || !entityTypeRef) throw new Error('ID, Name and NodeType are required');
    const payload = await fetchJson('/api/cw/entity/create', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        source_id: source.id,
        artifact_ref: artifact.value.trim() || null,
        entity: {
          id: entityId,
          name: entityName,
          entity_type_ref: entityTypeRef,
          status: 'unlocked',
          properties: [],
        },
      }),
    });
    replaceProjection(source.id, payload, `cw_entity_created:${entityId}`);
    WorkspaceSources.fitSourcesToView();
    status(`CW Entity created: ${entityId}`);
  });
}

async function fetchActiveEntity() {
  const descriptor = activeCanonicalEntity();
  const payload = await fetchJson('/api/cw/entity', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: descriptor.source.id, entity_ref: descriptor.entity_ref }),
  });
  return { ...descriptor, entity: payload.entity };
}

async function openCreateProperty() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); }
  catch (error) { status(error.message); return; }
  const id = textInput('', 'PROPERTY_ID');
  const type = textInput('data', 'data');
  const ruleset = textInput('RULESET_DATA', 'RULESET_DATA');
  const value = jsonInput({ value: null, properties: {} });
  dialog('Create CW Property', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref}` }),
    field('Property ID', id),
    field('Property type', type),
    field('Ruleset', ruleset),
    field('Value JSON', value),
  ], async () => {
    const propertyId = id.value.trim();
    const propertyTypeRef = type.value.trim();
    const rulesetRef = ruleset.value.trim();
    if (!propertyId || !propertyTypeRef || !rulesetRef) throw new Error('Property ID, type and Ruleset are required');
    let parsed;
    try { parsed = JSON.parse(value.value); }
    catch (error) { throw new Error(`invalid Property value JSON: ${error.message}`); }
    const payload = await fetchJson('/api/cw/property/create', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        source_id: descriptor.source.id,
        owner_entity_ref: descriptor.entity_ref,
        property: {
          id: propertyId,
          property_type_ref: propertyTypeRef,
          ruleset_ref: rulesetRef,
          status: 'unlocked',
          value: parsed,
        },
      }),
    });
    replaceProjection(descriptor.source.id, payload, `cw_property_created:${propertyId}`);
    status(`CW Property created: ${propertyId}`);
  });
}

async function openDeleteProperty() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); }
  catch (error) { status(error.message); return; }
  const properties = Array.isArray(descriptor.entity.properties) ? descriptor.entity.properties : [];
  if (!properties.length) { status(`${descriptor.entity_ref} has no Properties`); return; }
  const select = document.createElement('select');
  for (const property of properties) {
    const option = document.createElement('option');
    option.value = property.id;
    option.textContent = `${property.id} · ${property.property_type_ref || '?'}`;
    select.appendChild(option);
  }
  dialog('Delete CW Property', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref}` }),
    field('Property', select),
    SDOM.h('small', { className: 'muted', text: 'Deletion is accepted only if the complete CW package still validates. Dangling references are rejected transactionally.' }),
  ], async () => {
    const propertyRef = select.value;
    const payload = await fetchJson('/api/cw/property/delete', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source.id, property_ref: propertyRef }),
    });
    replaceProjection(descriptor.source.id, payload, `cw_property_deleted:${propertyRef}`);
    status(`CW Property deleted: ${propertyRef}`);
  });
}

function openDeleteEntity() {
  let descriptor;
  try { descriptor = activeCanonicalEntity(); }
  catch (error) { status(error.message); return; }
  dialog('Delete CW Entity', [
    SDOM.h('strong', { text: descriptor.entity_ref }),
    SDOM.h('small', { className: 'muted', text: 'Deletion is transactional. If another canonical Property still references this Entity, the package is rejected and remains unchanged.' }),
  ], async () => {
    const payload = await fetchJson('/api/cw/entity/delete', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source.id, entity_ref: descriptor.entity_ref }),
    });
    replaceProjection(descriptor.source.id, payload, `cw_entity_deleted:${descriptor.entity_ref}`);
    state.selectedProjectionIds.clear();
    state.activeProjectionId = null;
    state.activeProjectionInstanceId = null;
    status(`CW Entity deleted: ${descriptor.entity_ref}`);
  });
}

async function exportActiveSource() {
  let source;
  try { source = activeSource(); }
  catch (error) { status(error.message); return; }
  const response = await fetch('/api/cw/export', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: source.id, filename: `${source.name || 'CW'}.zip` }),
  });
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try { message = (await response.json()).error || message; } catch (_) { /* binary/error fallback */ }
    throw new Error(message);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${source.name || 'CW'}.zip`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
  status(`CW exported: ${source.name || source.id}`);
}

function installUi() {
  const toolbar = $('#toolbar');
  if (!toolbar || document.querySelector('#cwCreateEntity')) return;
  const createEntity = SDOM.button('+ Entity', { id: 'cwCreateEntity', title: 'Create canonical CW Entity in active source' });
  const createProperty = SDOM.button('+ Property', { id: 'cwCreateProperty', title: 'Create canonical CW Property in selected Entity' });
  const deleteProperty = SDOM.button('Delete Property', { id: 'cwDeleteProperty', title: 'Delete canonical CW Property from selected Entity' });
  const deleteEntity = SDOM.button('Delete Entity', { id: 'cwDeleteEntity', title: 'Delete selected canonical CW Entity' });
  const exportCw = SDOM.button('Export CW', { id: 'exportCw', title: 'Export active canonical CW package as ZIP' });
  toolbar.append(createEntity, createProperty, deleteProperty, deleteEntity, exportCw);
  createEntity.onclick = openCreateEntity;
  createProperty.onclick = () => openCreateProperty().catch(error => { reportStructureError(error, { type: 'cw_authoring' }); status(error.message); });
  deleteProperty.onclick = () => openDeleteProperty().catch(error => { reportStructureError(error, { type: 'cw_authoring' }); status(error.message); });
  deleteEntity.onclick = openDeleteEntity;
  exportCw.onclick = () => exportActiveSource().catch(error => { reportStructureError(error, { type: 'cw_export' }); status(`CW export failed: ${error.message}`); });
}

window.addEventListener('load', installUi, { once: true });

export const CWAuthoring = Object.freeze({
  activeSource,
  activeCanonicalEntity,
  openCreateEntity,
  openCreateProperty,
  openDeleteProperty,
  openDeleteEntity,
  exportActiveSource,
});
