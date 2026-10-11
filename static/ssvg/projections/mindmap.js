import { SsvgModel } from '../core/model.js';

const nodeRules = {
  top: {
    link: true,
    link_type: 'branch',
    drag_empty_create: 'node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  right: {
    link: true,
    link_type: 'branch',
    drag_empty_create: 'node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  bottom: {
    link: true,
    link_type: 'branch',
    drag_empty_create: 'node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  left: {
    link: true,
    link_type: 'branch',
    drag_empty_create: 'node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
};

export const MindmapProjection = Object.freeze({
  id: 'mindmap',
  label: 'Mindmap',
  item_types: {
    node: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: nodeRules, allowed_children: ['node'] },
  },
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'node', label: 'Mindmap', x: projection.origin[0], y: projection.origin[1], w: 170, h: 54,
    }).id;
  },
});
