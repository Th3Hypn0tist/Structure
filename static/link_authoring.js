import { SDOM } from './sdom.js';
import { StructureCanonicalDeletion } from './canonical_deletion.js';

// Link authoring runtime. Selection is UI state; mutations commit canonical Links.
const linkAuthoring = { selectedLinks: new Set(), sourceRefs: [] };
const linkUi = () => SDOM;
const deletionApi = () => StructureCanonicalDeletion;

function linkAuthoringRecords() { return linkProperties(); }
function linkAuthoringRecord(ref) { return linkAuthoringRecords().find(({ property }) => property.id === ref) ?? null; }
function linkAuthoringRulesets() { return assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'link'); }
function linkAuthoringCanonicalItems() {
  if (!ws) return [];
  return [...canonicalIndex().values()]
    .filter(item => item.kind === 'entity' || (item.kind === 'property' && item.propertyType !== 'link'))
    .sort((left, right) => linkAuthoringCanonicalLabel(left.ref).localeCompare(linkAuthoringCanonicalLabel(right.ref)));
}
function linkAuthoringCanonicalLabel(ref) {
  const item = canonicalIndex().get(ref);
  if (!item) return ref;
  return item.kind === 'entity' ? item.object.name : `${item.owner.name} › ${propertyDisplayName(item.object, item.owner)}`;
}
function linkAuthoringCanonicalType(ref) {
  const item = canonicalIndex().get(ref);
  if (!item) return null;
  return item.kind === 'entity' ? 'entity' : item.propertyType;
}
function linkAuthoringRulesetColor(ruleset) {
  const rgb = colorSpaceMap().get(ruleset.color_space_ref)?.colors?.base;
  if (!Array.isArray(rgb) || rgb.length !== 3) throw new Error(`ColorSpace unresolved: ${ruleset.color_space_ref}`);
  return `rgb(${rgb.map(value => Math.round(Number(value) * 255)).join(',')})`;
}

function reconcileSelectedLinks() {
  const existing = new Set(linkAuthoringRecords().map(({ property }) => property.id));
  for (const ref of [...linkAuthoring.selectedLinks]) if (!existing.has(ref)) linkAuthoring.selectedLinks.delete(ref);
}
function toggleSelectedLink(ref) {
  if (!linkAuthoringRecord(ref)) throw new Error(`Link unresolved: ${ref}`);
  if (linkAuthoring.selectedLinks.has(ref)) linkAuthoring.selectedLinks.delete(ref);
  else linkAuthoring.selectedLinks.add(ref);
  renderLinkAuthoringPanel();
}
function selectedLinkRecords() {
  reconcileSelectedLinks();
  return linkAuthoringRecords().filter(({ property }) => linkAuthoring.selectedLinks.has(property.id));
}
function commonSelectedValue(records, getter) {
  if (!records.length) return null;
  const first = getter(records[0]);
  return records.every(record => getter(record) === first) ? first : null;
}

