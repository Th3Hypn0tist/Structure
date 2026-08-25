// Structure workspace actions. UI objects are owned by ui_shell.js.
import { state, $, status, fetchJson, assertWorkspace, clearSelection, maybeService } from './structure_runtime.js';
import { clearLink, syncCatalog, syncSettings, syncProjectionUi, inspect, updateButtons, reportUiError } from './ui_controller.js';

export async function createBlankWorkspace() {
  const blank = (await fetchJson('/api/starting-scene')).workspace;
  blank.entities = [];
  state.workspace = blank;
  assertWorkspace();
  clearSelection();
  state.lookAtEntityId = null;
  state.hovered = null;
  clearLink();
  maybeService('causal', 'clear');
  syncCatalog();
  syncSettings();
  syncProjectionUi();
  inspect();
  updateButtons();
  status('new blank workspace · unsaved');
}

$('#newWorkspace').onclick = () => createBlankWorkspace().catch(reportUiError);
