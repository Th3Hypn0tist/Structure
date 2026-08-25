// Structure workspace actions. UI objects are owned by ui_shell.js.
// This module consumes the classic app integration surface during migration,
// but it is itself loaded through the native module graph.

export async function createBlankWorkspace() {
  const blank = (await fetchJson('/api/starting-scene')).workspace;
  blank.entities = [];
  ws = blank;
  assertWorkspace();
  selected.clear();
  activeEntityId = null;
  lookAtEntityId = null;
  hovered = null;
  clearLink();
  if (window.StructureSceneProjection?.reset) window.StructureSceneProjection.reset();
  syncCatalog();
  syncSettings();
  renderProjectionControls();
  syncEventRouteVisibility();
  inspect();
  updateButtons();
  status('new blank workspace · unsaved');
}

$('#newWorkspace').onclick = () => createBlankWorkspace().catch(reportUiError);
