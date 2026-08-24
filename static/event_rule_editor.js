// Event Rule Editor. Ruleset semantic_roles are the editor schema. Every edit
// writes canonical Properties; there is no parallel Event rule model.
const eventRuleEditor = { eventRef: null };
const eventUi = () => window.SDOM;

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
  const ui = eventUi();
  const item = eventRuleIndex().get(ref);
  if (!item) throw new Error(`canonical target unresolved: ${ref}`);
  const prefix = item.kind === 'entity' ? '' : `${item.owner.name} › `;
  const type = item.kind === 'entity' ? 'ENTITY' : String(item.type).toUpperCase();
  return ui.h('span', { className: 'event-rule-target' }, [ui.h('strong', { text: prefix + item.label }), ui.h('small', { text: type })]);
}
function eventRuleSelect(ruleset, role, subjectRef) {
  const ui = eventUi();
  const select = ui.select({ dataset: { eventRuleSelect: ruleset.id, role, subject: subjectRef } });
  ui.replace(select, [ui.option('', 'Select canonical target…'), ...eventRuleCandidates(ruleset, role, subjectRef).map(item => {
    const prefix = item.kind === 'entity' ? '' : `${item.owner.name} › `;
    const type = item.kind === 'entity' ? 'ENTITY' : String(item.type).toUpperCase();
    return ui.option(item.ref, `${prefix}${item.label} [${type}]`);
  })]);
  return select;
}
function eventRuleRelationNode(entry, ruleset, role) {
  const ui = eventUi();
  const targetRef = entry.value[eventRuleOtherField(eventRuleEndpointField(ruleset, role))];
  const parameters = ui.textarea({ dataset: { eventRuleParameters: entry.property.id }, value: JSON.stringify(entry.value.properties, null, 2) });
  return ui.h('div', { className: 'event-rule-relation' }, [
    ui.h('div', { className: 'event-rule-relation-main' }, [eventRuleTargetNode(targetRef), ui.button('×', { className: 'event-rule-remove', on: { click: () => removeEventRuleLink(entry.property.id) } })]),
    ui.h('details', {}, [ui.h('summary', { text: 'parameters' }), parameters, ui.button('Apply', { on: { click: () => applyEventRuleParameters(entry.property.id, parameters.value) } })]),
  ]);
}
function eventRuleGroupNode(ruleset, role, subjectRef) {
  const ui = eventUi();
  const relations = eventRuleSubjectLinks(ruleset, role, subjectRef);
  const select = eventRuleSelect(ruleset, role, subjectRef);
  return ui.h('section', { className: 'event-rule-group' }, [
    ui.h('header', {}, [ui.h('span', { text: ruleset.name }), ui.h('b', { text: String(relations.length) })]),
    relations.length ? relations.map(entry => eventRuleRelationNode(entry, ruleset, role)) : ui.h('div', { className: 'event-rule-empty', text: 'No contract yet' }),
    ui.h('div', { className: 'event-rule-add' }, [select, ui.button('+', { on: { click: () => { if (select.value) createEventRuleLink(ruleset.id, role, subjectRef, select.value); } } })]),
  ]);
}
function eventRuleSummary(eventRef) {
  const incoming = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'child_ref').reduce((count, ruleset) => count + eventRuleSubjectLinks(ruleset, 'event', eventRef).length, 0);
  const effects = eventRuleEffectLinkRulesets().reduce((count, ruleset) => count + eventRuleSubjectLinks(ruleset, 'event', eventRef).length, 0);
  const outgoing = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'parent_ref' && eventRuleOtherRole(ruleset, 'event') !== 'effect').reduce((count, ruleset) => count + eventRuleSubjectLinks(ruleset, 'event', eventRef).length, 0);
  return { incoming, effects, outgoing };
}
function eventRuleEffectNode(entry, ruleset) {
  const ui = eventUi();
  const effectRef = entry.value[eventRuleOtherField(eventRuleEndpointField(ruleset, 'event'))];
  const record = eventRulePropertyRecord(effectRef, 'effect');
  if (!record) throw new Error(`Effect unresolved: ${effectRef}`);
  const property = record.property;
  const name = ui.input({ value: property.name ?? '', on: { change: event => {
    const value = event.target.value.trim();
    if (value) property.name = value; else delete property.name;
    renderEventRuleModal();
  } } });
  const type = ui.input({ value: property.value.effect_type_ref, on: { change: event => {
    const value = event.target.value.trim();
    if (!value) { status('Effect type is required'); renderEventRuleModal(); return; }
    property.value.effect_type_ref = value;
    renderEventRuleModal();
  } } });
  return ui.h('article', { className: 'event-rule-effect' }, [
    ui.h('header', {}, [ui.h('span', {}, [ui.h('strong', { text: propertyDisplayName(property, record.owner) }), ui.h('code', { text: property.id })]), ui.button('×', { className: 'event-rule-remove', on: { click: () => removeEventRuleLink(entry.property.id) } })]),
    ui.h('div', { className: 'event-rule-effect-fields' }, [ui.field('Name', name), ui.field('Type', type)]),
    ui.h('div', { className: 'event-rule-effect-targets' }, eventRuleEffectTargetRulesets().map(targetRuleset => eventRuleGroupNode(targetRuleset, 'effect', property.id))),
  ]);
}
function eventRuleEffectComposerNode(eventRef) {
  const ui = eventUi();
  const rulesets = eventRuleEffectLinkRulesets();
  if (rulesets.length !== 1) throw new Error(`Event editor requires exactly one Event → Effect Ruleset, found ${rulesets.length}`);
  const ruleset = rulesets[0];
  const existing = eventRuleCandidates(ruleset, 'event', eventRef).filter(item => item.kind === 'property' && item.type === 'effect');
  const existingSelect = ui.select({ id: 'eventRuleExistingEffect' });
  ui.replace(existingSelect, [ui.option('', 'Select Effect…'), ...existing.map(item => ui.option(item.ref, `${item.owner.name} › ${item.label}`))]);
  const name = ui.input({ id: 'eventRuleNewEffectName', placeholder: 'Name' });
  const type = ui.input({ id: 'eventRuleNewEffectType', placeholder: 'Effect type' });
  return ui.h('div', { className: 'event-rule-composer' }, [
    ui.h('small', { text: 'Link existing Effect' }),
    ui.h('div', { className: 'event-rule-add' }, [existingSelect, ui.button('+', { on: { click: () => { if (existingSelect.value) createEventRuleLink(ruleset.id, 'event', eventRef, existingSelect.value); } } })]),
    ui.h('small', { text: 'Create Effect' }),
    ui.h('div', { className: 'event-rule-new-effect' }, [name, type, ui.button('Create + link', { on: { click: () => createEventRuleEffect(ruleset.id) } })]),
  ]);
}

