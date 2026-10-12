import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
import { AutoAlignGraph } from '../../static/ssvg/core/auto_align_graph.js';
import { AutoAlignDrag } from '../../static/ssvg/core/auto_align_drag.js';
import { AutoAlignLayout } from '../../static/ssvg/core/auto_align_layout.js';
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

test('child-group layout settings are projection-only and shared by FloatType layouts', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const a = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const b = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const c = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const d = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');

  const canonicalBefore = structuredClone(document.cw);

  assert.equal(
    AutoAlignGraph.childGroupSettings(projection, root.id, 'right').connector_type,
    'curved',
  );

  AutoAlignGraph.setChildGroupSettings(projection, root.id, 'right', {
    layout_mode: 'left_right_array',
    array_width: 2,
    connector_type: 'angular',
  });
  let geometry = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);
  assert.equal(AutoAlignGraph.childGroupSettings(projection, root.id, 'right').layout_mode, 'left_right_array');
  assert.equal(AutoAlignGraph.childGroupSettings(projection, root.id, 'right').array_width, 2);
  assert.equal(AutoAlignGraph.childGroupSettings(projection, root.id, 'right').connector_type, 'angular');
  assert.equal(geometry.get(a.id).y, geometry.get(b.id).y);
  assert.equal(geometry.get(c.id).y, geometry.get(d.id).y);
  assert.notEqual(geometry.get(a.id).y, geometry.get(c.id).y);

  AutoAlignGraph.setChildGroupSettings(projection, root.id, 'right', {
    layout_mode: 'top_down_array',
    array_width: 2,
  });
  geometry = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);
  assert.equal(geometry.get(a.id).x, geometry.get(b.id).x);
  assert.equal(geometry.get(c.id).x, geometry.get(d.id).x);
  assert.notEqual(geometry.get(a.id).x, geometry.get(c.id).x);

  AutoAlignGraph.setChildGroupSettings(projection, root.id, 'right', {
    layout_mode: 'top_down_horizontal',
  });
  geometry = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);
  assert.equal(geometry.get(a.id).x, geometry.get(b.id).x);
  assert.ok(geometry.get(a.id).y < geometry.get(b.id).y);

  AutoAlignGraph.setChildGroupSettings(projection, root.id, 'right', {
    layout_mode: 'left_right_vertical',
  });
  geometry = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);
  assert.equal(geometry.get(a.id).y, geometry.get(b.id).y);
  assert.ok(geometry.get(a.id).x < geometry.get(b.id).x);

  assert.deepEqual(document.cw, canonicalBefore);
});

test('child-group settings survive CW-backed SVG projection roundtrip', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'bottom');

  AutoAlignGraph.setChildGroupSettings(projection, root.id, 'bottom', {
    layout_mode: 'top_down_array',
    array_width: 5,
    connector_type: 'angular',
  });

  const payload = SsvgCwSvgCodec.encodeParent(document, projection);
  const decoded = SsvgCwSvgCodec.decodeParent(payload);
  const settings = AutoAlignGraph.childGroupSettings(decoded.projections[0], root.id, 'bottom');

  assert.equal(settings.layout_mode, 'top_down_array');
  assert.equal(settings.array_width, 5);
  assert.equal(settings.connector_type, 'angular');
});

