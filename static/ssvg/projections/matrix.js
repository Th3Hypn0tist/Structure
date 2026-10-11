import { SsvgModel } from '../core/model.js';

const MATRIX_DEFAULTS = Object.freeze({ w: 220, h: 120 });
const ROW_DEFAULTS = Object.freeze({ w: 180, h: 50 });
const CELL_DEFAULTS = Object.freeze({ w: 120, h: 34 });

export const MatrixProjection = Object.freeze({
  id: 'matrix',
  label: 'Matrix',
  item_types: {
    matrix: {
      defaults: MATRIX_DEFAULTS,
      label_position: 'header',
      operations: {
        add_row: {
          row_type: 'row',
          cell_type: 'cell',
          fill_from_columns: true,
          control: { position: 'bottom-right', label: '+R', title: 'Add row' },
        },
        add_col: {
          row_type: 'row',
          cell_type: 'cell',
          control: { position: 'top-right', label: '+C', title: 'Add column' },
        },
      },
      anchors: [],
      anchor_rules: {},
      allowed_children: ['row'],
      child_layout: {
        mode: 'ordered',
        family: 'table',
        movement: 'reorder_only',
        axis: 'y',
        padding: 18,
        gap: 10,
        auto_size: true,
        cross_auto_size: true,
      },
    },
    row: {
      defaults: ROW_DEFAULTS,
      anchors: [],
      anchor_rules: {},
      allowed_children: ['cell'],
      child_layout: {
        mode: 'ordered',
        family: 'table',
        movement: 'reorder_only',
        axis: 'x',
        padding: 12,
        gap: 8,
        auto_size: true,
        cross_auto_size: true,
      },
    },
    cell: {
      defaults: CELL_DEFAULTS,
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
      ...MATRIX_DEFAULTS,
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: 'matrix',
      label: 'Matrix',
      anchors: [],
      data: { columns: 0 },
      x: projection.origin[0],
      y: projection.origin[1],
    }).id;
  },
});
