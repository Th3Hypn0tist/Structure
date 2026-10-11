import { SsvgModel } from '../core/model.js';

export const RelationalSchemaProjection = Object.freeze({
  id: 'relational_schema',
  label: 'Relations',
  item_types: {
    table: { anchors: ['left', 'right'], allowed_children: ['field'] },
    field: { anchors: ['left', 'right'], allowed_children: [] },
  },
  seed(document, projection) {
    const [ox, oy] = projection.origin;
    const customer = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'table', label: 'customer', anchors: ['left', 'right'], x: ox - 190, y: oy, w: 210, h: 210,
    });
    const order = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'table', label: 'order', anchors: ['left', 'right'], x: ox + 190, y: oy, w: 210, h: 210,
    });
    const customerFields = ['id PK', 'name', 'email'].map((label, i) => SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: customer.id,
      item_type: 'field', label, anchors: ['left', 'right'], x: ox - 190, y: oy - 45 + i * 48, w: 176, h: 34,
    }));
    const orderFields = ['id PK', 'customer_id FK', 'status'].map((label, i) => SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: order.id,
      item_type: 'field', label, anchors: ['left', 'right'], x: ox + 190, y: oy - 45 + i * 48, w: 176, h: 34,
    }));
    SsvgModel.addLink(document, {
      projection_ref: projection.id,
      source_ref: orderFields[1].id,
      target_ref: customerFields[0].id,
      link_type: 'foreign_key',
      label: 'FK',
    });
    return customer.id;
  },
  defaultChildType(parentType) { return parentType === 'table' ? 'field' : null; },
});
