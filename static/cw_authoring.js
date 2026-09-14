// CW-native canonical authoring controls.
// Workspace remains projection/session state only; all authoring capabilities are derived from mounted CW Format + Model.
import { SDOM, $, state, status, fetchJson, assertWorkspace } from './structure_runtime.js';
import { WorkspaceSources } from './cw_sources.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { reportStructureError } from './ui_shell.js';

function sourceDescriptor(sourceId) {
  return assertWorkspace().sources.find(source => source.id === sourceId) || null;
}
function activeContext() { return WorkspaceSources.activeProjectionContext(); }
function authoringContext() {
  const context = activeContext();
  const sourceId = context?.instance?.source_id || null;
  if (!sourceId) throw new Error('Select a projected CW node first');
  const source = sourceDescriptor(sourceId);
  if (!source) throw new Error(`CW source not found: ${sourceId}`);
  if (source.read_only) throw new Error(`CW source is read-only: ${source.name || source.id}`);
  const catalog = context?.model?.authoring_catalog;
  if (!catalog || typeof catalog !== 'object') throw new Error('Mounted CW projection has no package-derived authoring catalog');
  return { context, source, catalog };
}
function activeSource() { return authoringContext().source; }
function activeCanonicalEntity() {
  const current = authoringContext();
  const ref = current.context?.node?.canonical_ref || null;
  if (!ref) throw new Error('Select one canonical CW Entity first');
  return { ...current, entity_ref: ref };
}
function replaceProjection(sourceId, payload, reason) {
  if (!payload?.projection) throw new Error('CW authoring response is missing projection');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  StructureRenderBatch.invalidate(reason);
}
function field(label, input) {
  return SDOM.h('label', { className: 'cw-authoring-field' }, [SDOM.h('span', { text: label }), input]);
}
function textInput(value = '', placeholder = '') { return SDOM.input({ type: 'text', value, placeholder }); }
function jsonInput(value = {}) {
  const input = document.createElement('textarea');
  input.rows = 10;
  input.spellcheck = false;
  input.value = JSON.stringify(value, null, 2);
  return input;
}
function selectInput(items, valueFor = item => item, labelFor = item => String(item)) {
  const select = document.createElement('select');
  for (const item of items) {
    const option = document.createElement('option');
    option.value = valueFor(item);
    option.textContent = labelFor(item);
    select.appendChild(option);
  }
  return select;
}
function readonlyValue(value) {
  const input = textInput(value);
  input.readOnly = true;
  return input;
}
function parseJsonObject(input, label) {
  let parsed;
  try { parsed = JSON.parse(input.value); }
  catch (error) { throw new Error(`invalid ${label} JSON: ${error.message}`); }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error(`${label} JSON must be an object`);
  return parsed;
}
function uniqueRuleset(catalog, propertyType) {
  const matches = (catalog.property_rulesets || []).filter(rule => rule.property_type_ref === propertyType);
  if (matches.length !== 1) throw new Error(`Package Format must expose exactly one ${propertyType} Property Ruleset; found ${matches.length}`);
  return matches[0];
}
function canonicalRefOptions(catalog) {
  const refs = [];
  for (const entity of catalog.entities || []) refs.push({ ref: entity.ref, label: `${entity.ref} · Entity` });
  for (const prop of catalog.properties || []) refs.push({ ref: prop.ref, label: `${prop.ref} · ${prop.property_type_ref || 'Property'}` });
  return refs.sort((a, b) => a.ref.localeCompare(b.ref));
}
function dialog(title, body, onSubmit) {
  const element = document.createElement('dialog');
  element.className = 'cw-authoring-dialog';
  const form = SDOM.h('form', { attrs: { method: 'dialog' } }, [SDOM.h('h3', { text: title }), ...body]);
  const cancel = SDOM.button('Cancel', { type: 'button' });
  const submit = SDOM.button('Apply', { type: 'submit' });
  form.appendChild(SDOM.h('div', { className: 'cw-authoring-actions' }, [cancel, submit]));
  element.appendChild(form);
  document.body.appendChild(element);
  cancel.onclick = () => element.close('cancel');
  form.addEventListener('submit', async event => {
    event.preventDefault(); submit.disabled = true;
    try { await onSubmit(); element.close('ok'); }
    catch (error) { reportStructureError(error, { type: 'cw_authoring' }); status(`CW authoring rejected: ${error.message}`); }
    finally { submit.disabled = false; }
  });
  element.addEventListener('close', () => element.remove(), { once: true });
  element.showModal();
  return element;
}

