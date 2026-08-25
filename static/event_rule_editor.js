// Event Rule Editor. Ruleset semantic_roles are the editor schema.
// Every edit writes canonical Properties; there is no parallel Event rule model.
import { SDOM, state, $, status, assertWorkspace, rulesetMap, nextId, registerService } from './structure_runtime.js';
import { propertyDisplayName, selectedEntityForEditor, infoSectionCollapsed, bindInfoSectionToggle } from './entity_editor.js';
import { StructureCanonicalDeletion } from './canonical_deletion.js';
import { triggerCausalProjection } from './causal_projection.js';
import { inspect } from './ui_controller.js';

const eventRuleEditor = { eventRef: null };

function eventRuleIndex() {
  const index = new Map();
  for (const entity of assertWorkspace().entities) {
    index.set(entity.id, { ref: entity.id, kind: 'entity', type: 'entity', owner: entity, object: entity, label: entity.name });
    for (const property of entity.properties) index.set(property.id, { ref: property.id, kind: 'property', type: property.property_type_ref, owner: entity, object: property, label: propertyDisplayName(property, entity) });
  }
  return index;
}
function eventRuleLinks() {
  return assertWorkspace().entities.flatMap(owner => owner.properties
    .filter(property => property.property_type_ref === 'link')
    .map(property => ({ owner, property, value: property.value })));
}
function eventRuleRulesets(role) {
  return assertWorkspace().rulesets.filter(ruleset => {
    if (ruleset.property_type_ref !== 'link') return false;
    const roles = ruleset.semantic_roles;
    if (!roles) throw new Error(`Link Ruleset ${ruleset.id} has no semantic_roles`);
    return roles.parent_ref === role || roles.child_ref === role;
  });
}
function eventRuleEndpointField(ruleset, role) {
  const roles = ruleset.semantic_roles;
  if (roles.parent_ref === role) return 'parent_ref';
  if (roles.child_ref === role) return 'child_ref';
  throw new Error(`Ruleset ${ruleset.id} does not contain semantic role ${role}`);
}
function eventRuleOtherField(field) {
  if (field === 'parent_ref') return 'child_ref';
  if (field === 'child_ref') return 'parent_ref';
  throw new Error(`invalid endpoint field: ${field}`);
}
function eventRuleOtherRole(ruleset, role) { return ruleset.semantic_roles[eventRuleOtherField(eventRuleEndpointField(ruleset, role))]; }
function eventRuleSubjectLinks(ruleset, role, subjectRef) {
  const endpoint = eventRuleEndpointField(ruleset, role);
  return eventRuleLinks().filter(({ property, value }) => property.ruleset_ref === ruleset.id && value[endpoint] === subjectRef);
}
function eventRulePropertyRecord(ref, type) {
  const item = eventRuleIndex().get(ref);
  if (!item || item.kind !== 'property' || item.type !== type) return null;
  return { owner: item.owner, property: item.object };
}
function eventRuleEventRulesets() { return eventRuleRulesets('event'); }
function eventRuleEffectLinkRulesets() { return eventRuleEventRulesets().filter(ruleset => ruleset.semantic_roles.parent_ref === 'event' && ruleset.semantic_roles.child_ref === 'effect'); }
function eventRuleEffectTargetRulesets() { return eventRuleRulesets('effect').filter(ruleset => ruleset.semantic_roles.parent_ref !== 'event' && ruleset.semantic_roles.child_ref !== 'event'); }
function eventRuleCandidates(ruleset, role, subjectRef) {
  const index = eventRuleIndex();
  const endpoint = eventRuleEndpointField(ruleset, role);
  const other = eventRuleOtherField(endpoint);
  const targetRole = eventRuleOtherRole(ruleset, role);
  const used = new Set(eventRuleSubjectLinks(ruleset, role, subjectRef).map(({ value }) => value[other]));
  let candidates = [...index.values()].filter(item => item.ref !== subjectRef && !(item.kind === 'property' && item.type === 'link') && !used.has(item.ref));
  if (targetRole === 'event') candidates = candidates.filter(item => item.kind === 'property' && item.type === 'event');
  if (targetRole === 'effect') candidates = candidates.filter(item => item.kind === 'property' && item.type === 'effect');
  return candidates.sort((left, right) => left.owner.name.localeCompare(right.owner.name) || left.label.localeCompare(right.label));
}
function eventRuleTargetNode(ref) {
  const item = eventRuleIndex().get(ref);
  if (!item) throw new Error(`canonical target unresolved: ${ref}`);
  const prefix = item.kind === 'entity' ? '' : `${item.owner.name} › `;
  const type = item.kind === 'entity' ? 'ENTITY' : String(item.type).toUpperCase();
  return SDOM.h('span', { className: 'event-rule-target' }, [SDOM.h('strong', { text: prefix + item.label }), SDOM.h('small', { text: type })]);
}
function eventRuleSelect(ruleset, role, subjectRef) {
  const select = SDOM.select({ dataset: { eventRuleSelect: ruleset.id, role, subject: subjectRef } });
  SDOM.replace(select, [SDOM.option('', 'Select canonical target…'), ...eventRuleCandidates(ruleset, role, subjectRef).map(item => {
    const prefix = item.kind === 'entity' ? '' : `${item.owner.name} › `;
    const type = item.kind === 'entity' ? 'ENTITY' : String(item.type).toUpperCase();
    return SDOM.option(item.ref, `${prefix}${item.label} [${type}]`);
  })]);
  return select;
}
function eventRuleRelationNode(entry, ruleset, role) {
  const targetRef = entry.value[eventRuleOtherField(eventRuleEndpointField(ruleset, role))];
  const parameters = SDOM.textarea({ dataset: { eventRuleParameters: entry.property.id }, value: JSON.stringify(entry.value.properties, null, 2) });
  return SDOM.h('div', { className: 'event-rule-relation' }, [
    SDOM.h('div', { className: 'event-rule-relation-main' }, [eventRuleTargetNode(targetRef), SDOM.button('×', { className: 'event-rule-remove', on: { click: () => removeEventRuleLink(entry.property.id) } })]),
    SDOM.h('details', {}, [SDOM.h('summary', { text: 'parameters' }), parameters, SDOM.button('Apply', { on: { click: () => applyEventRuleParameters(entry.property.id, parameters.value) } })]),
  ]);
}
function eventRuleGroupNode(ruleset, role, subjectRef) {
  const relations = eventRuleSubjectLinks(ruleset, role, subjectRef);
  const select = eventRuleSelect(ruleset, role, subjectRef);
  return SDOM.h('section', { className: 'event-rule-group' }, [
    SDOM.h('header', {}, [SDOM.h('span', { text: ruleset.name }), SDOM.h('b', { text: String(relations.length) })]),
    relations.length ? relations.map(entry => eventRuleRelationNode(entry, ruleset, role)) : SDOM.h('div', { className: 'event-rule-empty', text: 'No contract yet' }),
    SDOM.h('div', { className: 'event-rule-add' }, [select, SDOM.button('+', { on: { click: () => { if (select.value) createEventRuleLink(ruleset.id, role, subjectRef, select.value); } } })]),
  ]);
}
function eventRuleSummary(eventRef) {
  const incoming = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'child_ref').reduce((count, ruleset) => count + eventRuleSubjectLinks(ruleset, 'event', eventRef).length, 0);
  const effects = eventRuleEffectLinkRulesets().reduce((count, ruleset) => count + eventRuleSubjectLinks(ruleset, 'event', eventRef).length, 0);
  const outgoing = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'parent_ref' && eventRuleOtherRole(ruleset, 'event') !== 'effect').reduce((count, ruleset) => count + eventRuleSubjectLinks(ruleset, 'event', eventRef).length, 0);
  return { incoming, effects, outgoing };
}
function eventRuleEffectNode(entry, ruleset) {
  const effectRef = entry.value[eventRuleOtherField(eventRuleEndpointField(ruleset, 'event'))];
  const record = eventRulePropertyRecord(effectRef, 'effect');
  if (!record) throw new Error(`Effect unresolved: ${effectRef}`);
  const property = record.property;
  const name = SDOM.input({ value: property.name ?? '', on: { change: event => {
    const value = event.target.value.trim();
    if (value) property.name = value; else delete property.name;
    renderEventRuleModal();
  } } });
  const type = SDOM.input({ value: property.value.effect_type_ref, on: { change: event => {
    const value = event.target.value.trim();
    if (!value) { status('Effect type is required'); renderEventRuleModal(); return; }
    property.value.effect_type_ref = value;
    renderEventRuleModal();
  } } });
  return SDOM.h('article', { className: 'event-rule-effect' }, [
    SDOM.h('header', {}, [SDOM.h('span', {}, [SDOM.h('strong', { text: propertyDisplayName(property, record.owner) }), SDOM.h('code', { text: property.id })]), SDOM.button('×', { className: 'event-rule-remove', on: { click: () => removeEventRuleLink(entry.property.id) } })]),
    SDOM.h('div', { className: 'event-rule-effect-fields' }, [SDOM.field('Name', name), SDOM.field('Type', type)]),
    SDOM.h('div', { className: 'event-rule-effect-targets' }, eventRuleEffectTargetRulesets().map(targetRuleset => eventRuleGroupNode(targetRuleset, 'effect', property.id))),
  ]);
}
function eventRuleEffectComposerNode(eventRef) {
  const rulesets = eventRuleEffectLinkRulesets();
  if (rulesets.length !== 1) throw new Error(`Event editor requires exactly one Event → Effect Ruleset, found ${rulesets.length}`);
  const ruleset = rulesets[0];
  const existing = eventRuleCandidates(ruleset, 'event', eventRef).filter(item => item.kind === 'property' && item.type === 'effect');
  const existingSelect = SDOM.select({ id: 'eventRuleExistingEffect' });
  SDOM.replace(existingSelect, [SDOM.option('', 'Select Effect…'), ...existing.map(item => SDOM.option(item.ref, `${item.owner.name} › ${item.label}`))]);
  const name = SDOM.input({ id: 'eventRuleNewEffectName', placeholder: 'Name' });
  const type = SDOM.input({ id: 'eventRuleNewEffectType', placeholder: 'Effect type' });
  return SDOM.h('div', { className: 'event-rule-composer' }, [
    SDOM.h('small', { text: 'Link existing Effect' }),
    SDOM.h('div', { className: 'event-rule-add' }, [existingSelect, SDOM.button('+', { on: { click: () => { if (existingSelect.value) createEventRuleLink(ruleset.id, 'event', eventRef, existingSelect.value); } } })]),
    SDOM.h('small', { text: 'Create Effect' }),
    SDOM.h('div', { className: 'event-rule-new-effect' }, [name, type, SDOM.button('Create + link', { on: { click: () => createEventRuleEffect(ruleset.id) } })]),
  ]);
}
function ensureEventRuleSection() {
  if (document.querySelector('#eventRuleSection')) return;
  const relations = document.querySelector('.entity-info-section[data-info-section="relations"]');
  if (!relations) throw new Error('relations section missing');
  const heading = SDOM.button('Event Rules', { className: 'entity-info-heading', dataset: { infoSectionToggle: 'event-rules' }, attrs: { 'aria-expanded': 'true' } });
  const section = SDOM.h('section', { id: 'eventRuleSection', className: 'entity-info-section', dataset: { infoSection: 'event-rules' } }, [heading, SDOM.h('div', { className: 'entity-info-body' }, [SDOM.h('div', { id: 'eventRuleList' })])]);
  relations.before(section);
  bindInfoSectionToggle(heading);
}
function eventRuleListEntry(entity, property) {
  const summary = eventRuleSummary(property.id);
  const open = SDOM.button('', { className: 'event-rule-list-button', on: { click: () => openEventRuleEditor(property.id) } }, [
    SDOM.h('span', {}, [SDOM.h('strong', { text: propertyDisplayName(property, entity) }), SDOM.h('code', { text: property.id })]),
    SDOM.h('small', { text: `${summary.incoming} in · ${summary.effects} effects · ${summary.outgoing} out` }),
    SDOM.h('b', { text: 'EDIT' }),
  ]);
  const remove = SDOM.button('×', { className: 'canonical-event-delete', title: `Delete ${property.id}`, on: { click: event => {
    event.preventDefault(); event.stopPropagation(); StructureCanonicalDeletion.deleteEvent(property.id);
  } } });
  return SDOM.h('div', { className: 'canonical-event-list-entry' }, [open, remove]);
}
function renderEventRuleSection() {
  const section = document.querySelector('#eventRuleSection');
  const list = document.querySelector('#eventRuleList');
  if (!section || !list || !state.workspace) return;
  const entity = selectedEntityForEditor();
  if (!entity) { SDOM.replace(list, SDOM.h('div', { className: 'event-rule-empty', text: 'Select one Entity' })); return; }
  const collapsed = infoSectionCollapsed(entity.id, 'event-rules');
  section.classList.toggle('collapsed', collapsed);
  section.querySelector('.entity-info-heading').setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  const events = entity.properties.filter(property => property.property_type_ref === 'event');
  SDOM.replace(list, events.length ? events.map(property => eventRuleListEntry(entity, property)) : SDOM.h('div', { className: 'event-rule-empty', text: 'No Event Properties' }));
}
function ensureEventRuleModal() {
  if (!document.querySelector('#eventRuleEditor')) SDOM.mount(document.body, SDOM.h('div', { id: 'eventRuleEditor', hidden: true }));
}
function eventRuleTitle(label, description) { return SDOM.h('div', { className: 'event-rule-title' }, [SDOM.h('b', { text: label }), SDOM.h('span', { text: description })]); }
function renderEventRuleModal() {
  const modal = $('#eventRuleEditor');
  const record = eventRulePropertyRecord(eventRuleEditor.eventRef, 'event');
  if (!record) throw new Error(`Event unresolved: ${eventRuleEditor.eventRef}`);
  const property = record.property;
  const summary = eventRuleSummary(property.id);
  const incomingRulesets = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'child_ref');
  const outgoingRulesets = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'parent_ref' && eventRuleOtherRole(ruleset, 'event') !== 'effect');
  const effects = eventRuleEffectLinkRulesets().flatMap(ruleset => eventRuleSubjectLinks(ruleset, 'event', property.id).map(entry => ({ ruleset, entry })));
  const eventName = SDOM.input({ value: property.name ?? '', placeholder: propertyDisplayName(property, record.owner), on: { change: event => {
    const value = event.target.value.trim();
    if (value) property.name = value; else delete property.name;
    renderEventRuleSection(); renderEventRuleModal();
  } } });
  const eventType = SDOM.input({ value: property.value.event_type_ref, on: { change: event => {
    const value = event.target.value.trim();
    if (!value) { status('Event type is required'); renderEventRuleModal(); return; }
    property.value.event_type_ref = value; renderEventRuleModal();
  } } });
  const shell = SDOM.h('div', { className: 'event-rule-shell' }, [
    SDOM.h('header', { className: 'event-rule-head' }, [
      SDOM.h('div', {}, [SDOM.h('span', { className: 'event-rule-kicker', text: 'EVENT RULE EDITOR' }), SDOM.h('h2', { text: propertyDisplayName(property, record.owner) }), SDOM.h('code', { text: property.id })]),
      SDOM.h('div', { className: 'event-rule-counts' }, [SDOM.h('span', { text: `${summary.incoming} IN` }), SDOM.h('span', { text: `${summary.effects} EFFECTS` }), SDOM.h('span', { text: `${summary.outgoing} OUT` })]),
      SDOM.h('div', { className: 'event-rule-actions' }, [SDOM.button('▶ Fire', { on: { click: () => triggerCausalProjection(property.id) } }), SDOM.button('Close', { on: { click: closeEventRuleEditor } })]),
    ]),
    SDOM.h('div', { className: 'event-rule-flow' }, [
      SDOM.h('section', { className: 'event-rule-column' }, [eventRuleTitle('IN', 'What may reach or qualify this Event'), incomingRulesets.map(ruleset => eventRuleGroupNode(ruleset, 'event', property.id))]),
      SDOM.h('section', { className: 'event-rule-column core' }, [
        eventRuleTitle('EVENT', 'Canonical Event Property'),
        SDOM.h('div', { className: 'event-rule-core' }, [SDOM.field('Name', eventName), SDOM.field('Type', eventType), SDOM.h('small', {}, ['owner ', SDOM.h('code', { text: record.owner.id })])]),
        SDOM.h('div', { className: 'event-rule-effects-heading' }, [SDOM.h('span', { text: 'EFFECTS' }), SDOM.h('b', { text: String(effects.length) })]),
        effects.length ? effects.map(({ entry, ruleset }) => eventRuleEffectNode(entry, ruleset)) : SDOM.h('div', { className: 'event-rule-empty', text: 'No Effect contract yet' }),
        eventRuleEffectComposerNode(property.id),
      ]),
      SDOM.h('section', { className: 'event-rule-column' }, [eventRuleTitle('OUT', 'What this Event exposes directly'), outgoingRulesets.map(ruleset => eventRuleGroupNode(ruleset, 'event', property.id))]),
    ]),
  ]);
  SDOM.replace(modal, shell);
  modal.hidden = false;
}
function openEventRuleEditor(eventRef) {
  if (!eventRulePropertyRecord(eventRef, 'event')) throw new Error(`Event unresolved: ${eventRef}`);
  eventRuleEditor.eventRef = eventRef;
  renderEventRuleModal();
}
function closeEventRuleEditor() {
  eventRuleEditor.eventRef = null;
  const modal = $('#eventRuleEditor');
  modal.hidden = true;
  SDOM.replace(modal);
}
function refreshEventRuleEditor(message) {
  status(message);
  inspect();
  if (eventRuleEditor.eventRef) renderEventRuleModal();
}
function removeEventRuleLink(linkId) {
  for (const entity of assertWorkspace().entities) {
    const index = entity.properties.findIndex(property => property.id === linkId);
    if (index >= 0) { entity.properties.splice(index, 1); refreshEventRuleEditor(`removed ${linkId}`); return; }
  }
  throw new Error(`Link unresolved: ${linkId}`);
}
function createEventRuleLink(rulesetId, role, subjectRef, targetRef) {
  const ruleset = rulesetMap().get(rulesetId);
  const subject = eventRuleIndex().get(subjectRef);
  if (!ruleset) throw new Error(`Ruleset unresolved: ${rulesetId}`);
  if (!subject) throw new Error(`subject unresolved: ${subjectRef}`);
  if (!eventRuleIndex().has(targetRef)) throw new Error(`target unresolved: ${targetRef}`);
  const subjectField = eventRuleEndpointField(ruleset, role);
  const targetField = eventRuleOtherField(subjectField);
  const value = { link_type_ref: ruleset.link_type_ref, parent_ref: null, child_ref: null, properties: {} };
  value[subjectField] = subjectRef;
  value[targetField] = targetRef;
  const duplicate = eventRuleLinks().some(entry => entry.property.ruleset_ref === ruleset.id && entry.value.parent_ref === value.parent_ref && entry.value.child_ref === value.child_ref);
  if (duplicate) { status(`${ruleset.name}: contract already exists`); return; }
  subject.owner.properties.push({ id: nextId('LINK'), property_type_ref: 'link', ruleset_ref: ruleset.id, status: 'unlocked', value });
  refreshEventRuleEditor(`created ${ruleset.name}`);
}
function applyEventRuleParameters(linkId, text) {
  const entry = eventRuleLinks().find(({ property }) => property.id === linkId);
  if (!entry) throw new Error(`Link unresolved: ${linkId}`);
  const parameters = text.trim() ? JSON.parse(text) : {};
  if (!parameters || Array.isArray(parameters) || typeof parameters !== 'object') throw new Error('JSON object required');
  entry.value.properties = parameters;
  refreshEventRuleEditor(`updated ${linkId}`);
}
function createEventRuleEffect(rulesetId) {
  const event = eventRulePropertyRecord(eventRuleEditor.eventRef, 'event');
  const effectRulesets = assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'effect');
  if (effectRulesets.length !== 1) throw new Error(`exactly one Effect Ruleset required, found ${effectRulesets.length}`);
  const linkRuleset = rulesetMap().get(rulesetId);
  if (!event || !linkRuleset) throw new Error('Event or Event Effect Ruleset unresolved');
  const name = $('#eventRuleNewEffectName').value.trim();
  const type = $('#eventRuleNewEffectType').value.trim();
  if (!type) { status('Effect type is required'); return; }
  const effectId = nextId('EFFECT');
  const effect = { id: effectId, property_type_ref: 'effect', ruleset_ref: effectRulesets[0].id, status: 'unlocked', value: { effect_type_ref: type, properties: {} } };
  if (name) effect.name = name;
  event.owner.properties.push(effect);
  const eventField = eventRuleEndpointField(linkRuleset, 'event');
  const linkValue = { link_type_ref: linkRuleset.link_type_ref, parent_ref: null, child_ref: null, properties: {} };
  linkValue[eventField] = eventRuleEditor.eventRef;
  linkValue[eventRuleOtherField(eventField)] = effectId;
  event.owner.properties.push({ id: nextId('LINK'), property_type_ref: 'link', ruleset_ref: linkRuleset.id, status: 'unlocked', value: linkValue });
  refreshEventRuleEditor(`created Effect ${name || effectId}`);
}

ensureEventRuleSection();
ensureEventRuleModal();
$('#eventRuleEditor').addEventListener('click', event => { if (event.target === $('#eventRuleEditor')) closeEventRuleEditor(); });
window.addEventListener('keydown', event => { if (event.key === 'Escape' && eventRuleEditor.eventRef) closeEventRuleEditor(); });

export const StructureEventRuleEditor = Object.freeze({
  state: eventRuleEditor,
  renderSection: renderEventRuleSection,
  open: openEventRuleEditor,
  close: closeEventRuleEditor,
  links: eventRuleLinks,
  subjectLinks: eventRuleSubjectLinks,
  endpointField: eventRuleEndpointField,
});
registerService('eventEditor', StructureEventRuleEditor);
