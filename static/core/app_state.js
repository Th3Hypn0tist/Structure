// Transient Structure browser state.
// Workspace data is projection/session state. Mounted CW projection models are owned
// by cw_sources.js; selection, hover, camera binding and gestures are runtime-only.

const state = {
  workspace: null,
  selected: new Set(),
  activeEntityId: null,
  selectedProjectionIds: new Set(),
  selectedProjectionPositions: new Map(),
  projectionPositionOffsets: new Map(),
  activeProjectionId: null,
  activeProjectionInstanceId: null,
  functionTouchRefs: new Set(),
  lookAtEntityId: null,
  hovered: null,
  keys: new Set(),
  orbit: null,
  pan: null,
  boxSelection: null,
  lastPointer: [0, 0],
  dragAxis: null,
  dragRotation: null,
  linkSource: null,
  linkTarget: null,
};

export const AppState = Object.freeze({ state });
