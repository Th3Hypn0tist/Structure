// Generic pointer-drag gesture state.
//
// This module deliberately knows nothing about ITEMs, projections, anchors,
// topology, layout, or canonical CW semantics. A drag only says:
//   - who is moving (ref)
//   - where it started
//   - where it is now
//
// Callers interpret the resulting movement into their own projection/runtime
// state. Re-rendering the dragged SVG node must not terminate the gesture.

function begin({
  ref,
  kind = 'generic',
  world,
  client,
  offset = null,
  context = null,
} = {}) {
  if (!ref) throw new Error('drag ref is required');
  return {
    ref,
    kind,
    start_world: {
      x: Number(world?.x ?? 0),
      y: Number(world?.y ?? 0),
    },
    world: {
      x: Number(world?.x ?? 0),
      y: Number(world?.y ?? 0),
    },
    start_client: {
      x: Number(client?.x ?? 0),
      y: Number(client?.y ?? 0),
    },
    client: {
      x: Number(client?.x ?? 0),
      y: Number(client?.y ?? 0),
    },
    offset: offset
      ? { x: Number(offset.x ?? 0), y: Number(offset.y ?? 0) }
      : null,
    context,
    started: false,
  };
}

function movement(state, { world, client, threshold = 4 } = {}) {
  if (!state) return null;

  const nextWorld = {
    x: Number(world?.x ?? state.world?.x ?? 0),
    y: Number(world?.y ?? state.world?.y ?? 0),
  };
  const nextClient = {
    x: Number(client?.x ?? state.client?.x ?? 0),
    y: Number(client?.y ?? state.client?.y ?? 0),
  };

  if (!state.started) {
    const dx = nextClient.x - Number(state.start_client?.x ?? 0);
    const dy = nextClient.y - Number(state.start_client?.y ?? 0);
    if (Math.hypot(dx, dy) < Number(threshold)) {
      state.world = nextWorld;
      state.client = nextClient;
      return null;
    }
    state.started = true;
  }

  state.world = nextWorld;
  state.client = nextClient;

  return {
    ref: state.ref,
    kind: state.kind,
    from: { ...state.start_world },
    to: { ...nextWorld },
    delta: {
      x: nextWorld.x - Number(state.start_world?.x ?? 0),
      y: nextWorld.y - Number(state.start_world?.y ?? 0),
    },
    client_delta: {
      x: nextClient.x - Number(state.start_client?.x ?? 0),
      y: nextClient.y - Number(state.start_client?.y ?? 0),
    },
    offset: state.offset ? { ...state.offset } : null,
    context: state.context,
  };
}

function beginPointer({
  ref,
  kind = 'generic',
  event,
  world,
  offset = null,
  context = null,
  captureTarget = null,
} = {}) {
  if (!event) throw new Error('pointer drag event is required');
  const state = begin({
    ref,
    kind,
    world,
    client: { x: event.clientX, y: event.clientY },
    offset,
    context,
  });
  state.pointer_id = event.pointerId ?? null;
  if (captureTarget && state.pointer_id != null) {
    captureTarget.setPointerCapture?.(state.pointer_id);
  }
  return state;
}

function movementPointer(state, event, { world, threshold = 4 } = {}) {
  if (!event) return null;
  return movement(state, {
    world,
    client: { x: event.clientX, y: event.clientY },
    threshold,
  });
}

function targetPoint(move) {
  if (!move) return null;
  return move.offset
    ? {
        x: Number(move.to.x) - Number(move.offset.x ?? 0),
        y: Number(move.to.y) - Number(move.offset.y ?? 0),
      }
    : { ...move.to };
}

export const DragGesture = Object.freeze({
  begin,
  beginPointer,
  movement,
  movementPointer,
  targetPoint,
});
