import { SsvgModel } from '../core/model.js';

export const MatrixProjection = Object.freeze({
  id: 'matrix',
  label: 'Matrix',
  item_types: {
    matrix: {
      label_position: 'header',
      add_control: { position: 'bottom-right', add: ['row'], title: 'Add row' },
      anchors: ['top', 'bottom'],
      anchor_rules: {
        top: { add: ['row'], link: false, placement: 'top' },
        bottom: { add: ['row'], link: false, placement: 'bottom' },
      },
      allowed_children: ['row'], child_layout: { mode: 'ordered', family: 'table', movement: 'reorder_only', axis: 'y', padding: 18, gap: 12 },
    },
    row: {
      add_control: { position: 'bottom-right', add: ['cell'], title: 'Add cell' },
      anchors: ['left', 'right'],
      anchor_rules: {
        left: { add: ['cell'], link: false, placement: 'left' },
        right: { add: ['cell'], link: false, placement: 'right' },
      },
      allowed_children: ['cell'], child_layout: { mode: 'ordered', family: 'table', movement: 'reorder_only', axis: 'x', padding: 18, gap: 12 },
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