function openCreateEntity() {
  let current;
  try { current = authoringContext(); } catch (error) { status(error.message); return; }
  const nodeTypes = current.catalog.node_types || [];
  if (!nodeTypes.length) { status('Package Format exposes no NodeTypes'); return; }
  const id = textInput('', '#ABS:NewEntity');
  const name = textInput('', 'New Entity');
  const nodeType = selectInput(nodeTypes);
  const artifact = textInput('', 'optional, e.g. ABS/NewEntity.cw');
  dialog('Create CW Entity', [
    SDOM.h('div', { className: 'muted', text: current.source.name || current.source.id }),
    field('Canonical ID', id), field('Name', name), field('NodeType', nodeType), field('Artifact ref', artifact),
  ], async () => {
    const entityId = id.value.trim(); const entityName = name.value.trim(); const entityTypeRef = nodeType.value;
    if (!entityId || !entityName || !entityTypeRef) throw new Error('ID, Name and NodeType are required');
    const payload = await fetchJson('/api/cw/entity/create', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: current.source.id, artifact_ref: artifact.value.trim() || null, entity: {
        id: entityId, name: entityName, entity_type_ref: entityTypeRef, status: 'unlocked', properties: [],
      } }),
    });
    replaceProjection(current.source.id, payload, `cw_entity_created:${entityId}`);
    WorkspaceSources.fitSourcesToView(); status(`CW Entity created: ${entityId}`);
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
async function createProperty(descriptor, property, reason) {
  const payload = await fetchJson('/api/cw/property/create', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: descriptor.source.id, owner_entity_ref: descriptor.entity_ref, property }),
  });
  replaceProjection(descriptor.source.id, payload, reason);
  return payload;
}
async function openCreateProperty() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  const rules = descriptor.catalog.property_rulesets || [];
  if (!rules.length) { status('Package Format exposes no Property Rulesets'); return; }
  const id = textInput('', 'PROPERTY_ID');
  const ruleset = selectInput(rules, rule => rule.id, rule => `${rule.id} · ${rule.property_type_ref}`);
  const type = readonlyValue(rules[0].property_type_ref);
  const value = jsonInput({ properties: {} });
  ruleset.onchange = () => { type.value = rules.find(rule => rule.id === ruleset.value)?.property_type_ref || ''; };
  dialog('Create CW Property', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref}` }),
    field('Property ID', id), field('Ruleset', ruleset), field('Property type', type), field('Value JSON', value),
  ], async () => {
    const rule = rules.find(item => item.id === ruleset.value);
    if (!rule) throw new Error('Selected Ruleset does not resolve in package authoring catalog');
    const propertyId = id.value.trim(); if (!propertyId) throw new Error('Property ID is required');
    await createProperty(descriptor, {
      id: propertyId, property_type_ref: rule.property_type_ref, ruleset_ref: rule.id, status: 'unlocked', value: parseJsonObject(value, 'Property value'),
    }, `cw_property_created:${propertyId}`);
    status(`CW Property created: ${propertyId}`);
  });
}
async function openCreateEvent() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  let rule;
  try { rule = uniqueRuleset(descriptor.catalog, 'event'); } catch (error) { status(error.message); return; }
  const id = textInput('', 'EVENT_NAME');
  const eventType = textInput('', 'event_type');
  dialog('Create CW Event', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref} · ${rule.id}` }),
    field('Event Property ID', id), field('event_type_ref', eventType),
  ], async () => {
    const propertyId = id.value.trim(); const eventTypeRef = eventType.value.trim();
    if (!propertyId || !eventTypeRef) throw new Error('Event Property ID and event_type_ref are required');
    await createProperty(descriptor, {
      id: propertyId, property_type_ref: 'event', ruleset_ref: rule.id, status: 'unlocked', value: { event_type_ref: eventTypeRef, properties: {} },
    }, `cw_event_created:${propertyId}`);
    status(`CW Event created: ${propertyId}`);
  });
}
async function openCreateLink() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  const rules = descriptor.catalog.link_rulesets || [];
  const refs = canonicalRefOptions(descriptor.catalog);
  if (!rules.length) { status('Package Format exposes no Link Rulesets'); return; }
  if (!refs.length) { status('Mounted Model exposes no canonical Link endpoints'); return; }
  const id = textInput('', 'LINK_NAME');
  const ruleset = selectInput(rules, rule => rule.id, rule => `${rule.link_type_ref || '?'} · ${rule.id}`);
  const linkType = readonlyValue(rules[0].link_type_ref || '');
  const parent = selectInput(refs, item => item.ref, item => item.label);
  const child = selectInput(refs, item => item.ref, item => item.label);
  const extra = jsonInput({});
  ruleset.onchange = () => { linkType.value = rules.find(rule => rule.id === ruleset.value)?.link_type_ref || ''; };
  dialog('Create CW Link', [
    SDOM.h('div', { className: 'muted', text: `Declarer/owner: ${descriptor.entity_ref}` }),
    field('Link Property ID', id), field('Link Ruleset', ruleset), field('link_type_ref', linkType),
    field('parent_ref', parent), field('child_ref', child),
    field('Additional value fields JSON', extra),
    SDOM.h('small', { className: 'muted', text: 'Ruleset-specific fields such as condition_mode, selector_ref or required_link_ref belong in Additional value fields. Package DR validates them transactionally.' }),
  ], async () => {
    const rule = rules.find(item => item.id === ruleset.value);
    if (!rule?.link_type_ref) throw new Error('Selected Link Ruleset has no link_type_ref');
    const propertyId = id.value.trim(); if (!propertyId) throw new Error('Link Property ID is required');
    const additional = parseJsonObject(extra, 'Additional Link value fields');
    for (const reserved of ['link_type_ref', 'parent_ref', 'child_ref', 'properties']) {
      if (reserved in additional) throw new Error(`Additional Link value must not override ${reserved}`);
    }
    await createProperty(descriptor, {
      id: propertyId, property_type_ref: 'link', ruleset_ref: rule.id, status: 'unlocked', value: {
        link_type_ref: rule.link_type_ref, parent_ref: parent.value, child_ref: child.value, ...additional, properties: {},
      },
    }, `cw_link_created:${propertyId}`);
    status(`CW Link created: ${propertyId}`);
  });
}
async function openDeleteProperty() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  const properties = Array.isArray(descriptor.entity.properties) ? descriptor.entity.properties : [];
  if (!properties.length) { status(`${descriptor.entity_ref} has no Properties`); return; }
  const select = selectInput(properties, property => property.id, property => `${property.id} · ${property.property_type_ref || '?'}`);
  dialog('Delete CW Property', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref}` }), field('Property', select),
    SDOM.h('small', { className: 'muted', text: 'Deletion is accepted only if the complete CW package still validates. Dangling references are rejected transactionally.' }),
  ], async () => {
    const propertyRef = select.value;
    const payload = await fetchJson('/api/cw/property/delete', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source.id, property_ref: propertyRef }),
    });
    replaceProjection(descriptor.source.id, payload, `cw_property_deleted:${propertyRef}`); status(`CW Property deleted: ${propertyRef}`);
  });
}
function openDeleteEntity() {
  let descriptor;
  try { descriptor = activeCanonicalEntity(); } catch (error) { status(error.message); return; }
  dialog('Delete CW Entity', [
    SDOM.h('strong', { text: descriptor.entity_ref }),
    SDOM.h('small', { className: 'muted', text: 'Deletion is transactional. If another canonical Property still references this Entity, the package is rejected and remains unchanged.' }),
  ], async () => {
    const payload = await fetchJson('/api/cw/entity/delete', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source.id, entity_ref: descriptor.entity_ref }),
    });
    replaceProjection(descriptor.source.id, payload, `cw_entity_deleted:${descriptor.entity_ref}`);
    state.selectedProjectionIds.clear(); state.activeProjectionId = null; state.activeProjectionInstanceId = null;
    status(`CW Entity deleted: ${descriptor.entity_ref}`);
  });
}
async function exportActiveSource() {
  let source; try { source = activeSource(); } catch (error) { status(error.message); return; }
  const response = await fetch('/api/cw/export', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: source.id, filename: `${source.name || 'CW'}.zip` }),
  });
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try { message = (await response.json()).error || message; } catch (_) { /* binary/error fallback */ }
    throw new Error(message);
  }
  const blob = await response.blob(); const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${source.name || 'CW'}.zip`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
  } finally { URL.revokeObjectURL(url); }
  status(`CW exported: ${source.name || source.id}`);
}
function reportAction(type, action) {
  return () => Promise.resolve(action()).catch(error => { reportStructureError(error, { type }); status(`${type}: ${error.message}`); });
}
function installUi() {
  const toolbar = $('#toolbar'); if (!toolbar || document.querySelector('#cwCreateEntity')) return;
  const createEntity = SDOM.button('+ Entity', { id: 'cwCreateEntity', title: 'Create canonical CW Entity in active source' });
  const createProperty = SDOM.button('+ Property', { id: 'cwCreateProperty', title: 'Create canonical CW Property in selected Entity' });
  const createEvent = SDOM.button('+ Event', { id: 'cwCreateEvent', title: 'Create canonical CW Event Property in selected Entity' });
  const createLink = SDOM.button('+ Link', { id: 'cwCreateLink', title: 'Create canonical CW Link Property declared by selected Entity' });
  const deleteProperty = SDOM.button('Delete Property', { id: 'cwDeleteProperty', title: 'Delete canonical CW Property from selected Entity' });
  const deleteEntity = SDOM.button('Delete Entity', { id: 'cwDeleteEntity', title: 'Delete selected canonical CW Entity' });
  const exportCw = SDOM.button('Export CW', { id: 'exportCw', title: 'Export active canonical CW package as ZIP' });
  toolbar.append(createEntity, createProperty, createEvent, createLink, deleteProperty, deleteEntity, exportCw);
  createEntity.onclick = openCreateEntity;
  createProperty.onclick = reportAction('cw_authoring', openCreateProperty);
  createEvent.onclick = reportAction('cw_authoring', openCreateEvent);
  createLink.onclick = reportAction('cw_authoring', openCreateLink);
  deleteProperty.onclick = reportAction('cw_authoring', openDeleteProperty);
  deleteEntity.onclick = openDeleteEntity;
  exportCw.onclick = reportAction('cw_export', exportActiveSource);
}
window.addEventListener('load', installUi, { once: true });

export const CWAuthoring = Object.freeze({
  authoringContext, activeSource, activeCanonicalEntity,
  openCreateEntity, openCreateProperty, openCreateEvent, openCreateLink,
  openDeleteProperty, openDeleteEntity, exportActiveSource,
});
