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
    auto_align_enabled: true,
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