test('FloatingGraph projection state roundtrips without becoming canonical Link semantics', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'bottom');
  child.order = 3;
  AutoAlignGraph.setChildGroupPosition(projection, root.id, 'bottom', [25, 60]);

  const link = document.links[0];
  CanonicalLinkAdapter.updateProjectionState(document, link.id, {
    source_anchor: 'bottom',
    target_anchor: 'top',
    order: 7,
  });
  projection.origin = [321, 654];

  const canonicalBefore = structuredClone(CanonicalLinkAdapter.canonicalLink(document, link.id).property);
  const payload = SsvgCwSvgCodec.encodeParent(document, projection);
  const decoded = SsvgCwSvgCodec.decodeParent(payload);
  const decodedProjection = decoded.projections[0];
  const decodedChild = decoded.items.find(item => item.id === child.id);
  const decodedLink = decoded.links.find(candidate => candidate.id === link.id);
  const canonicalAfter = CanonicalLinkAdapter.canonicalLink(decoded, decodedLink.id).property;

  assert.equal(payload.version, '0.3');
  assert.equal('origin' in payload.projection_state, false);
  assert.deepEqual(decodedProjection.origin, [0, 0]);
  assert.equal(decodedProjection.root_ref, projection.root_ref);
  assert.deepEqual(decodedProjection.child_group_positions[root.id].bottom, [25, 60]);
  assert.equal(decodedChild.output_anchor, 'bottom');
  assert.equal(decodedChild.order, 3);
  assert.equal(decodedLink.source_anchor, 'bottom');
  assert.equal(decodedLink.target_anchor, 'top');
  assert.equal(decodedLink.order, 7);

  assert.deepEqual(canonicalAfter, canonicalBefore);
  assert.equal(canonicalAfter.property_type_ref, 'link');
  assert.equal(canonicalAfter.value.link_type_ref, 'parent');
  assert.equal('source_anchor' in canonicalAfter.value.properties, false);
  assert.equal('target_anchor' in canonicalAfter.value.properties, false);
  assert.equal('order' in canonicalAfter.value.properties, false);

  assert.equal(payload.editor_state.records.items.some(item => item.output_anchor === 'bottom'), true);
  assert.equal(payload.canonical.entities.some(entity => entity.id === child.entity_ref), true);
});

test('FloatingGraph Link creation writes canonical CW and derived links rebuild from it', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const link = document.links[0];

  const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
  assert.ok(canonical);
  assert.deepEqual(canonical.address, {
    entity_ref: root.entity_ref,
    property_ref: link.canonical_property_ref,
  });
  assert.equal(canonical.property.property_type_ref, 'link');
  assert.equal(canonical.property.ruleset_ref, 'RULESET_LINK');
  assert.equal(canonical.property.value.link_type_ref, 'parent');
  assert.equal(canonical.property.value.parent_ref, root.entity_ref);
  assert.equal(canonical.property.value.child_ref, child.entity_ref);

  const propertyBefore = structuredClone(canonical.property);
  document.links = [];
  CanonicalLinkAdapter.rebuildDerivedLinks(document);

  assert.equal(document.links.length, 1);
  assert.equal(document.links[0].id, link.id);
  assert.equal(document.links[0].source_ref, root.id);
  assert.equal(document.links[0].target_ref, child.id);
  assert.deepEqual(
    CanonicalLinkAdapter.canonicalLink(document, document.links[0].id).property,
    propertyBefore,
  );
  assert.equal(document.links[0].projection_ref, projection.id);
});

test('FloatingGraph rewire preserves canonical Link Property identity', () => {
  const { document, root } = setup(FlowchartProjection);
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'right');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, b, 'general', 'right');
  const ab = document.links.find(link => link.source_ref === root.id && link.target_ref === b.id);

  const before = CanonicalLinkAdapter.canonicalLink(document, ab.id);
  const addressBefore = structuredClone(before.address);

  SemanticCommands.rewireGraphLink(document, FlowchartProjection, ab.id, {
    target_ref: c.id,
    target_anchor: 'left',
  });

  const after = CanonicalLinkAdapter.canonicalLink(document, ab.id);
  assert.deepEqual(after.address, addressBefore);
  assert.equal(after.property.value.parent_ref, root.entity_ref);
  assert.equal(after.property.value.child_ref, c.entity_ref);
  assert.equal(after.property.value.link_type_ref, 'flow');
  assert.equal('target_anchor' in after.property.value.properties, false);
  assert.equal(document.links.find(link => link.id === ab.id).target_anchor, 'left');
});

