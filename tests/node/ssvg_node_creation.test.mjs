import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { NodeCreation } from '../../static/ssvg/core/node_creation.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
import { FlowReadiness } from '../../static/ssvg/core/flow_readiness.js';
import { FlowchartProjection } from '../../static/ssvg/projections/flowchart/index.js';

function setup(type) {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'frame' });
  const group = SsvgModel.addGroup(document, {
    id: 'group',
    parent_ref: frame.id,
    label: FlowchartProjection.label,
  });
  const projection = {
    id: 'projection',
    type: 'flowchart',
    frame_ref: frame.id,
    group_ref: group.id,
    root_ref: null,
    origin: [100, 100],
    child_group_positions: {},
    child_group_settings: {},
    auto_align_enabled: true,
  };
  document.projections.push(projection);
  projection.root_ref = FlowchartProjection.seed(document, projection, { item_type: type });
  const source = SsvgModel.index(document).get(projection.root_ref).record;
  return { document, projection, source };
}

function candidateTypes(document, source) {
  return NodeCreation.candidates(document, FlowchartProjection, source).map(item => item.type);
}

function groups(document, source) {
  return NodeCreation.groupedCandidates(document, FlowchartProjection, source);
}

test('General only offers semantically valid General creation', () => {
  const { document, source } = setup('general');
  assert.deepEqual(candidateTypes(document, source), ['general']);
  assert.deepEqual(groups(document, source).map(group => group.id), ['general']);
});

test('Start offers General and valid Flow targets but no State targets', () => {
  const { document, source } = setup('start');
  const result = NodeCreation.candidates(document, FlowchartProjection, source);
  const types = result.map(item => item.type);
  const groupIds = [...new Set(result.map(item => item.target_group))];

  assert.ok(types.includes('general'));
  assert.ok(types.includes('process'));
  assert.ok(types.includes('decision'));
  assert.ok(types.includes('end'));
  assert.ok(!types.includes('start'));
  assert.ok(!types.includes('terminal'));
  assert.deepEqual(groupIds, ['general', 'flow']);
});

test('Flow output saturation removes Flow candidates from the Add menu', () => {
  const { document, projection, source } = setup('start');
  const target = SsvgModel.addItem(document, {
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'process',
    label: 'Process',
    anchors: ['top', 'right', 'bottom', 'left'],
    x: 300,
    y: 100,
    data: { behavior: 'process' },
  });
  SemanticCommands.connectGraphNodes(
    document,
    FlowchartProjection,
    source,
    target,
    'right',
    'left',
  );

  const result = NodeCreation.candidates(document, FlowchartProjection, source);
  assert.deepEqual([...new Set(result.map(item => item.target_group))], ['general']);
});

test('Decision offers State candidates through its free condition bind point', () => {
  const { document, source } = setup('decision');
  const stateGroup = groups(document, source).find(group => group.id === 'state');

  assert.ok(stateGroup);
  assert.deepEqual(
    stateGroup.candidates.map(item => item.type),
    ['button', 'constant', 'toggle', 'slider'],
  );
  for (const candidate of stateGroup.candidates) {
    assert.deepEqual(candidate.bind_points.map(point => point.id), ['condition']);
  }
});

test('Used Decision condition bind point removes State candidates', () => {
  const { document, projection, source } = setup('decision');
  const state = SsvgModel.addItem(document, {
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'button',
    label: 'Button',
    anchors: ['top', 'right', 'bottom', 'left'],
    x: 0,
    y: 100,
    data: { behavior: 'state_source', source: { mode: 'button' } },
  });
  const link = CanonicalLinkAdapter.create(document, {
    projection_ref: projection.id,
    source_record: state,
    target_record: source,
    link_type: 'state_bind',
  });
  // Bind-point capacity must derive from the canonical Link Property,
  // not an unowned legacy projection-only link.
  CanonicalLinkAdapter.canonicalLink(document, link.id).property.value.properties.bind_point_ref = 'condition';

  assert.ok(!groups(document, source).some(group => group.id === 'state'));
});

test('State sources only offer Flow nodes that expose bind points', () => {
  const { document, source } = setup('button');
  const flowGroup = groups(document, source).find(group => group.id === 'flow');

  assert.ok(flowGroup);
  assert.deepEqual(flowGroup.candidates.map(item => item.type), ['decision', 'delay']);
  assert.deepEqual(
    flowGroup.candidates.map(item => item.bind_points.map(point => point.id)),
    [['condition'], ['duration']],
  );
});


test('Every Flowchart item profile declares explicit node_flow_type', () => {
  for (const [type, definition] of Object.entries(FlowchartProjection.item_types)) {
    assert.equal(definition.node_flow_type?.type_ref, type);
    assert.ok(Array.isArray(definition.node_flow_type?.accepts));
  }
});

test('General plus Flow is a deterministic NODE_FLOW_TYPE_MISMATCH', () => {
  const { document, projection, source } = setup('general');
  const target = SsvgModel.addItem(document, {
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'process',
    label: 'Process',
    anchors: ['top', 'right', 'bottom', 'left'],
    x: 300,
    y: 100,
    data: { behavior: 'process' },
  });
  document.links.push({
    id: 'invalid_general_flow',
    projection_ref: projection.id,
    source_ref: source.id,
    target_ref: target.id,
    link_type: 'flow',
  });

  const diagnostics = FlowReadiness.nodeFlowTypeDiagnostics(
    document,
    FlowchartProjection,
    source,
  );
  assert.ok(diagnostics.some(item => item.startsWith('NODE_FLOW_TYPE_MISMATCH:')));
});

test('Canonical Flowchart import hint resolves every creatable Flow node type', () => {
  const creatable = [
    'process', 'decision', 'fork', 'merge', 'join',
    'start', 'end', 'delay', 'input', 'output', 'subprocess',
  ];
  for (const type of creatable) {
    assert.equal(
      FlowchartProjection.canonicalItemType({
        metadata: { structure: { node_flow_type_ref: type } },
      }),
      type,
    );
  }
  assert.equal(FlowchartProjection.canonicalItemType({}), 'general');
  assert.throws(
    () => FlowchartProjection.canonicalItemType({
      metadata: { structure: { node_flow_type_ref: 'not-a-flow-node' } },
    }),
    /NODE_FLOW_TYPE_MISMATCH/,
  );
});
