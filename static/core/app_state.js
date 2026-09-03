// Transient Structure browser state.
// Canonical Workspace data lives in state.workspace. Derived renderer-neutral
// projection input lives separately in state.projectionModel. Selection, hover,
// camera binding, execution touch and authoring gestures are runtime/UI state only.

const state = {
  workspace: null,
  projectionModel: null,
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
