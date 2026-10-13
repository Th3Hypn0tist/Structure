import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { AutoAlignGraph } from '../../static/ssvg/core/auto_align_graph.js';
import { FlowchartProjection } from '../../static/ssvg/projections/flowchart/index.js';

test('Flowchart layout topology includes flow and parent but excludes state_bind', () => {
  assert.deepEqual(
    new Set(AutoAlignGraph.topologyLinkTypes(FlowchartProjection)),
    new Set(['flow', 'parent']),
  );
});

test('parent relation participates in the same shared auto-align parent map', () => {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'frame' });
  const group = SsvgModel.addGroup(document, { id: 'group', parent_ref: frame.id, label: 'Flowchart' });
  const projection = {
    id: 'projection',
    type: 'flowchart',
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [0, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  document.projections.push(projection);
  const source = SsvgModel.addItem(document, {
    id: 'source',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'general',
  });
  const child = SsvgModel.addItem(document, {
    id: 'child',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'general',
  });
  SsvgModel.addLink(document, {
    id: 'parent-link',
    projection_ref: projection.id,
    source_ref: source.id,
    target_ref: child.id,
    link_type: 'parent',
  });

  const map = AutoAlignGraph.parentMap(document, projection, FlowchartProjection);
  assert.equal(map.get(child.id), source.id);
});
