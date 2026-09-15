// Workspace 1.0 controls. Canonical authoring lives in CW-specific modules.
import {
  state, $, status, assertWorkspace,
  viewSettings, cameraSettings, linkSettings, eventSettings, fetchJson, maybeService,
  clearSelection,
} from './structure_runtime.js';
import { reportStructureError } from './ui_shell.js';

function inspect() { return maybeService('projection', 'renderControls'); }
function updateButtons() { return undefined; }
function toggleSelection() { return undefined; }
function clearLink() {
  state.linkSource = null;
  state.linkTarget = null;
}
function syncCatalog() { return undefined; }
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
  $('#propertyPanelSize').value = view.property_panel_size;
  $('#propertyPanelSizeValue').textContent = `${Number(view.property_panel_size).toFixed(2)}×`;
  $('#gridToggle').checked = view.grid_visible;
  $('#snapToggle').checked = view.snap_to_grid;
  for (const id of ['gridToggle', 'snapToggle']) $(`#${id}`).closest('.view-toggle').classList.toggle('active', $(`#${id}`).checked);
}
function syncProjectionUi() { maybeService('projection', 'renderControls'); }
async function loadBlankWorkspace() {
  state.workspace = (await fetchJson('/api/workspace/new')).workspace;
  assertWorkspace();
  clearSelection();
  state.selectedProjectionIds.clear();
  state.selectedProjectionPositions.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  state.lookAtEntityId = null;
  clearLink();
  syncSettings();
  syncProjectionUi();
  status('workspace ready');
}
async function saveWorkspace() {
  const workspace = assertWorkspace();
  state.workspace = (await fetchJson('/api/workspace', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(workspace),
  })).workspace;
  assertWorkspace();
  syncSettings();
  syncProjectionUi();
  status('workspace saved');
}
async function loadWorkspace() {
  state.workspace = (await fetchJson('/api/workspace')).workspace;
  assertWorkspace();
  clearSelection();
  state.selectedProjectionIds.clear();
  state.selectedProjectionPositions.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  state.lookAtEntityId = null;
  clearLink();
  syncSettings();
  syncProjectionUi();
  status('workspace loaded · attach CW sources as needed');
}
function reportUiError(error) {
  reportStructureError(error, { type: 'ui_action_error' });
  status(`error: ${error.message}`);
}
function bindUi() {
  $('#save').onclick = () => saveWorkspace().catch(reportUiError);
  $('#load').onclick = () => loadWorkspace().catch(reportUiError);
  $('#settingsButton').onclick = () => { $('#settings').hidden = !$('#settings').hidden; };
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
  $('#nodeMasterSize').oninput = event => {
    viewSettings().node_master_size = Number(event.target.value);
    $('#nodeMasterSizeValue').textContent = `${Number(event.target.value).toFixed(2)}×`;
  };
  $('#propertyPanelSize').oninput = event => {
    viewSettings().property_panel_size = Number(event.target.value);
    $('#propertyPanelSizeValue').textContent = `${Number(event.target.value).toFixed(2)}×`;
  };
  $('#gridToggle').onchange = event => { viewSettings().grid_visible = event.target.checked; syncSettings(); };
  $('#snapToggle').onchange = event => { viewSettings().snap_to_grid = event.target.checked; syncSettings(); };
}

export {
  inspect,
  updateButtons,
  toggleSelection,
  clearLink,
  syncCatalog,
  syncSettings,
  syncProjectionUi,
  loadBlankWorkspace,
  saveWorkspace,
  loadWorkspace,
  reportUiError,
  bindUi,
};
