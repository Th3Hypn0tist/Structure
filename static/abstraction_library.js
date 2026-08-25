// Abstraction Library and canonical semantic export.
import { SDOM, Vec3 as V, state, $, status, assertWorkspace, viewSettings, gridSize, nextId, fetchJson, registerService, setSelection } from './structure_runtime.js';
import { viewForward } from './scene_view.js';
import { inspect, updateButtons, reportUiError } from './ui_controller.js';

const ABSTRACTION_VERSION = '1.1.0';
function canonicalSemanticPayload() {
  const source = assertWorkspace();
  return { entities: structuredClone(source.entities), node_types: structuredClone(source.node_types), rulesets: structuredClone(source.rulesets), color_spaces: structuredClone(source.color_spaces) };
}
function cwExportDocument() { return { version: assertWorkspace().version, ...canonicalSemanticPayload() }; }
function cwExportFilename() {
  const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return `Structure_CW_${timestamp}.json`;
}
function downloadJson(filename, value) {
  const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const link = SDOM.h('a', { className: 'ui-download-anchor', href: url, download: filename });
    SDOM.mount(document.body, link);
    link.click();
    link.remove();
  } finally { URL.revokeObjectURL(url); }
}
function exportCurrentCw() {
  const documentValue = cwExportDocument();
  const filename = cwExportFilename();
  downloadJson(filename, documentValue);
  status(`exported CW · ${documentValue.entities.length} entities · ${filename}`);
}
function openPublishAbstraction() {
  $('#abstractionId').value = '';
  $('#abstractionName').value = '';
  $('#publishAbstractionPopup').hidden = false;
  $('#abstractionId').focus();
}
function closePublishAbstraction() { $('#publishAbstractionPopup').hidden = true; }
async function publishCurrentAbstraction() {
  const id = $('#abstractionId').value.trim();
  const name = $('#abstractionName').value.trim();
  if (!id || !name) { status('Abstraction ID and name are required'); return; }
  await fetchJson('/api/abstractions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: ABSTRACTION_VERSION, id, name, ...canonicalSemanticPayload() }) });
  closePublishAbstraction();
  status(`published Abstraction ${id}`);
}
function abstractionListItem(abstraction) {
  return SDOM.button('', { className: 'abstraction-list-item', dataset: { abstractionRef: abstraction.id, abstractionName: abstraction.name } }, [
    SDOM.h('strong', { text: abstraction.name }), SDOM.h('code', { text: abstraction.id }), SDOM.h('small', { text: abstraction.version }),
  ]);
}
async function openMountAbstraction() {
  const abstractions = (await fetchJson('/api/abstractions')).abstractions;
  SDOM.replace($('#mountAbstractionList'), abstractions.length ? abstractions.map(abstractionListItem) : SDOM.h('div', { text: 'No published Abstractions' }));
  $('#mountAbstractionPopup').hidden = false;
}
function closeMountAbstraction() { $('#mountAbstractionPopup').hidden = true; }
function mountPublishedAbstraction(abstractionRef, abstractionName) {
  if (!abstractionRef || !abstractionName) throw new Error('Mount requires Abstraction reference and name');
  const position = V.add(assertWorkspace().camera.position, V.mul(viewForward(), 5));
  if (viewSettings().snap_to_grid) for (let axis = 0; axis < 3; axis++) position[axis] = Math.round(position[axis] / gridSize()) * gridSize();
  const entityId = nextId('ENTITY');
  const mountId = nextId('MOUNT');
  assertWorkspace().entities.push({
    id: entityId, name: abstractionName, entity_type_ref: null, status: 'unlocked', position,
    properties: [{ id: mountId, property_type_ref: 'mount', ruleset_ref: 'RULESET_MOUNT', status: 'unlocked', value: { abstraction_ref: abstractionRef, properties: {} } }],
  });
  setSelection([entityId]);
  closeMountAbstraction();
  inspect();
  updateButtons();
  status(`mounted Abstraction ${abstractionRef}`);
}
function install() {
  $('#exportCw').onclick = () => { try { exportCurrentCw(); } catch (error) { reportUiError(error); } };
  $('#confirmPublishAbstraction').onclick = () => publishCurrentAbstraction().catch(reportUiError);
  $('#cancelPublishAbstraction').onclick = closePublishAbstraction;
  $('#cancelMountAbstraction').onclick = closeMountAbstraction;
  $('#mountAbstractionList').addEventListener('click', event => {
    const button = event.target.closest('.abstraction-list-item');
    if (button) mountPublishedAbstraction(button.dataset.abstractionRef, button.dataset.abstractionName);
  });
}

export const StructureAbstractionLibrary = Object.freeze({
  version: ABSTRACTION_VERSION,
  canonicalSemanticPayload,
  exportCurrentCw,
  openPublish: openPublishAbstraction,
  publishCurrent: publishCurrentAbstraction,
  openMount: openMountAbstraction,
  mountPublished: mountPublishedAbstraction,
});
registerService('abstraction', StructureAbstractionLibrary);
window.addEventListener('load', install, { once: true });