function validateLinkDraft(property) {
  if (!property || property.property_type_ref !== 'link') throw new Error('batch draft must be a Link Property');
  const ruleset = rulesetMap().get(property.ruleset_ref);
  if (!ruleset || ruleset.property_type_ref !== 'link') throw new Error(`Link Ruleset unresolved: ${property.ruleset_ref}`);
  const value = property.value;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Link ${property.id} value must be an object`);
  if (value.link_type_ref !== ruleset.link_type_ref) throw new Error(`Link ${property.id} type does not match ${ruleset.id}`);
  const index = canonicalIndex();
  if (!index.has(value.parent_ref)) throw new Error(`Link ${property.id} target unresolved: ${value.parent_ref}`);
  if (!index.has(value.child_ref)) throw new Error(`Link ${property.id} source unresolved: ${value.child_ref}`);
  if (!value.properties || Array.isArray(value.properties) || typeof value.properties !== 'object') throw new Error(`Link ${property.id} value.properties must be an object`);
  const parentType = linkAuthoringCanonicalType(value.parent_ref);
  const childType = linkAuthoringCanonicalType(value.child_ref);
  const type = value.link_type_ref;
  if (type === 'event_effect' && (parentType !== 'event' || childType !== 'effect')) throw new Error(`Link ${property.id} event_effect requires Event -> Effect endpoints`);
  if (type === 'effect_target' && parentType !== 'effect') throw new Error(`Link ${property.id} effect_target target-side endpoint must be Effect`);
  if (['event_read', 'event_input', 'event_cause', 'event_condition'].includes(type) && childType !== 'event') throw new Error(`Link ${property.id} ${type} source-side endpoint must be Event`);
  if (type === 'event_output' && parentType !== 'event') throw new Error(`Link ${property.id} event_output target-side endpoint must be Event`);
  return true;
}
function preflightLinkDrafts(drafts) {
  const ids = new Set();
  for (const draft of drafts) {
    if (ids.has(draft.id)) throw new Error(`duplicate Link draft id: ${draft.id}`);
    ids.add(draft.id);
    validateLinkDraft(draft);
  }
  return drafts;
}
function linkDraft(record, changes) {
  const property = record.property;
  const rulesetRef = changes.ruleset_ref ?? property.ruleset_ref;
  const ruleset = rulesetMap().get(rulesetRef);
  if (!ruleset || ruleset.property_type_ref !== 'link') throw new Error(`Link Ruleset unresolved: ${rulesetRef}`);
  return {
    ...property,
    ruleset_ref: rulesetRef,
    value: {
      ...property.value,
      link_type_ref: ruleset.link_type_ref,
      parent_ref: changes.parent_ref ?? property.value.parent_ref,
      child_ref: changes.child_ref ?? property.value.child_ref,
      properties: { ...property.value.properties },
    },
  };
}
function commitLinkDraft(record, draft) {
  record.property.ruleset_ref = draft.ruleset_ref;
  record.property.value.link_type_ref = draft.value.link_type_ref;
  record.property.value.parent_ref = draft.value.parent_ref;
  record.property.value.child_ref = draft.value.child_ref;
}
function readBatchChanges() {
  const panel = $('#linkAuthoringPanel');
  const changes = {};
  for (const [id, field] of [['linkBatchType', 'ruleset_ref'], ['linkBatchTarget', 'parent_ref'], ['linkBatchSource', 'child_ref']]) {
    const control = panel.querySelector(`#${id}`);
    if (control.dataset.dirty === 'true' && control.value) changes[field] = control.value;
  }
  return changes;
}
function applyLinkBatchEdit() {
  const records = selectedLinkRecords();
  if (!records.length) return false;
  const changes = readBatchChanges();
  if (!Object.keys(changes).length) { status('no Link batch changes to apply'); return false; }
  const drafts = preflightLinkDrafts(records.map(record => linkDraft(record, changes)));
  drafts.forEach((draft, index) => commitLinkDraft(records[index], draft));
  deletionApi().resetProjection();
  inspect();
  status(`updated ${drafts.length} Link${drafts.length === 1 ? '' : 's'}`);
  return true;
}
function deleteSelectedLinksBatch() {
  const records = selectedLinkRecords();
  if (!records.length) return false;
  const linkIds = new Set(records.map(({ property }) => property.id));
  const deletion = deletionApi();
  const blockers = deletion.blockers(linkIds, new Set(), linkIds, linkIds);
  if (deletion.blocked(`${linkIds.size} selected Links`, blockers)) return false;
  const removed = deletion.removeLinks(linkIds);
  linkAuthoring.selectedLinks.clear();
  deletion.resetProjection();
  inspect();
  status(`deleted ${removed} selected Link${removed === 1 ? '' : 's'}`);
  return true;
}