function ensureEventRuleSection() {
  if (document.querySelector('#eventRuleSection')) return;
  const relations = document.querySelector('.entity-info-section[data-info-section="relations"]');
  if (!relations) throw new Error('relations section missing');
  const ui = eventUi();
  const heading = ui.button('Event Rules', { className: 'entity-info-heading', dataset: { infoSectionToggle: 'event-rules' }, attrs: { 'aria-expanded': 'true' } });
  const section = ui.h('section', { id: 'eventRuleSection', className: 'entity-info-section', dataset: { infoSection: 'event-rules' } }, [heading, ui.h('div', { className: 'entity-info-body' }, [ui.h('div', { id: 'eventRuleList' })])]);
  relations.before(section);
  bindInfoSectionToggle(heading);
}
function eventRuleListEntry(entity, property) {
  const ui = eventUi();
  const summary = eventRuleSummary(property.id);
  const open = ui.button('', { className: 'event-rule-list-button', on: { click: () => openEventRuleEditor(property.id) } }, [
    ui.h('span', {}, [ui.h('strong', { text: propertyDisplayName(property, entity) }), ui.h('code', { text: property.id })]),
    ui.h('small', { text: `${summary.incoming} in · ${summary.effects} effects · ${summary.outgoing} out` }),
    ui.h('b', { text: 'EDIT' }),
  ]);
  const remove = ui.button('×', {
    className: 'canonical-event-delete',
    title: `Delete ${property.id}`,
    on: { click: event => { event.preventDefault(); event.stopPropagation(); window.StructureCanonicalDeletion.deleteEvent(property.id); } },
  });
  return ui.h('div', { className: 'canonical-event-list-entry' }, [open, remove]);
}
function renderEventRuleSection() {
  const section = document.querySelector('#eventRuleSection');
  const list = document.querySelector('#eventRuleList');
  if (!section || !list || !ws) return;
  const ui = eventUi();
  const entity = selectedEntityForEditor();
  if (!entity) { ui.replace(list, ui.h('div', { className: 'event-rule-empty', text: 'Select one Entity' })); return; }
  const collapsed = infoSectionCollapsed(entity.id, 'event-rules');
  section.classList.toggle('collapsed', collapsed);
  section.querySelector('.entity-info-heading').setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  const events = entity.properties.filter(property => property.property_type_ref === 'event');
  ui.replace(list, events.length ? events.map(property => eventRuleListEntry(entity, property)) : ui.h('div', { className: 'event-rule-empty', text: 'No Event Properties' }));
}
function ensureEventRuleModal() {
  if (document.querySelector('#eventRuleEditor')) return;
  eventUi().mount(document.body, eventUi().h('div', { id: 'eventRuleEditor', hidden: true }));
}
function eventRuleTitle(label, description) { return eventUi().h('div', { className: 'event-rule-title' }, [eventUi().h('b', { text: label }), eventUi().h('span', { text: description })]); }
function renderEventRuleModal() {
  const ui = eventUi();
  const modal = $('#eventRuleEditor');
  const record = eventRulePropertyRecord(eventRuleEditor.eventRef, 'event');
  if (!record) throw new Error(`Event unresolved: ${eventRuleEditor.eventRef}`);
  const property = record.property;
  const summary = eventRuleSummary(property.id);
  const incomingRulesets = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'child_ref');
  const outgoingRulesets = eventRuleEventRulesets().filter(ruleset => eventRuleEndpointField(ruleset, 'event') === 'parent_ref' && eventRuleOtherRole(ruleset, 'event') !== 'effect');
  const effects = eventRuleEffectLinkRulesets().flatMap(ruleset => eventRuleSubjectLinks(ruleset, 'event', property.id).map(entry => ({ ruleset, entry })));
  const eventName = ui.input({ value: property.name ?? '', placeholder: propertyDisplayName(property, record.owner), on: { change: event => {
    const value = event.target.value.trim();
    if (value) property.name = value; else delete property.name;
    renderEventRuleSection();
    renderEventRuleModal();
  } } });
  const eventType = ui.input({ value: property.value.event_type_ref, on: { change: event => {
    const value = event.target.value.trim();
    if (!value) { status('Event type is required'); renderEventRuleModal(); return; }
    property.value.event_type_ref = value;
    renderEventRuleModal();
  } } });
  const shell = ui.h('div', { className: 'event-rule-shell' }, [
    ui.h('header', { className: 'event-rule-head' }, [
      ui.h('div', {}, [ui.h('span', { className: 'event-rule-kicker', text: 'EVENT RULE EDITOR' }), ui.h('h2', { text: propertyDisplayName(property, record.owner) }), ui.h('code', { text: property.id })]),
      ui.h('div', { className: 'event-rule-counts' }, [ui.h('span', { text: `${summary.incoming} IN` }), ui.h('span', { text: `${summary.effects} EFFECTS` }), ui.h('span', { text: `${summary.outgoing} OUT` })]),
      ui.h('div', { className: 'event-rule-actions' }, [ui.button('▶ Fire', { on: { click: () => triggerCausalProjection(property.id) } }), ui.button('Close', { on: { click: closeEventRuleEditor } })]),
    ]),
    ui.h('div', { className: 'event-rule-flow' }, [
      ui.h('section', { className: 'event-rule-column' }, [eventRuleTitle('IN', 'What may reach or qualify this Event'), incomingRulesets.map(ruleset => eventRuleGroupNode(ruleset, 'event', property.id))]),
      ui.h('section', { className: 'event-rule-column core' }, [
        eventRuleTitle('EVENT', 'Canonical Event Property'),
        ui.h('div', { className: 'event-rule-core' }, [ui.field('Name', eventName), ui.field('Type', eventType), ui.h('small', {}, ['owner ', ui.h('code', { text: record.owner.id })])]),
        ui.h('div', { className: 'event-rule-effects-heading' }, [ui.h('span', { text: 'EFFECTS' }), ui.h('b', { text: String(effects.length) })]),
        effects.length ? effects.map(({ entry, ruleset }) => eventRuleEffectNode(entry, ruleset)) : ui.h('div', { className: 'event-rule-empty', text: 'No Effect contract yet' }),
        eventRuleEffectComposerNode(property.id),
      ]),
      ui.h('section', { className: 'event-rule-column' }, [eventRuleTitle('OUT', 'What this Event exposes directly'), outgoingRulesets.map(ruleset => eventRuleGroupNode(ruleset, 'event', property.id))]),
    ]),
  ]);
  ui.replace(modal, shell);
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
  eventUi().replace(modal);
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
