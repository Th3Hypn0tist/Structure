// Link authoring runtime. Link selection is UI state only; canonical mutations
// are applied to Link Properties after the full batch has passed preflight.

const linkAuthoring = {
  selectedLinks: new Set(),
  sourceRefs: [],
};

function linkAuthoringRecords() {
  return linkProperties();
}

function linkAuthoringRecord(ref) {
  return linkAuthoringRecords().find(({ property }) => property.id === ref) ?? null;
}

function linkAuthoringRulesets() {
  return assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'link');
}

function linkAuthoringCanonicalItems() {
  if (!ws) return [];
  return [...canonicalIndex().values()]
    .filter(item => item.kind === 'entity' || (item.kind === 'property' && item.propertyType !== 'link'))
    .sort((left, right) => linkAuthoringCanonicalLabel(left.ref).localeCompare(linkAuthoringCanonicalLabel(right.ref)));
}

function linkAuthoringCanonicalLabel(ref) {
  const item = canonicalIndex().get(ref);
  if (!item) return ref;
  if (item.kind === 'entity') return item.object.name;
  return `${item.owner.name} › ${propertyDisplayName(item.object, item.owner)}`;
}

function linkAuthoringCanonicalType(ref) {
  const item = canonicalIndex().get(ref);
  if (!item) return null;
  return item.kind === 'entity' ? 'entity' : item.propertyType;
}

function linkAuthoringRulesetColor(ruleset) {
  const colorSpace = colorSpaceMap().get(ruleset.color_space_ref);
  const rgb = colorSpace?.colors?.base;
  if (!Array.isArray(rgb) || rgb.length !== 3) return '#71839b';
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
  const panel = document.querySelector('#linkAuthoringPanel');
  if (!panel) return {};
  const changes = {};
  const ruleset = panel.querySelector('#linkBatchType');
  const target = panel.querySelector('#linkBatchTarget');
  const source = panel.querySelector('#linkBatchSource');
  if (ruleset?.dataset.dirty === 'true' && ruleset.value) changes.ruleset_ref = ruleset.value;
  if (target?.dataset.dirty === 'true' && target.value) changes.parent_ref = target.value;
  if (source?.dataset.dirty === 'true' && source.value) changes.child_ref = source.value;
  return changes;
}

function applyLinkBatchEdit() {
  const records = selectedLinkRecords();
  if (!records.length) return false;
  const changes = readBatchChanges();
  if (!Object.keys(changes).length) {
    status('no Link batch changes to apply');
    return false;
  }
  const drafts = preflightLinkDrafts(records.map(record => linkDraft(record, changes)));
  drafts.forEach((draft, index) => commitLinkDraft(records[index], draft));
  resetDeletionRuntimeProjection();
  inspect();
  status(`updated ${drafts.length} Link${drafts.length === 1 ? '' : 's'}`);
  return true;
}

function deleteSelectedLinksBatch() {
  const records = selectedLinkRecords();
  if (!records.length) return false;
  const linkIds = new Set(records.map(({ property }) => property.id));
  const blockers = deletionBlockers(linkIds, new Set(), linkIds, linkIds);
  if (deletionBlocked(`${linkIds.size} selected Links`, blockers)) return false;
  const removed = removeCanonicalLinks(linkIds);
  linkAuthoring.selectedLinks.clear();
  resetDeletionRuntimeProjection();
  inspect();
  status(`deleted ${removed} selected Link${removed === 1 ? '' : 's'}`);
  return true;
}