test('one canonical Link may have independent derived attachments in several projections', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const first = document.links[0];
  const canonical = CanonicalLinkAdapter.canonicalLink(document, first.id);

  const frame2 = SsvgModel.addFrame(document, { id: 'frame2' });
  const group2 = SsvgModel.addGroup(document, { id: 'group2', parent_ref: frame2.id, label: 'Second' });
  const projection2 = {
    id: 'projection2',
    type: 'mindmap',
    frame_ref: frame2.id,
    group_ref: group2.id,
    root_ref: null,
    origin: [0, 0],
    child_group_positions: {},
    auto_align_enabled: true,
  };
  document.projections.push(projection2);

  const root2 = SsvgModel.addItem(document, {
    id: 'root2',
    entity_ref: root.entity_ref,
    projection_ref: projection2.id,
    parent_ref: group2.id,
    item_type: 'node',
    label: root.label,
  });
  const child2 = SsvgModel.addItem(document, {
    id: 'child2',
    entity_ref: child.entity_ref,
    projection_ref: projection2.id,
    parent_ref: group2.id,
    item_type: 'node',
    label: child.label,
  });

  const second = CanonicalLinkAdapter.attach(
    document,
    canonical.owner.id,
    canonical.property.id,
    {
      projection_ref: projection2.id,
      source_record: root2,
      target_record: child2,
      source_anchor: 'bottom',
      target_anchor: 'top',
    },
  );

  assert.notEqual(first.id, second.id);
  assert.deepEqual(
    CanonicalLinkAdapter.canonicalLink(document, first.id).address,
    CanonicalLinkAdapter.canonicalLink(document, second.id).address,
  );
  assert.equal(canonical.owner.properties.filter(property => property.property_type_ref === 'link').length, 1);

  document.links = [];
  CanonicalLinkAdapter.rebuildDerivedLinks(document);
  assert.equal(document.links.length, 2);
  assert.deepEqual(
    new Set(document.links.map(link => link.projection_ref)),
    new Set([projection.id, projection2.id]),
  );
  assert.equal(
    document.links.find(link => link.projection_ref === projection2.id).source_anchor,
    'bottom',
  );
});

test('new-link snap ignores an already connected child so drag-empty can create another group member', () => {
  const { document, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');

  assert.equal(
    SemanticCommands.canConnectGraphNodes(document, MindmapProjection, root, child),
    false,
  );

  const sibling = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const outgoing = document.links.filter(link => link.source_ref === root.id && link.link_type === 'parent');
  assert.equal(outgoing.length, 2);
  assert.deepEqual(
    new Set(outgoing.map(link => link.target_ref)),
    new Set([child.id, sibling.id]),
  );
});

test('default FloatType side layouts keep groups outside the parent and avoid nested subtree overlap', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const a = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const b = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const a1 = SemanticCommands.addGraphChild(document, MindmapProjection, a, 'node', 'right');
  const a2 = SemanticCommands.addGraphChild(document, MindmapProjection, a, 'node', 'right');

  const geometry = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);
  const rootRect = geometry.get(root.id);
  const aRect = geometry.get(a.id);
  const bRect = geometry.get(b.id);
  const a1Rect = geometry.get(a1.id);
  const a2Rect = geometry.get(a2.id);

  assert.equal(AutoAlignGraph.defaultChildGroupLayoutMode('right'), 'top_down_horizontal');
  assert.equal(AutoAlignGraph.defaultChildGroupLayoutMode('bottom'), 'left_right_vertical');

  assert.ok(aRect.x - aRect.w / 2 > rootRect.x + rootRect.w / 2);
  assert.ok(bRect.x - bRect.w / 2 > rootRect.x + rootRect.w / 2);
  assert.ok(aRect.y < bRect.y);

  const aSubtreeTop = Math.min(
    aRect.y - aRect.h / 2,
    a1Rect.y - a1Rect.h / 2,
    a2Rect.y - a2Rect.h / 2,
  );
  const aSubtreeBottom = Math.max(
    aRect.y + aRect.h / 2,
    a1Rect.y + a1Rect.h / 2,
    a2Rect.y + a2Rect.h / 2,
  );
  const bTop = bRect.y - bRect.h / 2;
  const bBottom = bRect.y + bRect.h / 2;
  assert.ok(aSubtreeBottom < bTop || bBottom < aSubtreeTop);
});

test('child-group position translates the complete measured subtree as one projection group', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const grandchild = SemanticCommands.addGraphChild(document, MindmapProjection, child, 'node', 'right');

  const before = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);
  AutoAlignGraph.setChildGroupPosition(projection, root.id, 'right', [55, -23]);
  const after = AutoAlignLayout.layoutProjection(document, projection, MindmapProjection);

  assert.equal(after.get(child.id).x - before.get(child.id).x, 55);
  assert.equal(after.get(child.id).y - before.get(child.id).y, -23);
  assert.equal(after.get(grandchild.id).x - before.get(grandchild.id).x, 55);
  assert.equal(after.get(grandchild.id).y - before.get(grandchild.id).y, -23);
});

