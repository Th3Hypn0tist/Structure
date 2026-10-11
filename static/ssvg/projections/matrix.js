import { SsvgModel } from '../core/model.js';

const EDGE = '#3f5068';
const CELL_EDGE = '#51627a';

const rootStroke = {
  top: { enabled: true, color: EDGE },
  right: { enabled: false, color: EDGE },
  bottom: { enabled: false, color: EDGE },
  left: { enabled: false, color: EDGE },
};

const rowStroke = {
  top: { enabled: false, color: EDGE },
  right: { enabled: true, color: EDGE },
  bottom: { enabled: true, color: EDGE },
  left: { enabled: true, color: EDGE },
};

const cellStroke = {
  top: { enabled: false, color: CELL_EDGE },
  right: { enabled: true, color: CELL_EDGE },
  bottom: { enabled: false, color: CELL_EDGE },
  left: { enabled: false, color: CELL_EDGE },
};

const offStroke = {
  top: { enabled: false, color: EDGE },
  right: { enabled: false, color: EDGE },
  bottom: { enabled: false, color: EDGE },
  left: { enabled: false, color: EDGE },
};

const relationRules = {
  left: { link: true, link_type: 'relation', disallow_same_parent: true },
  right: { link: true, link_type: 'relation', disallow_same_parent: true },
};

export const MatrixProjection = Object.freeze({
  id: 'matrix',
  label: 'Matrix',
  item_types: {},
  box_types: {
    matrix: {
      defaults: {
        label: 'Matrix',
        layout: {
          direction: 'column',
          gap: 0,
          padding: 0,
          min_width: 220,
          min_height: 44,
          label_position: 'outside',
          movement: 'reorder_only',
        },
        stroke: rootStroke,
      },
      operations: {
        add_row: {
          row_type: 'row',
          cell_type: 'cell',
          control: { position: 'bottom-right', label: '+R', title: 'Add row' },
        },
        add_col: {
          column_type: 'column',
          cell_type: 'cell',
          control: { position: 'top-right', label: '+C', title: 'Add column' },
        },
      },
    },
    row: {
      defaults: {
        label: '',
        layout: {
          direction: 'row',
          gap: 0,
          padding: 0,
          min_width: 120,
          min_height: 34,
        },
        stroke: rowStroke,
      },
    },
    column: {
      defaults: {
        label: '',
        layout: {
          reference: true,
          min_width: 1,
          min_height: 1,
        },
        stroke: offStroke,
      },
    },
    cell: {
      defaults: {
        label: '',
        layout: {
          min_width: 120,
          min_height: 34,
        },
        stroke: cellStroke,
        anchors: ['left', 'right'],
      },
      anchor_rules: relationRules,
    },
  },
  seed(document, projection) {
    return SsvgModel.addBox(document, {
      id: `${projection.id}:matrix`,
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      role: 'matrix',
      ...this.box_types.matrix.defaults,
    }).id;
  },
});
