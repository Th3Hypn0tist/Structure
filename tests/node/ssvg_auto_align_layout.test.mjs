import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { AutoAlignLayout } from '../../static/ssvg/core/auto_align_layout.js';
import { FlowchartProjection } from '../../static/ssvg/projections/flowchart/index.js';

test('auto-align preserves authored positions for disconnected roots', () => {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'frame' });
  const group = SsvgModel.addGroup(document, { id: 'group', parent_ref: frame.id, label: 'Flowchart' });
  const projection = {
    id: 'projection',
    type: 'flowchart',
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [100, 80],
    child_group_positions: {},
    child_group_settings: {},
  };
  document.projections.push(projection);

  const master = SsvgModel.addItem(document, {
    id: 'master',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'start',
    label: 'Start',
    x: 999,
    y: 999,
  });
  const detached = SsvgModel.addItem(document, {
    id: 'detached',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'general',
    label: 'General',
    x: -260,
    y: 140,
  });
  projection.root_ref = master.id;

  const geometry = AutoAlignLayout.layoutProjection(document, projection, FlowchartProjection);

  assert.deepEqual(
    { x: geometry.get(master.id).x, y: geometry.get(master.id).y },
    { x: 100, y: 80 },
  );
  assert.deepEqual(
    { x: geometry.get(detached.id).x, y: geometry.get(detached.id).y },
    { x: -260, y: 140 },
  );
});


test('node-local Auto Align interpolates every fixed anchor in one top/bottom sequence', () => {
  const projection = { child_group_positions: {} };
  const parent = { id: 'p', w: 160, h: 60 };
  const ids = 'ABCDEFGHI'.split('');
  const children = ids.map((id, index) => ({
    id,
    w: 40,
    h: 20,
    auto_align_enabled: !['A', 'E', 'I'].includes(id),
    auto_align_position: [index * 7, 30 + index],
  }));
  children[0].auto_align_position = [-400, 30];
  children[4].auto_align_position = [0, 34];
  children[8].auto_align_position = [400, 38];

  const positions = AutoAlignLayout.solveChildGroup(
    children,
    'top',
    parent,
    projection,
    parent.id,
    { siblingGap: 18 },
  );

  assert.deepEqual(
    positions.map(point => Math.round(point[0])),
    [-400, -300, -200, -100, 0, 100, 200, 300, 400],
  );
  assert.deepEqual(
    positions.map(point => Math.round(point[1])),
    children.map(child => Math.round(child.auto_align_position[1])),
  );
});

test('node-local Auto Align on left/right solves only Y and preserves authored X', () => {
  const projection = { child_group_positions: {} };
  const parent = { id: 'p', w: 160, h: 60 };
  const children = [
    { id: 'A', w: 40, h: 20, auto_align_enabled: false, auto_align_position: [210, -120] },
    { id: 'B', w: 40, h: 20, auto_align_enabled: true, auto_align_position: [240, 999] },
    { id: 'C', w: 40, h: 20, auto_align_enabled: true, auto_align_position: [260, 999] },
    { id: 'D', w: 40, h: 20, auto_align_enabled: false, auto_align_position: [290, 120] },
  ];

  const positions = AutoAlignLayout.solveChildGroup(
    children,
    'right',
    parent,
    projection,
    parent.id,
  );

  assert.deepEqual(
    positions.map(point => Math.round(point[1])),
    [-120, -40, 40, 120],
  );
  assert.deepEqual(
    positions.map(point => Math.round(point[0])),
    [210, 240, 260, 290],
  );
});

test('node-local Auto Align keeps all-ON siblings in one evenly spaced sequence', () => {
  const projection = { child_group_positions: {} };
  const parent = { id: 'p', w: 160, h: 60 };
  const children = [
    { id: 'A', w: 40, h: 20, auto_align_enabled: true, auto_align_position: null },
    { id: 'B', w: 40, h: 20, auto_align_enabled: true, auto_align_position: null },
    { id: 'C', w: 40, h: 20, auto_align_enabled: true, auto_align_position: null },
  ];

  const positions = AutoAlignLayout.solveChildGroup(
    children,
    'bottom',
    parent,
    projection,
    parent.id,
    { siblingGap: 20 },
  );

  assert.deepEqual(
    positions.map(point => Math.round(point[0])),
    [-60, 0, 60],
  );
  assert.equal(positions[0][1], positions[1][1]);
  assert.equal(positions[1][1], positions[2][1]);
});


test('active Auto Align drag keeps dragged sibling axis transiently free', () => {
  const projection = { child_group_positions: {} };
  const parent = { id: 'p', w: 160, h: 60 };
  const children = [
    { id: 'A', w: 40, h: 20, auto_align_enabled: true, auto_align_position: null },
    { id: 'B', w: 40, h: 20, auto_align_enabled: true, auto_align_position: [0, 72] },
    { id: 'C', w: 40, h: 20, auto_align_enabled: true, auto_align_position: null },
  ];

  const positions = AutoAlignLayout.solveChildGroup(
    children,
    'bottom',
    parent,
    projection,
    parent.id,
    { siblingGap: 20, transientFreeRef: 'B' },
  );

  assert.equal(Math.round(positions[1][0]), 0);
  assert.equal(Math.round(positions[1][1]), 72);
});

test('transient dragged node may cross siblings without overlap assertion', () => {
  const projection = { child_group_positions: {} };
  const parent = { id: 'p', w: 160, h: 60 };
  const children = [
    { id: 'A', w: 80, h: 40, auto_align_enabled: false, auto_align_position: [0, 72] },
    { id: 'B', w: 80, h: 40, auto_align_enabled: true, auto_align_position: [0, 72] },
  ];

  assert.doesNotThrow(() => AutoAlignLayout.solveChildGroup(
    children,
    'bottom',
    parent,
    projection,
    parent.id,
    { transientFreeRef: 'B' },
  ));
});
