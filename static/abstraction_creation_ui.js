import {
  SDOM, state, $, status, assertWorkspace, fetchJson, registerService,
} from './structure_runtime.js';
import { reportUiError } from './ui_controller.js';

const { h, button, row, dialog, mount } = SDOM;

const createButton = button('Create Abstraction', { id: 'createAbstraction' });
const previewContent = h('div', { id: 'abstractionCreatePreview', className: 'abstraction-create-preview' });
const previewDialog = dialog({
  id: 'createAbstractionPopup',
  title: 'Create Abstraction · Preview',
  children: [
    previewContent,
    h('small', {
      className: 'muted',
      text: 'Preview is derived from canonical Workspace semantics. No canonical mutation is performed until a future explicit commit step passes all boundary checks.',
    }),
    row([button('Close', { id: 'closeCreateAbstraction' })], { className: 'popup-buttons' }),
  ],
});

function detailList(title, items, renderItem) {
  return h('section', { className: 'abstraction-preview-section' }, [
    h('h4', { text: `${title} (${items.length})` }),
    items.length
      ? h('div', { className: 'abstraction-preview-list' }, items.map(renderItem))
      : h('div', { className: 'muted', text: 'None' }),
  ]);
}

function renderCrossing(item) {
  const policy = item.boundary_policy == null ? 'NO POLICY' : JSON.stringify(item.boundary_policy);
  return h('div', { className: 'abstraction-preview-row' }, [
    h('strong', { text: item.direction.toUpperCase() }),
    h('code', { text: item.property_id }),
    h('span', { text: `${item.reference_field} → ` }),
    h('code', { text: item.reference_ref }),
    h('small', { className: item.boundary_policy == null ? 'abstraction-preview-blocking' : 'muted', text: policy }),
  ]);
}

function renderRequirement(item) {
  return h('div', { className: 'abstraction-preview-row' }, [
    h('strong', { text: 'INPUT REQUIRED' }),
    h('code', { text: `${item.entity_id}:${item.requirement_id}` }),
    h('span', { text: `${item.link_type_ref} · ${item.self_role} · ${item.internal_count}/${item.min}` }),
  ]);
}

function renderIssue(item) {
  const text = item.kind === 'missing_boundary_policy'
    ? `${item.direction} ${item.property_id} · ${item.ruleset_id} has no boundary policy`
    : item.kind === 'coordinate_space_crossing'
      ? `${item.entity_id} coordinate_space_ref → ${item.coordinate_space_ref}`
      : JSON.stringify(item);
  return h('div', { className: 'abstraction-preview-row abstraction-preview-blocking' }, [
    h('strong', { text: 'BLOCKS COMMIT' }),
    h('span', { text }),
  ]);
}

function renderPreview(preview) {
  const incoming = preview.boundary?.incoming ?? [];
  const outgoing = preview.boundary?.outgoing ?? [];
  const requiredInputs = preview.boundary?.required_inputs ?? [];
  const issues = preview.issues ?? [];
  const closure = preview.semantic_closure ?? { node_type_ids: [], ruleset_ids: [], color_space_ids: [] };
  SDOM.replace(previewContent, [
    h('div', { className: preview.can_commit ? 'abstraction-preview-ready' : 'abstraction-preview-blocking' }, [
      h('strong', { text: preview.can_commit ? 'BOUNDARY READY' : 'BOUNDARY UNRESOLVED' }),
      h('span', { text: ` · ${preview.internal.entity_ids.length} Entities · ${preview.internal.canonical_ref_count} canonical refs` }),
    ]),
    detailList('Internal Entities', preview.internal.entity_ids, id => h('code', { text: id })),
    detailList('Incoming boundary', incoming, renderCrossing),
    detailList('Outgoing boundary', outgoing, renderCrossing),
    detailList('Required Inputs', requiredInputs, renderRequirement),
    detailList('Blocking issues', issues, renderIssue),
    h('section', { className: 'abstraction-preview-section' }, [
      h('h4', { text: 'Minimal semantic closure' }),
      h('div', {}, ['NodeTypes: ', h('code', { text: closure.node_type_ids.join(', ') || 'none' })]),
      h('div', {}, ['Rulesets: ', h('code', { text: closure.ruleset_ids.join(', ') || 'none' })]),
      h('div', {}, ['ColorSpaces: ', h('code', { text: closure.color_space_ids.join(', ') || 'none' })]),
    ]),
  ]);
}

async function openPreview() {
  const selectedEntityIds = [...state.selected];
  if (!selectedEntityIds.length) {
    status('Select at least one Entity to create an Abstraction');
    return;
  }
  const payload = await fetchJson('/api/abstractions/preview', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ workspace: assertWorkspace(), selected_entity_ids: selectedEntityIds }),
  });
  renderPreview(payload.preview);
  previewDialog.hidden = false;
  status(payload.preview.can_commit ? 'Abstraction boundary preview ready' : 'Abstraction boundary has unresolved issues');
}

function closePreview() { previewDialog.hidden = true; }

function install() {
  const toolbar = $('#toolbar');
  const publish = $('#publishAbstraction');
  toolbar.insertBefore(createButton, publish);
  mount(document.body, previewDialog);
  createButton.addEventListener('click', () => openPreview().catch(reportUiError));
  $('#closeCreateAbstraction').addEventListener('click', closePreview);
}

export const StructureAbstractionCreationUi = Object.freeze({ openPreview, closePreview, renderPreview });
registerService('abstractionCreationUi', StructureAbstractionCreationUi);
window.addEventListener('load', install, { once: true });
