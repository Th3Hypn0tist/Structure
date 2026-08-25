// Transient Structure browser state.
// Canonical Workspace data lives in state.workspace. Selection, hover, camera
// binding and authoring gestures are runtime/UI state only.

const state = {
  workspace: null,
  selected: new Set(),
  activeEntityId: null,
  lookAtEntityId: null,
  hovered: null,
  keys: new Set(),
  orbit: null,
  pan: null,
  boxSelection: null,
  lastPointer: [0, 0],
  dragAxis: null,
  linkSource: null,
  linkTarget: null,
};

function replaceSelection(ids = []) {
  state.selected = new Set(ids);
  state.activeEntityId = state.selected.size ? [...state.selected].at(-1) : null;
  return state.selected;
}

function clearSelection() {
  state.selected.clear();
  state.activeEntityId = null;
}

export const AppState = Object.freeze({ state, replaceSelection, clearSelection });