function linkAuthoringNextIds(count) {
  const used = new Set([...assertWorkspace().entities.map(entity => entity.id), ...assertWorkspace().entities.flatMap(entity => entity.properties.map(property => property.id))]);
  const ids = [];
  let index = 1;
  while (ids.length < count) {
    const id = `LINK_${String(index++).padStart(4, '0')}`;
    if (used.has(id)) continue;
    used.add(id);
    ids.push(id);
  }
  return ids;
}
function beginBatchLinkCreation() {
  if (!selected.size) return false;
  linkAuthoring.sourceRefs = [...selected];
  linkSource = '__LINK_BATCH__';
  linkTarget = null;
  status(`select Link target for ${linkAuthoring.sourceRefs.length} selected Entit${linkAuthoring.sourceRefs.length === 1 ? 'y' : 'ies'}`);
  return true;
}
function resetBatchLinkCreation() { linkAuthoring.sourceRefs = []; }
function batchCreationSources() { return linkAuthoring.sourceRefs.filter(ref => ref !== linkTarget); }
function rulesetAcceptsBatchCreation(ruleset) {
  const sources = batchCreationSources();
  if (!sources.length || !linkTarget) return false;
  return sources.every((sourceRef, index) => {
    try {
      validateLinkDraft({ id: `PREFLIGHT_LINK_${index}`, property_type_ref: 'link', ruleset_ref: ruleset.id, status: 'unlocked', value: { link_type_ref: ruleset.link_type_ref, parent_ref: linkTarget, child_ref: sourceRef, properties: {} } });
      return true;
    } catch (_) { return false; }
  });
}
function openBatchLinkTypePopup() {
  const sources = batchCreationSources();
  if (!sources.length) { status('Link target must leave at least one source Entity'); linkTarget = null; return; }
  $('#linkEndpoints').textContent = `${sources.length} source${sources.length === 1 ? '' : 's'} → ${linkTarget}`;
  const rulesets = linkAuthoringRulesets().filter(rulesetAcceptsBatchCreation);
  if (!rulesets.length) { status('no Link Ruleset accepts the selected Entity endpoints'); linkTarget = null; return; }
  const ui = linkUi();
  ui.replace($('#linkTypeButtons'), rulesets.map(ruleset => ui.vars(ui.button(ruleset.name, {
    className: 'link-type-rule',
    dataset: { ruleset: ruleset.id },
    on: { click: () => createBatchLinks(ruleset.id) },
  }), { 'link-color': linkAuthoringRulesetColor(ruleset) })));
  $('#linkTypePopup').hidden = false;
}
function createBatchLinks(rulesetRef) {
  const ruleset = rulesetMap().get(rulesetRef);
  if (!ruleset || ruleset.property_type_ref !== 'link') throw new Error(`Link Ruleset unresolved: ${rulesetRef}`);
  const sources = batchCreationSources();
  if (!sources.length) throw new Error('batch Link creation requires at least one non-target source');
  const ids = linkAuthoringNextIds(sources.length);
  const drafts = sources.map((sourceRef, index) => ({
    id: ids[index], property_type_ref: 'link', ruleset_ref: ruleset.id, status: 'unlocked',
    value: { link_type_ref: ruleset.link_type_ref, parent_ref: linkTarget, child_ref: sourceRef, properties: {} },
  }));
  preflightLinkDrafts(drafts);
  drafts.forEach((draft, index) => {
    const owner = assertWorkspace().entities.find(entity => entity.id === sources[index]);
    if (!owner) throw new Error(`Link source Entity unresolved: ${sources[index]}`);
    owner.properties.push(draft);
  });
  const count = drafts.length;
  clearLink();
  inspect();
  status(`created ${count} ${ruleset.name} Link${count === 1 ? '' : 's'}`);
  return drafts;
}

