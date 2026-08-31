// Inspector, workspace controls, and application UI state synchronization.
import {
  SDOM, Vec3 as V, state, $, status, assertWorkspace,
  viewSettings, cameraSettings, linkSettings, eventSettings, gridSize,
  rulesetMap, linkProperties, entityForCanonicalRef, nextId, fetchJson, maybeService,
  setSelection, clearSelection, toggleSelection as toggleSelectionState,
  installProjectionModel, projectionModel, ProjectionSource,
} from './structure_runtime.js';
import {
  viewForward, fitWorkspaceToView, cameraReference, syncCameraAnglesToActive,
} from './scene_view.js';
import { reportStructureError } from './ui_shell.js';

function inspect() {
  const root = $('#selection');
  const entities = assertWorkspace().entities.filter(entity => state.selected.has(entity.id));
  if (!entities.length) SDOM.replace(root, 'No selection');
  else {
    const nodes = [
      SDOM.h('div', { className: 'selection-count', text: `${entities.length} selected` }),
      SDOM.h('div', { className: 'selected-list' }, entities.map(entity => SDOM.h('code', { text: `${entity.id === state.activeEntityId ? '● ' : ''}${entity.id}` }))),
    ];
    if (entities.length === 1) {
      const entity = entities[0];
      for (const { property } of linkProperties().filter(({ property }) => entityForCanonicalRef(property.value.parent_ref)?.id === entity.id || entityForCanonicalRef(property.value.child_ref)?.id === entity.id)) {
        const ruleset = rulesetMap().get(property.ruleset_ref);
        if (!ruleset) throw new Error(`Ruleset unresolved: ${property.ruleset_ref}`);
        const remove = SDOM.button('×', { className: 'canonical-link-delete', title: `Delete ${property.id}`, on: { click: event => {
          event.preventDefault();
          event.stopPropagation();
          maybeService('deletion', 'deleteLink', property.id);
        } } });
        nodes.push(SDOM.h('div', { className: 'link-row canonical-delete-ready' }, [SDOM.h('span'), SDOM.h('span', {}, [`${ruleset.name}: `, SDOM.h('code', { text: `${property.value.parent_ref} → ${property.value.child_ref}` })]), remove]));
      }
    }
    SDOM.replace(root, nodes);
  }
  maybeService('entityEditor', 'render');
  maybeService('eventEditor', 'renderSection');
  maybeService('linkAuthoring', 'renderPanel');
}
function updateButtons() {
  $('#addLink').disabled = state.selected.size === 0;
  $('#addEvent').disabled = state.selected.size !== 1;
  $('#deleteEntity').disabled = state.selected.size === 0;
}
function toggleSelection(ids) {
  toggleSelectionState(ids);
  inspect();
  updateButtons();
}
function clearLink() {
  state.linkSource = null;
  state.linkTarget = null;
  maybeService('linkAuthoring', 'resetCreation');
  $('#linkTypePopup').hidden = true;
  status('ready');
}

