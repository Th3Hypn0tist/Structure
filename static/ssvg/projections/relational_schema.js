import { SsvgModel } from '../core/model.js';

export const RelationalSchemaProjection = Object.freeze({
  id: 'relational_schema',
  label: 'Relations',
  item_types: {
    table: {
      label_position: 'header',
      add_control: { position: 'bottom-right', add: ['field'], title: 'Add field' },
      anchors: ['left', 'right', 'bottom'],
      anchor_rules: {
        left: { link: true, link_type: 'relation' },
        right: { link: true, link_type: 'relation' },
        bottom: { add: ['field'], link: false, placement: 'bottom' },
      },
      allowed_children: ['field'], child_layout: { mode: 'ordered', family: 'table', movement: 'reorder_only', axis: 'y', padding: 18, gap: 10 },
    },
    field: {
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
      item_type: 'table', label: 'table', anchors: ['left', 'right', 'bottom'], x: ox, y: oy, w: 210, h: 210,
    });
    SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: table.id,
      item_type: 'field', label: 'id PK', anchors: ['left', 'right'], x: ox, y: oy - 45, w: 176, h: 34,
    });
    return table.id;
  },
});
