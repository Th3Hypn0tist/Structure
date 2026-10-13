import { test, expect } from '@playwright/test';
import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { AutoAlignGraph } from '../../static/ssvg/core/auto_align_graph.js';
import { FloatingGraph } from '../../static/ssvg/core/floating_graph.js';
import { MindmapProjection } from '../../static/ssvg/projections/mindmap/index.js';
import { FlowchartProjection } from '../../static/ssvg/projections/flowchart/index.js';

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
    origin: [100, 100],
    auto_align_enabled: true,
  };
  document.projections.push(projection);
  projection.root_ref = grammar.seed(document, projection);
  return { document, projection, root: SsvgModel.index(document).get(projection.root_ref).record };
}

test('Mindmap topology is an explicit parent Link, not parent_ref containment', () => {
  const { document, projection, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(
    document,
    MindmapProjection,
    root,
    'node',
    'right',
  );

  expect(child.parent_ref).toBe(projection.group_ref);
  expect(document.links).toHaveLength(1);
  expect(document.links[0]).toMatchObject({
    projection_ref: projection.id,
    source_ref: root.id,
    target_ref: child.id,
    link_type: 'parent',
  });

  const parentByChild = AutoAlignGraph.parentMap(document, projection, MindmapProjection);
  expect(parentByChild.get(child.id)).toBe(root.id);
});

test('Flowchart and Mindmap share the same explicit graph command path', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const child = SemanticCommands.addGraphChild(
    document,
    FlowchartProjection,
    root,
    'process',
    'bottom',
  );

  expect(child.parent_ref).toBe(projection.group_ref);
  expect(document.links).toHaveLength(1);
  expect(document.links[0].link_type).toBe('flow');

  const parentByChild = AutoAlignGraph.parentMap(document, projection, FlowchartProjection);
  expect(parentByChild.get(child.id)).toBe(root.id);
});

test('exact FloatingGraph duplicate does not create a second Link', () => {
  const { document, root } = setup(FlowchartProjection);
  const child = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'process', 'right');

  const first = SemanticCommands.connectGraphNodes(document, FlowchartProjection, root, child, 'right');
  const second = SemanticCommands.connectGraphNodes(document, FlowchartProjection, root, child, 'right');

  expect(first.id).toBe(second.id);
  expect(document.links.filter(link =>
    link.source_ref === root.id
    && link.target_ref === child.id
    && link.link_type === 'flow'
  )).toHaveLength(1);
});

test('rewiring AB to AC preserves unrelated BC', () => {
  const { document, projection, root: a } = setup(FlowchartProjection);
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'process', 'right');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, b, 'process', 'right');

  const ab = document.links.find(link => link.source_ref === a.id && link.target_ref === b.id);
  const bc = document.links.find(link => link.source_ref === b.id && link.target_ref === c.id);
  expect(ab).toBeTruthy();
  expect(bc).toBeTruthy();

  SemanticCommands.rewireGraphLink(document, FlowchartProjection, ab.id, {
    target_ref: c.id,
    output_anchor: 'bottom',
  });

  expect(document.links).toHaveLength(2);
  expect(document.links.find(link => link.id === ab.id)).toMatchObject({
    source_ref: a.id,
    target_ref: c.id,
    link_type: 'flow',
  });
  expect(document.links.find(link => link.id === bc.id)).toMatchObject({
    source_ref: b.id,
    target_ref: c.id,
    link_type: 'flow',
  });
  expect(c.output_anchor).toBe('bottom');
  expect(document.links.every(link => link.projection_ref === projection.id)).toBe(true);
});

test('Mindmap parent graph rejects cycles without using containment descendants', () => {
  const { document, root: a } = setup(MindmapProjection);
  const b = SemanticCommands.addGraphChild(document, MindmapProjection, a, 'node', 'right');
  const c = SemanticCommands.addGraphChild(document, MindmapProjection, b, 'node', 'right');

  expect(SemanticCommands.canConnectGraphNodes(document, MindmapProjection, c, a)).toBe(false);
  expect(SemanticCommands.connectGraphNodes(document, MindmapProjection, c, a, 'left')).toBeNull();
});

