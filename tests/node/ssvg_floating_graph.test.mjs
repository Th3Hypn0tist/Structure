import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { AutoAlignGraph } from '../../static/ssvg/core/auto_align_graph.js';
import { AutoAlignDrag } from '../../static/ssvg/core/auto_align_drag.js';
import { SsvgCwSvgCodec } from '../../static/ssvg/core/cw_svg_codec.js';
import { FloatingGraphRuntime } from '../../static/ssvg/core/floating_graph_runtime.js';
import { MindmapProjection } from '../../static/ssvg/projections/mindmap.js';
import { FlowchartProjection } from '../../static/ssvg/projections/flowchart.js';

function setup(grammar, type = grammar.id) {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'frame' });
  const group = SsvgModel.addGroup(document, {
    id: 'group',
    parent_ref: frame.id,
    label: grammar.label,
  });
  const projection = {
    id: 'projection',
    type,
    frame_ref: frame.id,
    group_ref: group.id,
    root_ref: null,
    origin: [100, 100],
    child_group_positions: {},
    auto_align_enabled: true,
  };
  document.projections.push(projection);
  projection.root_ref = grammar.seed(document, projection);
  const root = SsvgModel.index(document).get(projection.root_ref).record;
  return { document, projection, root };
}

test('child-group drag changes only parent-local group projection state', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');

  const originBefore = [...projection.origin];
  const rootBefore = { x: root.x, y: root.y, output_anchor: root.output_anchor };
  const childBefore = { output_anchor: child.output_anchor, order: child.order };

  const context = AutoAlignDrag.childGroupDragContext(projection, root.id, 'right');
  const result = AutoAlignDrag.updateChildGroup(projection, context, { x: 42, y: -17 });

  assert.deepEqual(result.position, [42, -17]);
  assert.deepEqual(AutoAlignGraph.childGroupPosition(projection, root.id, 'right'), [42, -17]);
  assert.deepEqual(projection.origin, originBefore);
  assert.deepEqual({ x: root.x, y: root.y, output_anchor: root.output_anchor }, rootBefore);
  assert.deepEqual({ output_anchor: child.output_anchor, order: child.order }, childBefore);
});

test('FloatingGraph projection state roundtrips without becoming semantic entity data', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'bottom');
  child.order = 3;
  AutoAlignGraph.setChildGroupPosition(projection, root.id, 'bottom', [25, 60]);

  const link = document.links[0];
  link.source_anchor = 'bottom';
  link.target_anchor = 'top';
  link.order = 7;
  projection.origin = [321, 654];

  const payload = SsvgCwSvgCodec.encodeParent(document, projection);
  const decoded = SsvgCwSvgCodec.decodeParent(payload);
  const decodedProjection = decoded.projections[0];
  const decodedChild = decoded.items.find(item => item.id === child.id);
  const decodedLink = decoded.links.find(candidate => candidate.id === link.id);

  assert.equal(payload.version, '0.2');
  assert.equal('origin' in payload.projection_state, false);
  assert.deepEqual(decodedProjection.origin, [0, 0]);
  assert.equal(decodedProjection.root_ref, projection.root_ref);
  assert.deepEqual(decodedProjection.child_group_positions[root.id].bottom, [25, 60]);
  assert.equal(decodedChild.output_anchor, 'bottom');
  assert.equal(decodedChild.order, 3);
  assert.equal(decodedLink.source_anchor, 'bottom');
  assert.equal(decodedLink.target_anchor, 'top');
  assert.equal(decodedLink.order, 7);

  const childEntity = payload.entities.find(entity => entity.id === child.id);
  const childData = childEntity.properties.find(property => property.property_type_ref === 'data').value.value;
  assert.equal('output_anchor' in childData, false);
  assert.equal('order' in childData, false);

  const linkProperty = payload.entities
    .flatMap(entity => entity.properties)
    .find(property => property.id === link.id);
  assert.equal('source_anchor' in linkProperty.value.properties, false);
  assert.equal('target_anchor' in linkProperty.value.properties, false);
});

test('JOIN runtime waits for all connected inputs before advancing', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const join = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'join', 'right');
  const source2 = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'bottom');
  const output = SemanticCommands.addGraphChild(document, FlowchartProjection, join, 'general', 'right');

  SemanticCommands.connectGraphNodes(
    document,
    FlowchartProjection,
    source2,
    join,
    'right',
    'left',
  );

  const incoming = document.links.filter(link => link.target_ref === join.id);
  assert.equal(incoming.length, 2);

  const state = FloatingGraphRuntime.createState();
  const first = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    join.id,
    { via_link_ref: incoming[0].id },
  );
  assert.equal(first.status, 'waiting_join');
  assert.equal(first.arrived, 1);
  assert.equal(first.required, 2);

  const second = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    join.id,
    { via_link_ref: incoming[1].id },
  );
  assert.equal(second.status, 'advanced');
  assert.deepEqual(second.next.map(next => next.node_ref), [output.id]);
});

test('decision runtime requires explicit selection when several outputs exist', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const decision = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'decision', 'right');
  const yes = SemanticCommands.addGraphChild(document, FlowchartProjection, decision, 'general', 'right');
  const no = SemanticCommands.addGraphChild(document, FlowchartProjection, decision, 'general', 'bottom');

  const outgoing = document.links.filter(link => link.source_ref === decision.id);
  assert.equal(outgoing.length, 2);

  const state = FloatingGraphRuntime.createState();
  const waiting = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    decision.id,
  );
  assert.equal(waiting.status, 'waiting_select');
  assert.deepEqual(new Set(waiting.choices), new Set(outgoing.map(link => link.id)));

  const selected = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    decision.id,
    { select_link_ref: outgoing[0].id },
  );
  assert.equal(selected.status, 'advanced');
  assert.deepEqual(selected.next, [{
    link_ref: outgoing[0].id,
    node_ref: outgoing[0].target_ref,
  }]);
});


test('Flowchart Start advances while End forbids outgoing flow', () => {
  const { document, projection, root: start } = setup(FlowchartProjection);
  const process = SemanticCommands.addGraphChild(document, FlowchartProjection, start, 'general', 'right');
  const end = SemanticCommands.addGraphChild(document, FlowchartProjection, process, 'terminal', 'right');

  const state = FloatingGraphRuntime.createState();
  const startStep = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    start.id,
  );
  assert.equal(startStep.status, 'advanced');
  assert.deepEqual(startStep.next.map(next => next.node_ref), [process.id]);

  const endStep = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    end.id,
  );
  assert.equal(endStep.status, 'terminal');
  assert.deepEqual(endStep.next, []);

  assert.throws(() => SemanticCommands.connectGraphNodes(
    document,
    FlowchartProjection,
    end,
    start,
    'right',
    'left',
  ));
});
