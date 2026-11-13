// Canonical CW Entity editor. Projection data remains derived and read-only.
import {
  SDOM, $, state, status, fetchJson, maybeService,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { WorkspaceSources } from './cw_sources.js';
import { reportStructureError } from './ui_shell.js';
import {isRulesetContext,mentionsLogic,displayDocument,
  isLogicEntityRef} from './cw/ruleset_scope.js';

let observedSelectionKey = null;
let loadSerial = 0;

const panel = SDOM.h('section', { id: 'cwEntityEditor', className: 'entity-info-section', hidden: true }, [
  SDOM.h('button', { className: 'entity-info-heading', text: 'CW Entity', attrs: { 'aria-expanded': 'true' } }),
  SDOM.h('div', { id: 'cwEntityEditorBody', className: 'entity-info-body' }),
]);
$('#entityEditor').appendChild(panel);

function showPanel() {
  $('#entityEditorEmpty').hidden = true;
  $('#entityEditorFields').hidden = true;
  panel.hidden = false;
}
function hidePanel() {
  panel.hidden = true;
  maybeService('entityEditor', 'render');
}
function replaceBody(children) { SDOM.replace($('#cwEntityEditorBody'), children); }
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
  if (!entityRef) return { kind: 'derived', label: context.node.label || context.node.structural_ref || context.node.projection_id };
  const source=state.workspace?.sources?.find(item=>item.id===context.instance.source_id);
  if(!isRulesetContext(source?.ruleset_context)&&isLogicEntityRef(entityRef))
    return {kind:'derived',label:'CW Ruleset context required'};
  return { kind: 'canonical', source_id: context.instance.source_id, entity_ref: entityRef };
}
function selectionKey(value) {
  if (!value) return '';
  if (value.kind === 'canonical') return `${value.source_id}::${value.entity_ref}`;
  return `${value.kind}:${value.count || value.label || ''}`;
}
function jsonTextarea(value) {
  const textarea = document.createElement('textarea');
  textarea.className = 'cw-canonical-json';
  textarea.rows = 8;
  textarea.spellcheck = false;
  textarea.value = JSON.stringify(value, null, 2);
  return textarea;
}
function propertyEditor(property) {
  const typeInput = SDOM.input({ type: 'text', value: property.property_type_ref || '' });
  const rulesetInput = SDOM.input({ type: 'text', value: property.ruleset_ref || '' });
  const valueInput = jsonTextarea(property.value ?? {});
  // Link mutations must use the common exact Link management operation.
  // Prevent a second ad-hoc Link rewriting path in the generic editor.
  if(property.property_type_ref==='link'){
    typeInput.readOnly=true;
    rulesetInput.readOnly=true;
    valueInput.readOnly=true;
  }
  return {
    property,
    typeInput,
    rulesetInput,
    valueInput,
    element: SDOM.h('section', { className: 'cw-property-authoring-row', dataset: { propertyId: property.id } }, [
      SDOM.h('div', { className: 'cw-property-authoring-heading' }, [
        SDOM.h('strong', { text: property.name || property.id }),
        SDOM.h('code', { text: property.id }),
      ]),
      SDOM.field('Property type', typeInput),
      SDOM.field('Ruleset', rulesetInput),
      SDOM.field('Value', valueInput),
    ]),
  };
}
function setEntityMutation(entityRef, path, value) {
  return { entity_ref: entityRef, op: 'set', path, value };
}
function setPropertyMutation(entityRef, propertyId, path, value) {
  return { entity_ref: entityRef, property_id: propertyId, op: 'set', path, value };
}
function collectMutations(entity, controls) {
  const mutations = [];
  const name = controls.name.value.trim();
  if (!name) throw new Error('CW Entity name is required');
  if (name !== entity.name) mutations.push(setEntityMutation(entity.id, ['name'], name));

  const type = controls.entityType.value.trim() || null;
  if (type !== (entity.entity_type_ref ?? null)) mutations.push(setEntityMutation(entity.id, ['entity_type_ref'], type));

  for (const row of controls.properties) {
    const propertyType = row.typeInput.value.trim();
    const rulesetRef = row.rulesetInput.value.trim();
    if (!propertyType) throw new Error(`${row.property.id}: Property type is required`);
    if (!rulesetRef) throw new Error(`${row.property.id}: Ruleset is required`);
    if (propertyType !== row.property.property_type_ref) {
      mutations.push(setPropertyMutation(entity.id, row.property.id, ['property_type_ref'], propertyType));
    }
    if (rulesetRef !== row.property.ruleset_ref) {
      mutations.push(setPropertyMutation(entity.id, row.property.id, ['ruleset_ref'], rulesetRef));
    }
    let value;
    try { value = JSON.parse(row.valueInput.value); }
    catch (error) { throw new Error(`${row.property.id}: invalid JSON (${error.message})`); }
    if (JSON.stringify(value) !== JSON.stringify(row.property.value)) {
      mutations.push(setPropertyMutation(entity.id, row.property.id, ['value'], value));
    }
  }
  return mutations;
}
async function fetchEntity(descriptor) {
  return fetchJson('/api/cw/entity', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: descriptor.source_id, entity_ref: descriptor.entity_ref }),
  });
}
async function applyChanges(entity, descriptor, controls, button, expectedRevision) {
  let mutations;
  try { mutations = collectMutations(entity, controls); }
  catch (error) { status(`CW edit rejected: ${error.message}`); return; }
  if (!mutations.length) { status('CW Entity unchanged'); return; }
  const source=state.workspace?.sources?.find(item=>item.id===descriptor.source_id);
  if(!isRulesetContext(source?.ruleset_context)
    &&(isLogicEntityRef(entity.id)
      ||mutations.some(item=>mentionsLogic(item.value)))){
    status('#LOGIC editing requires CW Ruleset context');
    return;
  }

  button.disabled = true;
  try {
    const payload = await fetchJson('/api/cw/mutate', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source_id: descriptor.source_id,
        expected_revision:expectedRevision,
        mutations }),
    });
    WorkspaceSources.replaceProjectionModel(
      descriptor.source_id,payload.projection);
    StructureRenderBatch.invalidate(`cw_mutated:${descriptor.entity_ref}`);
    const refreshedRevision = WorkspaceSources.acceptedSourceRevision(descriptor.source_id);
    const refreshed = await fetchEntity(descriptor);
    if (selectionKey(selectionDescriptor()) !== selectionKey(descriptor)) return;
    if(refreshed.source_revision!==refreshedRevision)
      throw Error('CW changed while refreshing Entity; Reload CW before editing');
    const scoped=displayDocument({entities:[refreshed.entity]},
      source?.ruleset_context);
    if(!scoped.entities.length)
      throw Error('#LOGIC Entity requires CW Ruleset context');
    renderEntity(scoped.entities[0], descriptor, refreshedRevision);
    status(`CW accepted: ${mutations.length} canonical change${mutations.length === 1 ? '' : 's'}`);
  } catch (error) {
    reportStructureError(error, { type: 'cw_edit', source_id: descriptor.source_id, entity_ref: descriptor.entity_ref });
    status(`CW edit rejected: ${error.message}`);
  } finally { button.disabled = false; }
}
function renderEntity(entity, descriptor, expectedRevision) {
  showPanel();
  const name = SDOM.input({ type: 'text', value: entity.name || '' });
  const entityType = SDOM.input({ type: 'text', value: entity.entity_type_ref || '', placeholder: 'null / unresolved' });
  const properties = (entity.properties || []).map(propertyEditor);
  const apply = SDOM.button('Apply canonical changes');
  const controls = { name, entityType, properties };
  apply.onclick = () => applyChanges(entity, descriptor, controls, apply, expectedRevision);
  replaceBody([
    SDOM.h('div', { className: 'entity-id-row' }, ['ID ', SDOM.h('code', { text: descriptor.entity_ref })]),
    SDOM.field('Name', name),
    SDOM.field('Entity type', entityType),
    SDOM.h('div', {}, ['Status ', SDOM.h('code', { text: entity.status || 'unresolved' })]),
    SDOM.h('div', { className: 'muted', text: `${properties.length} canonical Properties` }),
    ...properties.map(item => item.element),
    apply,
    SDOM.h('small', { className: 'muted', text: 'Property IDs are local to this Entity. One Apply is one transaction; owner Entity + local Property ID addresses each Property.' }),
  ]);
}
function renderNonCanonical(descriptor) {
  showPanel();
  const text = descriptor.kind === 'multiple'
    ? `${descriptor.count} projection nodes selected. Select one canonical Entity.`
    : `Derived topology node ${descriptor.label || ''} has no independent canonical Entity.`;
  replaceBody([SDOM.h('div', { className: 'muted', text })]);
}
async function loadSelection(descriptor) {
  const serial = ++loadSerial;
  showPanel();
  replaceBody([SDOM.h('div', { className: 'muted', text: `Loading ${descriptor.entity_ref}…` })]);
  try {
    const expectedRevision = WorkspaceSources.acceptedSourceRevision(descriptor.source_id);
    const payload = await fetchEntity(descriptor);
    if (serial !== loadSerial || selectionKey(selectionDescriptor()) !== selectionKey(descriptor)) return;
    if(payload.source_revision!==expectedRevision
      ||WorkspaceSources.acceptedSourceRevision(descriptor.source_id)!==expectedRevision)
      throw Error('CW changed while reading Entity; Reload CW before editing');
    const source=state.workspace?.sources?.find(item=>item.id===descriptor.source_id);
    const scoped=displayDocument({entities:[payload.entity]},
      source?.ruleset_context);
    if(!scoped.entities.length)
      throw Error('#LOGIC Entity requires CW Ruleset context');
    renderEntity(scoped.entities[0], descriptor, expectedRevision);
  } catch (error) {
    if (serial !== loadSerial) return;
    reportStructureError(error, { type: 'cw_edit_load', source_id: descriptor.source_id, entity_ref: descriptor.entity_ref });
    replaceBody([SDOM.h('div', { className: 'muted', text: `CW Entity unavailable: ${error.message}` })]);
  }
}
function observeSelection() {
  const descriptor = selectionDescriptor();
  const key = selectionKey(descriptor);
  if (key === observedSelectionKey) return;
  observedSelectionKey = key;
  loadSerial += 1;
  if (!descriptor) { hidePanel(); return; }
  if (descriptor.kind !== 'canonical') { renderNonCanonical(descriptor); return; }
  loadSelection(descriptor);
}

StructureRenderPipeline.addBeforeFrame('cw-entity-editor-selection', observeSelection, -80);
export const CWEntityEditor = Object.freeze({ selectionDescriptor, observeSelection });