test('Flowchart cyclic topology still produces an acyclic visual spanning forest', () => {
  const { document, projection } = setup(FlowchartProjection);
  const a = SsvgModel.addItem(document, {
    id: 'cycle-a',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'general',
    label: 'A',
  });
  const b = SsvgModel.addItem(document, {
    id: 'cycle-b',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'general',
    label: 'B',
  });
  const c = SsvgModel.addItem(document, {
    id: 'cycle-c',
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: 'general',
    label: 'C',
  });
  SsvgModel.addLink(document, {
    projection_ref: projection.id,
    source_ref: a.id,
    target_ref: b.id,
    link_type: 'flow',
  });
  SsvgModel.addLink(document, {
    projection_ref: projection.id,
    source_ref: b.id,
    target_ref: c.id,
    link_type: 'flow',
  });
  SsvgModel.addLink(document, {
    projection_ref: projection.id,
    source_ref: c.id,
    target_ref: a.id,
    link_type: 'flow',
  });

  const parents = AutoAlignGraph.parentMap(document, projection, FlowchartProjection);
  assert.equal([...parents.keys()].filter(ref => [a.id, b.id, c.id].includes(ref)).length, 2);

  const geometry = AutoAlignLayout.layoutProjection(document, projection, FlowchartProjection);
  assert.ok(geometry.has(a.id));
  assert.ok(geometry.has(b.id));
  assert.ok(geometry.has(c.id));
});

test('Flowchart Input and Output stay in the same child-group flow topology', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const input = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'input', 'right');
  const output = SemanticCommands.addGraphChild(document, FlowchartProjection, input, 'output', 'right');

  const parentByChild = AutoAlignGraph.parentMap(document, projection, FlowchartProjection);
  assert.equal(parentByChild.get(input.id), root.id);
  assert.equal(parentByChild.get(output.id), input.id);
  assert.equal(document.links.filter(link => link.link_type === 'flow').length, 2);
  assert.equal(document.links.some(link => link.source_ref === root.id && link.target_ref === input.id), true);
  assert.equal(document.links.some(link => link.source_ref === input.id && link.target_ref === output.id), true);
});

test('failed FloatingGraph child creation rolls back the orphan ITEM and canonical state', () => {
  const { document, root } = setup(FlowchartProjection);
  const end = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'terminal', 'right');
  const itemsBefore = document.items.map(item => item.id);
  const canonicalBefore = structuredClone(document.cw);

  assert.throws(() =>
    SemanticCommands.addGraphChild(document, FlowchartProjection, end, 'general', 'right')
  );

  assert.deepEqual(document.items.map(item => item.id), itemsBefore);
  assert.deepEqual(document.cw, canonicalBefore);
});

test('canonical relation vocabulary is open at the editor model boundary', () => {
  assert.equal(SsvgModel.assertLinkType('supports'), 'supports');
  assert.equal(SsvgModel.linkType('supports').generic, true);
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


test('Flowchart source types create as standalone roots without an incoming flow Link', () => {
  const { document, projection } = setup(FlowchartProjection);
  const button = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'button', { x: 10, y: 20 });

  assert.equal(button.item_type, 'button');
  assert.equal(button.parent_ref, projection.group_ref);
  assert.equal(document.links.some(link => link.target_ref === button.id), false);
});

test('Flowchart Button attaches into Start with a state Link in semantic direction', () => {
  const { document, root } = setup(FlowchartProjection);
  const button = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'button', 'right');

  const link = document.links.find(candidate =>
    candidate.source_ref === button.id
    && candidate.target_ref === root.id
    && candidate.link_type === 'state'
  );
  assert.ok(link);
  assert.equal(button.item_type, 'button');
  assert.equal(SemanticCommands.isStateNode(FlowchartProjection, button), true);
  assert.equal(document.links.some(candidate =>
    candidate.source_ref === root.id
    && candidate.target_ref === button.id
    && candidate.link_type === 'flow'
  ), false);
});

test('any Flowchart flow node accepts state input independently of flow inputs', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const decision = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'decision', 'right');
  const button = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'button', { x: 0, y: 0 });
  const constant = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'constant', { x: 0, y: 80 });

  const first = SemanticCommands.connectStateNode(document, FlowchartProjection, button, decision, 'right', 'left');
  const second = SemanticCommands.connectStateNode(document, FlowchartProjection, constant, decision, 'right', 'left');

  assert.ok(first);
  assert.ok(second);
  assert.equal(first.link_type, 'state');
  assert.equal(second.link_type, 'state');
  assert.equal(FlowchartProjection.item_types.decision.state_inputs, 'many');
  assert.equal(SemanticCommands.graphProfile(FlowchartProjection, decision).flow.max_inputs, 1);
  assert.equal(document.links.filter(link =>
    link.link_type === 'state' && link.target_ref === decision.id
  ).length, 2);
});