test('Flowchart permits converging flow while cross-Parent parent is forbidden', () => {
  const { document, root: a } = setup(FlowchartProjection);
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'process', 'right');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'process', 'bottom');

  SemanticCommands.connectGraphNodes(document, FlowchartProjection, b, c, 'right');

  const incoming = document.links.filter(link => link.target_ref === c.id && link.link_type === 'flow');
  expect(incoming).toHaveLength(2);
  expect(SsvgModel.CROSS_PARENT_LINK_TYPES).toEqual([
    'dependency',
    'relation',
    'reference',
    'flow',
  ]);
  expect(SsvgModel.CROSS_PARENT_LINK_TYPES).not.toContain('parent');
});


test('graph Links persist anchor attachment and directional traversal follows it', () => {
  const { document, projection, root } = setup(FlowchartProjection);
  const child = SemanticCommands.addGraphChild(
    document,
    FlowchartProjection,
    root,
    'process',
    'right',
  );
  const link = document.links[0];

  expect(link.source_anchor).toBe('right');
  expect(link.target_anchor).toBe('left');

  expect(FloatingGraph.directionalNeighbors(
    document,
    projection,
    FlowchartProjection,
    root.id,
    'right',
  )).toEqual([
    {
      node_ref: child.id,
      link_ref: link.id,
      traversal: 'outgoing',
      direction: 'right',
    },
  ]);

  expect(FloatingGraph.directionalNeighbors(
    document,
    projection,
    FlowchartProjection,
    child.id,
    'left',
  )[0]?.node_ref).toBe(root.id);
});

test('reconnecting exact same graph pair changes anchor attachment, not semantic Link count', () => {
  const { document, root } = setup(MindmapProjection);
  const child = SemanticCommands.addGraphChild(document, MindmapProjection, root, 'node', 'right');
  const original = document.links[0];

  const same = SemanticCommands.connectGraphNodes(
    document,
    MindmapProjection,
    root,
    child,
    'bottom',
    'top',
  );

  expect(same.id).toBe(original.id);
  expect(document.links).toHaveLength(1);
  expect(original.source_anchor).toBe('bottom');
  expect(original.target_anchor).toBe('top');
});


test('Mindmap second parent rewires the single allowed parent input', () => {
  const { document, root: a } = setup(MindmapProjection);
  const b = SemanticCommands.addGraphChild(document, MindmapProjection, a, 'node', 'right');
  const c = SemanticCommands.addGraphChild(document, MindmapProjection, a, 'node', 'bottom');

  const oldParentLink = document.links.find(link => link.source_ref === a.id && link.target_ref === c.id);
  expect(oldParentLink).toBeTruthy();

  const replaced = SemanticCommands.connectGraphNodes(
    document,
    MindmapProjection,
    b,
    c,
    'right',
    'left',
  );

  expect(replaced.id).toBe(oldParentLink.id);
  expect(document.links.filter(link => link.target_ref === c.id && link.link_type === 'parent')).toHaveLength(1);
  expect(replaced.source_ref).toBe(b.id);
  expect(replaced.target_ref).toBe(c.id);
});

test('general Flowchart nodes are many-to-many by default', () => {
  const { document, root } = setup(FlowchartProjection);
  const target = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'right');
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'bottom');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'top');

  SemanticCommands.connectGraphNodes(document, FlowchartProjection, b, target, 'right', 'left');
  SemanticCommands.connectGraphNodes(document, FlowchartProjection, c, target, 'right', 'left');

  expect(document.links.filter(link => link.target_ref === target.id && link.link_type === 'flow')).toHaveLength(3);
});

test('JOIN max_inputs=2 accepts only two inputs without guessing a replacement', () => {
  const { document, root } = setup(FlowchartProjection);
  const join = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'join', 'right');
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'bottom');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'top');

  SemanticCommands.connectGraphNodes(document, FlowchartProjection, b, join, 'right', 'left');

  expect(() => SemanticCommands.connectGraphNodes(
    document,
    FlowchartProjection,
    c,
    join,
    'right',
    'left',
  )).toThrow(/explicit replacement selection/);

  expect(document.links.filter(link => link.target_ref === join.id && link.link_type === 'flow')).toHaveLength(2);
});

