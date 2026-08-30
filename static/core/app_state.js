// Transient Structure browser state.
// Canonical Workspace data lives in state.workspace. Selection, hover, camera
// binding, readiness projection, derived dependencies and authoring gestures are runtime/UI state only.

const state = {
  workspace: null,
  readiness: null,
  derivedDependencies: [],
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

export const AppState = Object.freeze({ state });
