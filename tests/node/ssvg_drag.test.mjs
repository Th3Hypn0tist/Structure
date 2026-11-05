import test from 'node:test';
import assert from 'node:assert/strict';

import { DragGesture } from '../../static/websvg/editor/drag.js';

test('one pointer drag primitive owns threshold, movement and capture', () => {
  const captures = [];
  const captureTarget = {
    setPointerCapture(pointerId) {
      captures.push(pointerId);
    },
  };

  const state = DragGesture.beginPointer({
    ref: 'node_1',
    kind: 'item',
    event: { clientX: 10, clientY: 20, pointerId: 7 },
    world: { x: 100, y: 200 },
    offset: { x: 5, y: 6 },
    captureTarget,
  });

  assert.deepEqual(captures, [7]);
  assert.equal(state.started, false);

  assert.equal(
    DragGesture.movementPointer(
      state,
      { clientX: 12, clientY: 22 },
      { world: { x: 102, y: 202 }, threshold: 4 },
    ),
    null,
  );

  const move = DragGesture.movementPointer(
    state,
    { clientX: 15, clientY: 25 },
    { world: { x: 105, y: 205 }, threshold: 4 },
  );

  assert.equal(state.started, true);
  assert.deepEqual(move.delta, { x: 5, y: 5 });
  assert.deepEqual(move.client_delta, { x: 5, y: 5 });
  assert.deepEqual(DragGesture.targetPoint(move), { x: 100, y: 199 });
});
