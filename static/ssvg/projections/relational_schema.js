import { SsvgModel } from '../core/model.js';

const TABLE_DEFAULTS = Object.freeze({ w: 210, h: 210 });
const FIELD_DEFAULTS = Object.freeze({ w: 176, h: 34 });

export const RelationalSchemaProjection = Object.freeze({
  id: 'relational_schema',
  label: 'Relations',
  item_types: {
    table: {
      defaults: TABLE_DEFAULTS,
      label_position: 'header',
      operations: {
        add_col: {
          cell_type: 'field',
          control: { position: 'bottom-right', label: '+C', title: 'Add column' },
        },
      },
      anchors: ['left', 'right', 'bottom'],
      anchor_rules: {
        left: { link: true, link_type: 'relation' },
        right: { link: true, link_type: 'relation' },
        bottom: { add: ['field'], link: false, placement: 'bottom' },
      },
      allowed_children: ['field'],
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
    field: {
      defaults: FIELD_DEFAULTS,
      anchors: ['left', 'right'],
      anchor_rules: {
        left: { link: true, link_type: 'foreign_key' },
        right: { link: true, link_type: 'foreign_key' },
      },
      allowed_children: [],
    },
  },
  seed(document, projection) {
    const [ox, oy] = projection.origin;
    const table = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      ...TABLE_DEFAULTS,
      item_type: 'table', label: 'table', anchors: ['left', 'right', 'bottom'], x: ox, y: oy,
    });
    SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: table.id,
      ...FIELD_DEFAULTS,
      item_type: 'field', label: 'id PK', anchors: ['left', 'right'], x: ox, y: oy - 45,
    });
    return table.id;
  },
});
