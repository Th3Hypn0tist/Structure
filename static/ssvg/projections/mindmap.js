import { SsvgModel } from '../core/model.js';

const hierarchyRules = {
  top: {
    hierarchy: true,
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  right: {
    hierarchy: true,
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  bottom: {
    hierarchy: true,
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  left: {
    hierarchy: true,
    add: ['node'],
    drag_empty_create: ['node'],
    drag_empty_title: 'Mindmap node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
};

export const MindmapProjection = Object.freeze({
  id: 'mindmap',
  label: 'Mindmap',
  layout_class: 'float',
  semantic_model: 'label_text_parent_child_hierarchy',
  auto_align: { default: true, parent_source: 'parent_ref' },
  graph: { link_type: 'parent', create_types: ['node'] },
  item_types: {
    node: {
      anchors: ['top', 'right', 'bottom', 'left'],
      anchor_rules: hierarchyRules,
      allowed_children: ['node'],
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