function linkAuthoringNextIds(count) {
  const used = new Set([
    ...assertWorkspace().entities.map(entity => entity.id),
    ...assertWorkspace().entities.flatMap(entity => entity.properties.map(property => property.id)),
  ]);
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

function batchCreationSources() {
  return linkAuthoring.sourceRefs.filter(ref => ref !== linkTarget);
}

function rulesetAcceptsBatchCreation(ruleset) {
  const sources = batchCreationSources();
  if (!sources.length || !linkTarget) return false;
  return sources.every((sourceRef, index) => {
    try {
      validateLinkDraft({
        id: `PREFLIGHT_LINK_${index}`,
        property_type_ref: 'link',
        ruleset_ref: ruleset.id,
        status: 'unlocked',
        value: { link_type_ref: ruleset.link_type_ref, parent_ref: linkTarget, child_ref: sourceRef, properties: {} },
      });
      return true;
    } catch (_) {
      return false;
    }
  });
}

function openBatchLinkTypePopup() {
  const sources = batchCreationSources();
  if (!sources.length) {
    status('Link target must leave at least one source Entity');
    linkTarget = null;
    return;
  }
  $('#linkEndpoints').textContent = `${sources.length} source${sources.length === 1 ? '' : 's'} → ${linkTarget}`;
  const rulesets = linkAuthoringRulesets().filter(rulesetAcceptsBatchCreation);
  if (!rulesets.length) {
    status('no Link Ruleset accepts the selected Entity endpoints');
    linkTarget = null;
    return;
  }
  const root = $('#linkTypeButtons');
  root.replaceChildren();
  for (const ruleset of rulesets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.ruleset = ruleset.id;
    button.textContent = ruleset.name;
    button.style.borderColor = linkAuthoringRulesetColor(ruleset);
    button.addEventListener('click', () => createBatchLinks(ruleset.id));
    root.appendChild(button);
  }
  $('#linkTypePopup').hidden = false;
}

function createBatchLinks(rulesetRef) {
  const ruleset = rulesetMap().get(rulesetRef);
  if (!ruleset || ruleset.property_type_ref !== 'link') throw new Error(`Link Ruleset unresolved: ${rulesetRef}`);
  const sources = batchCreationSources();
  if (!sources.length) throw new Error('batch Link creation requires at least one non-target source');
  const ids = linkAuthoringNextIds(sources.length);
  const drafts = sources.map((sourceRef, index) => ({
    id: ids[index],
    property_type_ref: 'link',
    ruleset_ref: ruleset.id,
    status: 'unlocked',
    value: {
      link_type_ref: ruleset.link_type_ref,
      parent_ref: linkTarget,
      child_ref: sourceRef,
      properties: {},
    },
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

function createCanonicalOption(value, text) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = text;
  return option;
}

function populateCanonicalSelect(select, commonRef) {
  select.replaceChildren(createCanonicalOption('', commonRef ? '— keep current —' : '— mixed / keep current —'));
  for (const item of linkAuthoringCanonicalItems()) select.appendChild(createCanonicalOption(item.ref, linkAuthoringCanonicalLabel(item.ref)));
  if (commonRef) select.value = commonRef;
  select.addEventListener('change', () => { select.dataset.dirty = 'true'; });
}

function populateRulesetSelect(select, commonRulesetRef) {
  select.replaceChildren(createCanonicalOption('', commonRulesetRef ? '— keep current —' : '— mixed / keep current —'));
  for (const ruleset of linkAuthoringRulesets()) select.appendChild(createCanonicalOption(ruleset.id, ruleset.name));
  if (commonRulesetRef) select.value = commonRulesetRef;
  select.addEventListener('change', () => { select.dataset.dirty = 'true'; });
}

function renderLinkBatchEditor(records) {
  const editor = document.querySelector('#linkBatchEditor');
  if (!editor) return;
  editor.hidden = !records.length;
  if (!records.length) return;
  const count = editor.querySelector('#linkBatchCount');
  count.textContent = `${records.length} selected`;
  const commonRuleset = commonSelectedValue(records, record => record.property.ruleset_ref);
  const commonTarget = commonSelectedValue(records, record => record.property.value.parent_ref);
  const commonSource = commonSelectedValue(records, record => record.property.value.child_ref);
  populateRulesetSelect(editor.querySelector('#linkBatchType'), commonRuleset);
  populateCanonicalSelect(editor.querySelector('#linkBatchTarget'), commonTarget);
  populateCanonicalSelect(editor.querySelector('#linkBatchSource'), commonSource);
}

function renderLinkAuthoringList() {
  const root = document.querySelector('#linkAuthoringList');
  if (!root || !ws) return;
  reconcileSelectedLinks();
  root.replaceChildren();
  const records = linkAuthoringRecords();
  if (!records.length) {
    const empty = document.createElement('div');
    empty.className = 'link-authoring-empty';
    empty.textContent = 'No Links';
    root.appendChild(empty);
    return;
  }
  for (const { property } of records) {
    const ruleset = rulesetMap().get(property.ruleset_ref);
    if (!ruleset) throw new Error(`Ruleset unresolved: ${property.ruleset_ref}`);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'link-authoring-row';
    row.classList.toggle('selected', linkAuthoring.selectedLinks.has(property.id));
    row.dataset.linkRef = property.id;

    const marker = document.createElement('span');
    marker.className = 'link-authoring-marker';
    marker.style.background = linkAuthoringRulesetColor(ruleset);

    const body = document.createElement('span');
    body.className = 'link-authoring-row-body';
    const head = document.createElement('span');
    head.className = 'link-authoring-row-head';
    const name = document.createElement('strong');
    name.textContent = ruleset.name;
    const id = document.createElement('code');
    id.textContent = property.id;
    head.append(name, id);
    const endpoints = document.createElement('small');
    endpoints.textContent = `${linkAuthoringCanonicalLabel(property.value.child_ref)} → ${linkAuthoringCanonicalLabel(property.value.parent_ref)}`;
    body.append(head, endpoints);
    row.append(marker, body);
    row.addEventListener('click', () => toggleSelectedLink(property.id));
    root.appendChild(row);
  }
}

function renderLinkAuthoringPanel() {
  const panel = document.querySelector('#linkAuthoringPanel');
  if (!panel || panel.hidden || !ws) return;
  renderLinkAuthoringList();
  renderLinkBatchEditor(selectedLinkRecords());
  panel.querySelector('#clearLinkSelection').disabled = linkAuthoring.selectedLinks.size === 0;
}

function ensureLinkAuthoringStyles() {
  if (document.querySelector('#linkAuthoringStyles')) return;
  const style = document.createElement('style');
  style.id = 'linkAuthoringStyles';
  style.textContent = `
    #linkAuthoringPanel{position:fixed;left:354px;top:var(--toolbar-clearance);z-index:18;display:grid;grid-template-rows:auto minmax(120px,1fr) auto;gap:8px;width:390px;max-height:calc(100vh - var(--toolbar-clearance) - 12px);box-sizing:border-box;padding:10px;background:#0d131dee;border:1px solid #2a374a;border-radius:8px;backdrop-filter:blur(9px);box-shadow:0 12px 40px #0008}#linkAuthoringPanel[hidden]{display:none}.link-authoring-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.link-authoring-head h3{margin:0}.link-authoring-head-actions{display:flex;gap:5px}.link-authoring-head-actions button{padding:3px 7px;font-size:10px}.link-authoring-list{min-height:0;overflow:auto;display:grid;align-content:start;gap:4px}.link-authoring-row{display:grid;grid-template-columns:8px minmax(0,1fr);gap:8px;width:100%;padding:7px;text-align:left;background:#0a1019;border-color:#26354a}.link-authoring-row:hover{background:#121c2a}.link-authoring-row.selected{outline:2px solid #5ca6ff;background:#16283f}.link-authoring-marker{width:7px;height:100%;min-height:30px;border-radius:3px}.link-authoring-row-body{display:grid;gap:3px;min-width:0}.link-authoring-row-head{display:flex;justify-content:space-between;gap:8px;min-width:0}.link-authoring-row-head strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.link-authoring-row-head code{color:#70849d;font-size:9px}.link-authoring-row small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#8193a9}.link-authoring-empty{padding:14px;border:1px dashed #2c394b;border-radius:6px;color:#708197;text-align:center}.link-batch-editor{display:grid;gap:6px;padding-top:8px;border-top:1px solid #2a374a}.link-batch-editor[hidden]{display:none}.link-batch-summary{display:flex;justify-content:space-between;align-items:center;color:#9fb2ca;font-size:10px;font-weight:900;letter-spacing:.08em;text-transform:uppercase}.link-batch-editor label{display:grid;grid-template-columns:58px minmax(0,1fr);gap:7px;align-items:center;color:#8fa1b7;font-size:10px}.link-batch-editor select{min-width:0;width:100%}.link-batch-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}.link-batch-actions .danger{background:#281517;border-color:#643331;color:#f08a7e}#linkPanelButton.active{outline:2px solid #5ca6ff;background:#203757}@media(max-width:980px){#linkAuthoringPanel{left:6px;right:6px;top:calc(var(--toolbar-clearance) + 6px);width:auto;max-height:calc(100vh - var(--toolbar-clearance) - 12px)}}
  `;
  document.head.appendChild(style);
}

function ensureLinkAuthoringUi() {
  ensureLinkAuthoringStyles();
  if (!document.querySelector('#linkPanelButton')) {
    const button = document.createElement('button');
    button.id = 'linkPanelButton';
    button.type = 'button';
    button.textContent = 'Links';
    const group = document.querySelector('.tool-group');
    if (!group?.parentNode) throw new Error('Add Property toolbar group missing');
    group.parentNode.insertBefore(button, group.nextSibling);
    button.addEventListener('click', () => {
      const panel = document.querySelector('#linkAuthoringPanel');
      panel.hidden = !panel.hidden;
      button.classList.toggle('active', !panel.hidden);
      renderLinkAuthoringPanel();
    });
  }
  if (!document.querySelector('#linkAuthoringPanel')) {
    const panel = document.createElement('aside');
    panel.id = 'linkAuthoringPanel';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="link-authoring-head"><h3>Links</h3><div class="link-authoring-head-actions"><button id="clearLinkSelection" type="button">Clear</button><button id="closeLinkPanel" type="button">×</button></div></div>
      <div id="linkAuthoringList" class="link-authoring-list"></div>
      <section id="linkBatchEditor" class="link-batch-editor" hidden>
        <div class="link-batch-summary"><span>Batch edit</span><b id="linkBatchCount">0 selected</b></div>
        <label>Type <select id="linkBatchType"></select></label>
        <label>Target <select id="linkBatchTarget"></select></label>
        <label>Source <select id="linkBatchSource"></select></label>
        <div class="link-batch-actions"><button id="applyLinkBatch" type="button">Apply</button><button id="deleteLinkBatch" class="danger" type="button">Delete selected</button></div>
      </section>`;
    document.body.appendChild(panel);
    panel.querySelector('#clearLinkSelection').addEventListener('click', () => { linkAuthoring.selectedLinks.clear(); renderLinkAuthoringPanel(); });
    panel.querySelector('#closeLinkPanel').addEventListener('click', () => {
      panel.hidden = true;
      document.querySelector('#linkPanelButton')?.classList.remove('active');
    });
    panel.querySelector('#applyLinkBatch').addEventListener('click', () => {
      try { applyLinkBatchEdit(); } catch (error) { reportUiError(error); }
    });
    panel.querySelector('#deleteLinkBatch').addEventListener('click', () => {
      try { deleteSelectedLinksBatch(); } catch (error) { reportUiError(error); }
    });
  }
}

const linkAuthoringUpdateButtonsBase = updateButtons;
updateButtons = function updateButtonsWithBatchLinks() {
  linkAuthoringUpdateButtonsBase();
  $('#addLink').disabled = selected.size === 0;
};

const linkAuthoringInspectBase = inspect;
inspect = function inspectWithLinkAuthoring() {
  linkAuthoringInspectBase();
  renderLinkAuthoringPanel();
};

const linkAuthoringClearLinkBase = clearLink;
clearLink = function clearLinkWithBatchSource() {
  linkAuthoring.sourceRefs = [];
  linkAuthoringClearLinkBase();
};

openLinkTypePopup = openBatchLinkTypePopup;
createLink = createBatchLinks;

window.addEventListener('load', () => {
  ensureLinkAuthoringUi();
  $('#addLink').onclick = beginBatchLinkCreation;
  updateButtons();
});

window.StructureLinkAuthoring = {
  state: linkAuthoring,
  toggleSelectedLink,
  selectedLinkRecords,
  validateLinkDraft,
  preflightLinkDrafts,
  applyLinkBatchEdit,
  deleteSelectedLinksBatch,
  beginBatchLinkCreation,
  createBatchLinks,
  renderLinkAuthoringPanel,
};