function populateCanonicalSelect(control, commonRef) {
  const ui = linkUi();
  ui.replace(control, [ui.option('', commonRef ? '— keep current —' : '— mixed / keep current —'), ...linkAuthoringCanonicalItems().map(item => ui.option(item.ref, linkAuthoringCanonicalLabel(item.ref)))]);
  if (commonRef) control.value = commonRef;
  control.dataset.dirty = 'false';
  control.onchange = () => { control.dataset.dirty = 'true'; };
}
function populateRulesetSelect(control, commonRulesetRef) {
  const ui = linkUi();
  ui.replace(control, [ui.option('', commonRulesetRef ? '— keep current —' : '— mixed / keep current —'), ...linkAuthoringRulesets().map(ruleset => ui.option(ruleset.id, ruleset.name))]);
  if (commonRulesetRef) control.value = commonRulesetRef;
  control.dataset.dirty = 'false';
  control.onchange = () => { control.dataset.dirty = 'true'; };
}
function renderLinkBatchEditor(records) {
  const editor = $('#linkBatchEditor');
  editor.hidden = !records.length;
  if (!records.length) return;
  $('#linkBatchCount').textContent = `${records.length} selected`;
  populateRulesetSelect($('#linkBatchType'), commonSelectedValue(records, record => record.property.ruleset_ref));
  populateCanonicalSelect($('#linkBatchTarget'), commonSelectedValue(records, record => record.property.value.parent_ref));
  populateCanonicalSelect($('#linkBatchSource'), commonSelectedValue(records, record => record.property.value.child_ref));
}
function linkAuthoringRow(property) {
  const ui = linkUi();
  const ruleset = rulesetMap().get(property.ruleset_ref);
  if (!ruleset) throw new Error(`Ruleset unresolved: ${property.ruleset_ref}`);
  const marker = ui.vars(ui.h('span', { className: 'link-authoring-marker' }), { 'link-color': linkAuthoringRulesetColor(ruleset) });
  const head = ui.h('span', { className: 'link-authoring-row-head' }, [ui.h('strong', { text: ruleset.name }), ui.h('code', { text: property.id })]);
  const body = ui.h('span', { className: 'link-authoring-row-body' }, [head, ui.h('small', { text: `${linkAuthoringCanonicalLabel(property.value.child_ref)} → ${linkAuthoringCanonicalLabel(property.value.parent_ref)}` })]);
  const row = ui.button('', { className: 'link-authoring-row', dataset: { linkRef: property.id }, on: { click: () => toggleSelectedLink(property.id) } });
  row.classList.toggle('selected', linkAuthoring.selectedLinks.has(property.id));
  ui.replace(row, [marker, body]);
  return row;
}
function renderLinkAuthoringList() {
  const root = document.querySelector('#linkAuthoringList');
  if (!root || !ws) return;
  reconcileSelectedLinks();
  const records = linkAuthoringRecords();
  linkUi().replace(root, records.length ? records.map(({ property }) => linkAuthoringRow(property)) : linkUi().h('div', { className: 'link-authoring-empty', text: 'No Links' }));
}
function renderLinkAuthoringPanel() {
  const panel = document.querySelector('#linkAuthoringPanel');
  if (!panel || panel.hidden || !ws) return;
  renderLinkAuthoringList();
  renderLinkBatchEditor(selectedLinkRecords());
  $('#clearLinkSelection').disabled = linkAuthoring.selectedLinks.size === 0;
}
function ensureLinkAuthoringUi() {
  const ui = linkUi();
  const group = document.querySelector('.tool-group');
  if (!group?.parentNode) throw new Error('Add Property toolbar group missing');
  const panelButton = ui.button('Links', { id: 'linkPanelButton' });
  group.after(panelButton);

  const panel = ui.h('aside', { id: 'linkAuthoringPanel', hidden: true }, [
    ui.h('div', { className: 'link-authoring-head' }, [ui.h('h3', { text: 'Links' }), ui.h('div', { className: 'link-authoring-head-actions' }, [ui.button('Clear', { id: 'clearLinkSelection' }), ui.button('×', { id: 'closeLinkPanel' })])]),
    ui.h('div', { id: 'linkAuthoringList', className: 'link-authoring-list' }),
    ui.h('section', { id: 'linkBatchEditor', className: 'link-batch-editor', hidden: true }, [
      ui.h('div', { className: 'link-batch-summary' }, [ui.h('span', { text: 'Batch edit' }), ui.h('b', { id: 'linkBatchCount', text: '0 selected' })]),
      ui.field('Type', ui.select({ id: 'linkBatchType' })),
      ui.field('Target', ui.select({ id: 'linkBatchTarget' })),
      ui.field('Source', ui.select({ id: 'linkBatchSource' })),
      ui.h('div', { className: 'link-batch-actions' }, [ui.button('Apply', { id: 'applyLinkBatch' }), ui.button('Delete selected', { id: 'deleteLinkBatch', className: 'danger' })]),
    ]),
  ]);
  ui.mount(document.body, panel);

  panelButton.onclick = () => { panel.hidden = !panel.hidden; panelButton.classList.toggle('active', !panel.hidden); renderLinkAuthoringPanel(); };
  $('#clearLinkSelection').onclick = () => { linkAuthoring.selectedLinks.clear(); renderLinkAuthoringPanel(); };
  $('#closeLinkPanel').onclick = () => { panel.hidden = true; panelButton.classList.remove('active'); };
  $('#applyLinkBatch').onclick = () => { try { applyLinkBatchEdit(); } catch (error) { reportUiError(error); } };
  $('#deleteLinkBatch').onclick = () => { try { deleteSelectedLinksBatch(); } catch (error) { reportUiError(error); } };
  $('#addLink').onclick = beginBatchLinkCreation;
  $('#cancelLink').onclick = clearLink;
  renderLinkAuthoringPanel();
}

window.addEventListener('load', ensureLinkAuthoringUi);
export const StructureLinkAuthoring = Object.freeze({
  state: linkAuthoring,
  toggleSelectedLink,
  selectedLinkRecords,
  validateLinkDraft,
  preflightLinkDrafts,
  applyLinkBatchEdit,
  deleteSelectedLinksBatch,
  beginBatchLinkCreation,
  resetCreation: resetBatchLinkCreation,
  openTypePopup: openBatchLinkTypePopup,
  createBatchLinks,
  renderPanel: renderLinkAuthoringPanel,
});
window.StructureLinkAuthoring = StructureLinkAuthoring;