test('record data can override FloatingNode cardinality', () => {
  const { document, root } = setup(FlowchartProjection);
  const target = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'right');
  target.data = {
    ...(target.data ?? {}),
    flow: {
      max_inputs: 1,
      max_outputs: 'many',
    },
  };

  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, root, 'general', 'bottom');
  const oldInput = document.links.find(link => link.source_ref === root.id && link.target_ref === target.id);

  const replaced = SemanticCommands.connectGraphNodes(
    document,
    FlowchartProjection,
    b,
    target,
    'right',
    'left',
  );

  expect(replaced.id).toBe(oldInput.id);
  expect(replaced.source_ref).toBe(b.id);
  expect(document.links.filter(link => link.target_ref === target.id && link.link_type === 'flow')).toHaveLength(1);
});


test('endpoint rewire plan rejects a Mindmap cycle without mutating the Link', () => {
  const { document, root: a } = setup(MindmapProjection);
  const b = SemanticCommands.addGraphChild(document, MindmapProjection, a, 'node', 'right');
  const c = SemanticCommands.addGraphChild(document, MindmapProjection, b, 'node', 'right');

  const ab = document.links.find(link => link.source_ref === a.id && link.target_ref === b.id);
  expect(ab).toBeTruthy();

  const before = { ...ab };
  const plan = SemanticCommands.canRewireGraphLink(
    document,
    MindmapProjection,
    ab.id,
    {
      source_ref: c.id,
      source_anchor: 'left',
      output_anchor: 'left',
    },
  );

  expect(plan).toBeNull();
  expect(document.links.find(link => link.id === ab.id)).toMatchObject(before);
});

test('endpoint rewire rejects an exact duplicate and preserves both existing Links', () => {
  const { document, root: a } = setup(FlowchartProjection);
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'general', 'right');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'general', 'bottom');

  const ab = document.links.find(link => link.source_ref === a.id && link.target_ref === b.id);
  const ac = document.links.find(link => link.source_ref === a.id && link.target_ref === c.id);
  expect(ab).toBeTruthy();
  expect(ac).toBeTruthy();

  const before = document.links.map(link => ({ ...link }));
  const plan = SemanticCommands.canRewireGraphLink(
    document,
    FlowchartProjection,
    ab.id,
    {
      target_ref: c.id,
      target_anchor: ac.target_anchor,
      output_anchor: ac.source_anchor,
    },
  );

  expect(plan).toBeNull();
  expect(document.links).toEqual(before);
});

test('rewiring only one endpoint keeps unrelated topology intact', () => {
  const { document, root: a } = setup(FlowchartProjection);
  const b = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'general', 'right');
  const c = SemanticCommands.addGraphChild(document, FlowchartProjection, b, 'general', 'right');
  const d = SemanticCommands.addGraphChild(document, FlowchartProjection, a, 'general', 'bottom');

  const ab = document.links.find(link => link.source_ref === a.id && link.target_ref === b.id);
  const bc = document.links.find(link => link.source_ref === b.id && link.target_ref === c.id);
  const ad = document.links.find(link => link.source_ref === a.id && link.target_ref === d.id);

  SemanticCommands.rewireGraphLink(
    document,
    FlowchartProjection,
    ab.id,
    {
      target_ref: c.id,
      target_anchor: 'left',
      output_anchor: 'right',
    },
  );

  expect(document.links.find(link => link.id === ab.id)).toMatchObject({
    source_ref: a.id,
    target_ref: c.id,
  });
  expect(document.links.find(link => link.id === bc.id)).toMatchObject({
    source_ref: b.id,
    target_ref: c.id,
  });
  expect(document.links.find(link => link.id === ad.id)).toMatchObject({
    source_ref: a.id,
    target_ref: d.id,
  });
});