test('state Links ignore ordinary flow cardinality limits', () => {
  const { document, root } = setup(FlowchartProjection);
  const a = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'button', 'left');
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'constant', 'right');

  const stateLinks = document.links.filter(link =>
    link.link_type === 'state' && link.target_ref === root.id
  );
  assert.equal(stateLinks.length, 2);
  assert.deepEqual(new Set(stateLinks.map(link => link.source_ref)), new Set([a.id, b.id]));
});

test('Flowchart source extensions expose deterministic source state', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const button = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'button', { x: 200, y: 0 });
  const constant = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'constant', { x: 200, y: 80 });
  const toggle = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'toggle', { x: 200, y: 160 });
  const slider = SemanticCommands.addGraphSource(document, FlowchartProjection, projection, 'slider', { x: 200, y: 240 });

  button.data.source.value = 'RUN';
  constant.data.source.values = [1, 2.5, 3];
  toggle.data.source.current = true;
  toggle.data.source.on_value = 7;
  slider.data.source.value = 0.75;

  const state = FloatingGraphRuntime.createState();
  assert.equal(FloatingGraphRuntime.arrive(document, projection, FlowchartProjection, state, button.id).token.state, 'RUN');
  assert.deepEqual(FloatingGraphRuntime.arrive(document, projection, FlowchartProjection, state, constant.id).token.state, [1, 2.5, 3]);
  assert.equal(FloatingGraphRuntime.arrive(document, projection, FlowchartProjection, state, toggle.id).token.state, 7);
  assert.equal(FloatingGraphRuntime.arrive(document, projection, FlowchartProjection, state, slider.id).token.state, 0.75);
});

test('Decision evaluates canonical branch conditions against incoming state', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const decision = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'decision', 'right');
  const high = SemanticCommands.addGraphChild(document, FlowchartProjection, decision, 'general', 'right');
  const low = SemanticCommands.addGraphChild(document, FlowchartProjection, decision, 'general', 'bottom');

  const highLink = document.links.find(link => link.source_ref === decision.id && link.target_ref === high.id);
  const lowLink = document.links.find(link => link.source_ref === decision.id && link.target_ref === low.id);
  CanonicalLinkAdapter.updateCanonicalProperties(document, highLink.id, {
    condition: { operator: 'gt', value_type: 'number', value: 1 },
  });
  CanonicalLinkAdapter.updateCanonicalProperties(document, lowLink.id, {
    condition: { default: true },
  });

  const state = FloatingGraphRuntime.createState();
  let result = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    decision.id,
    { token: FloatingGraphRuntime.createToken(2) },
  );
  assert.equal(result.status, 'advanced');
  assert.deepEqual(result.next.map(next => next.node_ref), [high.id]);

  result = FloatingGraphRuntime.arrive(
    document,
    projection,
    FlowchartProjection,
    state,
    decision.id,
    { token: FloatingGraphRuntime.createToken(0) },
  );
  assert.deepEqual(result.next.map(next => next.node_ref), [low.id]);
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


test('Flowchart state source creation does not auto-author StateBind', () => {
  const { document, root } = setup(FlowchartProjection);
  const before = document.links.length;
  const button = SemanticCommands.addGraphChild(
    document,
    FlowchartProjection,
    root,
    'button',
    'right',
    { x: 220, y: 0 },
  );

  assert.equal(button.item_type, 'button');
  assert.equal(SemanticCommands.isStateNode(FlowchartProjection, button), true);
  assert.equal(document.links.length, before);
});

test('StateBind rejects Flow node targets', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const button = SemanticCommands.addGraphSource(
    document,
    FlowchartProjection,
    projection,
    'button',
    { x: 220, y: 0 },
  );

  assert.equal(
    SemanticCommands.canConnectStateNode(document, FlowchartProjection, button, root),
    false,
  );
  assert.equal(
    SemanticCommands.connectStateNode(document, FlowchartProjection, button, root),
    null,
  );
});
