import { SsvgModel } from '../core/model.js';

export const MatrixProjection = Object.freeze({
  id: 'matrix',
  label: 'Matrix',
  item_types: {
    matrix: {
      anchors: ['top', 'bottom'],
      anchor_rules: {
        top: { add: ['row'], link: true, placement: 'top', link_type: 'relation' },
        bottom: { add: ['row'], link: true, placement: 'bottom', link_type: 'relation' },
      },
      allowed_children: ['row'],
    },
    row: {
      anchors: ['left', 'right'],
      anchor_rules: {
        left: { add: ['cell'], link: true, placement: 'left', link_type: 'relation' },
        right: { add: ['cell'], link: true, placement: 'right', link_type: 'relation' },
      },
      allowed_children: ['cell'],
    },
    cell: {
      anchors: ['left', 'right'],
      anchor_rules: {
        left: { link: true, link_type: 'relation' },
        right: { link: true, link_type: 'relation' },
      },
      allowed_children: [],
    },
  },
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'matrix', label: 'Matrix', x: projection.origin[0], y: projection.origin[1], w: 520, h: 230,
    }).id;
  },
});