function openEntityCreatePopup() {
  $('#newEntityName').value = '';
  $('#newEntityType').value = '';
  $('#newEntityDescription').value = '';
  $('#entityCreatePopup').hidden = false;
  $('#newEntityName').focus();
}
function createEntityFromPopup() {
  const name = $('#newEntityName').value.trim();
  if (!name) { status('Entity name is required'); return; }
  const entityTypeRef = $('#newEntityType').value || null;
  const description = $('#newEntityDescription').value;
  let index = 1;
  let id;
  const used = new Set(assertWorkspace().entities.map(entity => entity.id));
  do id = `ENTITY_${String(index++).padStart(3, '0')}`;
  while (used.has(id));
  const position = V.add(assertWorkspace().camera.position, V.mul(viewForward(), 5));
  if (viewSettings().snap_to_grid) for (let axis = 0; axis < 3; axis++) position[axis] = Math.round(position[axis] / gridSize()) * gridSize();
  assertWorkspace().entities.push({ id, name, entity_type_ref: entityTypeRef, description, status: 'unlocked', position, properties: [] });
  $('#entityCreatePopup').hidden = true;
  setSelection([id]);
  inspect();
  updateButtons();
  status(`created ${name}`);
}
function syncCatalog() {
  const rulesets = assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'link');
  SDOM.replace($('#rulesetView'), [SDOM.option('ALL', 'All Link Rulesets'), ...rulesets.map(ruleset => SDOM.option(ruleset.id, ruleset.name))]);
  $('#rulesetView').value = viewSettings().ruleset_ref;
  const types = [SDOM.option('', 'None'), ...assertWorkspace().node_types.map(type => SDOM.option(type.id, type.name))];
  SDOM.replace($('#newEntityType'), types.map(option => option.cloneNode(true)));
  SDOM.replace($('#entityType'), types);
}
function syncSettings() {
  const camera = cameraSettings();
  const links = linkSettings();
  const events = eventSettings();
  const view = viewSettings();
  $('#fov').value = assertWorkspace().camera.fov;
  $('#fovValue').value = `${Math.round(assertWorkspace().camera.fov)}°`;
  $('#moveSpeed').value = camera.movement_speed;
  $('#mouseSensitivity').value = camera.mouse_sensitivity;
  $('#wheelZoomSpeed').value = camera.wheel_zoom_speed;
  $('#dragPanSpeed').value = camera.drag_pan_speed;
  $('#anchorSpacing').value = links.anchor_spacing;
  $('#anchorOffset').value = links.anchor_offset;
  $('#baseLinkSpeed').value = links.base_flow_speed;
  $('#activeLinkSpeed').value = events.active_link_speed;
  $('#effectTravel').value = events.effect_travel_duration;
  $('#nodeMasterSize').value = view.node_master_size;
  $('#nodeMasterSizeValue').textContent = `${Number(view.node_master_size).toFixed(2)}×`;
  $('#gridToggle').checked = view.grid_visible;
  $('#snapToggle').checked = view.snap_to_grid;
  for (const id of ['gridToggle', 'snapToggle']) $(`#${id}`).closest('.view-toggle').classList.toggle('active', $(`#${id}`).checked);
  maybeService('playback', 'syncControls');
}
function syncProjectionUi() {
  maybeService('projection', 'renderControls');
  maybeService('projection', 'syncEventRouteVisibility');
}
async function loadStartingScene() {
  state.workspace = (await fetchJson('/api/starting-scene')).workspace;
  assertWorkspace();
  clearSelection();
  state.lookAtEntityId = null;
  clearLink();
  fitWorkspaceToView();
  syncCatalog();
  syncSettings();
  syncProjectionUi();
  inspect();
  updateButtons();
  status('starter scene loaded · fit to view');
}
async function loadStructureSelfProjection() {
  const model = (await fetchJson('/api/contracts/projection')).projection;
  installProjectionModel(model);
  if (projectionModel() !== model) throw new Error('projection model installation failed');
  return model;
}
async function saveWorkspace() {
  const workspace = assertWorkspace();
  const projection = projectionModel();
  if (projection) ProjectionSource.assertNotWorkspace(projection, workspace);
  state.workspace = (await fetchJson('/api/workspace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(workspace) })).workspace;
  assertWorkspace();
  syncCatalog();
  syncSettings();
  inspect();
  status('saved');
}
async function loadWorkspace() {
  state.workspace = (await fetchJson('/api/workspace')).workspace;
  assertWorkspace();
  state.lookAtEntityId = null;
  clearSelection();
  clearLink();
  syncCatalog();
  syncSettings();
  syncProjectionUi();
  inspect();
  updateButtons();
  status('loaded');
}
function reportUiError(error) {
  reportStructureError(error, { type: 'ui_action_error' });
  status(`error: ${error.message}`);
}
function bindUi() {
  $('#addEntity').onclick = openEntityCreatePopup;
  $('#createEntity').onclick = createEntityFromPopup;
  $('#cancelEntityCreate').onclick = () => { $('#entityCreatePopup').hidden = true; };
  $('#deleteEntity').onclick = () => maybeService('deletion', 'deleteSelectedEntities');
  $('#entityCreatePopup').addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target !== $('#newEntityDescription')) { event.preventDefault(); createEntityFromPopup(); }
  });
  $('#addEvent').onclick = () => { if (state.selected.size === 1) { $('#eventType').value = 'event'; $('#eventPopup').hidden = false; } };
  $('#cancelEvent').onclick = () => { $('#eventPopup').hidden = true; };
  $('#createEvent').onclick = () => {
    if (state.selected.size !== 1) return;
    const entity = assertWorkspace().entities.find(item => state.selected.has(item.id));
    const type = $('#eventType').value.trim();
    if (!entity || !type) { status('Event type is required'); return; }
    entity.properties.push({ id: nextId('EVENT'), property_type_ref: 'event', ruleset_ref: 'RULESET_EVENT', status: 'unlocked', value: { event_type_ref: type, properties: {} } });
    $('#eventPopup').hidden = true;
    status(`created Event on ${entity.id}`);
    inspect();
  };
  $('#rulesetView').onchange = event => {
    viewSettings().ruleset_ref = event.target.value;
    clearSelection();
    clearLink();
    inspect();
    updateButtons();
    maybeService('projection', 'renderControls');
  };
  $('#save').onclick = () => saveWorkspace().catch(reportUiError);
  $('#load').onclick = () => loadWorkspace().catch(reportUiError);
  $('#settingsButton').onclick = () => { $('#settings').hidden = !$('#settings').hidden; };
  $('#publishAbstraction').onclick = () => maybeService('abstraction', 'openPublish');
  $('#mountAbstraction').onclick = () => Promise.resolve(maybeService('abstraction', 'openMount')).catch(reportUiError);
  $('#fov').oninput = event => { assertWorkspace().camera.fov = Number(event.target.value); $('#fovValue').value = `${event.target.value}°`; };
  $('#moveSpeed').onchange = event => { cameraSettings().movement_speed = Number(event.target.value); };
  $('#mouseSensitivity').onchange = event => { cameraSettings().mouse_sensitivity = Number(event.target.value); };
  $('#wheelZoomSpeed').onchange = event => { cameraSettings().wheel_zoom_speed = Number(event.target.value); };
  $('#dragPanSpeed').onchange = event => { cameraSettings().drag_pan_speed = Number(event.target.value); };
  $('#anchorSpacing').onchange = event => { linkSettings().anchor_spacing = Number(event.target.value); };
  $('#anchorOffset').onchange = event => { linkSettings().anchor_offset = Number(event.target.value); };
  $('#baseLinkSpeed').onchange = event => { linkSettings().base_flow_speed = Number(event.target.value); };
  $('#activeLinkSpeed').onchange = event => { eventSettings().active_link_speed = Number(event.target.value); };
  $('#effectTravel').onchange = event => { eventSettings().effect_travel_duration = Number(event.target.value); };
  $('#nodeMasterSize').oninput = event => { viewSettings().node_master_size = Number(event.target.value); $('#nodeMasterSizeValue').textContent = `${Number(event.target.value).toFixed(2)}×`; };
  $('#gridToggle').onchange = event => { viewSettings().grid_visible = event.target.checked; syncSettings(); };
  $('#snapToggle').onchange = event => { viewSettings().snap_to_grid = event.target.checked; syncSettings(); };
  $('#setCameraDefault').onclick = () => {
    const camera = cameraSettings();
    camera.position = [...assertWorkspace().camera.position];
    camera.reference = [...cameraReference()];
    camera.yaw = assertWorkspace().camera.yaw;
    camera.pitch = assertWorkspace().camera.pitch;
    camera.fov = assertWorkspace().camera.fov;
    status('camera default set');
  };
  $('#resetCamera').onclick = () => {
    const camera = cameraSettings();
    state.lookAtEntityId = null;
    assertWorkspace().camera = { position: [...camera.position], reference: [...camera.reference], yaw: camera.yaw, pitch: camera.pitch, fov: camera.fov };
    syncCameraAnglesToActive();
    syncSettings();
    status('camera reset');
  };
}

export {
  inspect,
  updateButtons,
  toggleSelection,
  clearLink,
  syncCatalog,
  syncSettings,
  syncProjectionUi,
  loadStartingScene,
  loadStructureSelfProjection,
  saveWorkspace,
  loadWorkspace,
  reportUiError,
  bindUi,
};
