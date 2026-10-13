const GRAPH_NODE_TYPES = Object.freeze(['node']);
const GRAPH_ANCHORS = Object.freeze(['top', 'right', 'bottom', 'left']);

const graphRules = Object.freeze(Object.fromEntries(
  GRAPH_ANCHORS.map(side => [side, {
    link: true,
    link_type: 'parent',
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  }]),
));

export const GraphNodeGroup = Object.freeze({
  id: 'graph',
  label: 'Graph nodes',
  types: GRAPH_NODE_TYPES,
  item_types: {
    node: {
      node_group_ref: 'graph',
      node_class: 'graph',
      anchors: [...GRAPH_ANCHORS],
      anchor_rules: graphRules,
      allowed_children: ['node'],
      behavior: 'general',
      flow: {
        min_inputs: 0,
        max_inputs: 1,
        min_outputs: 0,
        max_outputs: 'many',
      },
    },
  },
});
