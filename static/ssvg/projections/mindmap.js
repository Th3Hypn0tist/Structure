import { SsvgModel } from '../core/model.js';

const graphRules = {
  top: {
    link: true,
    link_type: 'parent',
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  },
  right: {
    link: true,
    link_type: 'parent',
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  },
  bottom: {
    link: true,
    link_type: 'parent',
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  },
  left: {
    link: true,
    link_type: 'parent',
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  },
};

export const MindmapProjection = Object.freeze({
  id: 'mindmap',
  label: 'Mindmap',
  layout_class: 'float',
  auto_align: { default: true },
  graph: {
    topology_link_type: 'parent',
    authoring_cardinality: 'structural',
    create_types: ['node'],
    create_policy: 'direct',
    acyclic: true,
  },
  item_types: {
    node: {
      anchors: ['top', 'right', 'bottom', 'left'],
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
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: 'node',
      label: 'Mindmap',
      anchors: ['top', 'right', 'bottom', 'left'],
      output_anchor: 'center',
      w: 170,
      h: 54,
    }).id;
  },
});
