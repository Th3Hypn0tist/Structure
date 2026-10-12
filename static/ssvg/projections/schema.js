import { SsvgModel } from '../core/model.js';

const EDGE = '#3f5068';
const FIELD_EDGE = '#51627a';

const fieldRules = {
  left: {
    link: true,
    link_type: 'relation',
    target_role: 'field',
    disallow_same_ancestor_role: 'table',
  },
  right: {
    link: true,
    link_type: 'relation',
    target_role: 'field',
    disallow_same_ancestor_role: 'table',
  },
};

const offStroke = {
  top: { enabled: false, color: FIELD_EDGE },
  right: { enabled: false, color: FIELD_EDGE },
  bottom: { enabled: false, color: FIELD_EDGE },
  left: { enabled: false, color: FIELD_EDGE },
};

export const SchemaProjection = Object.freeze({
  id: 'schema',
  label: 'Schema',
  layout_class: 'box',
  item_types: {},
  box_types: {
    table: {
      defaults: {
        label: 'Table',
        layout: {
          direction: 'column',
          gap: 0,
          padding: 0,
          min_width: 176,
          min_height: 34,
          label_position: 'outside',
          movement: 'reorder_only',
        },
        stroke: {
          top: { enabled: true, color: EDGE },
          right: { enabled: false, color: EDGE },
          bottom: { enabled: false, color: EDGE },
          left: { enabled: false, color: EDGE },
        },
      },
      operations: {
        add_field: {
          row_type: 'row',
          cell_type: 'field',
          control: { position: 'bottom-right', label: '+F', title: 'Add field' },
        },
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
    row: {
      defaults: {
        label: '',
        layout: {
          direction: 'row',
          gap: 0,
          padding: 0,
          min_width: 176,
          min_height: 34,
        },
        stroke: {
          top: { enabled: false, color: EDGE },
          right: { enabled: true, color: EDGE },
          bottom: { enabled: true, color: EDGE },
          left: { enabled: true, color: EDGE },
        },
      },
    },
    field: {
      bindable: true,
      bind_sides: ['left', 'right'],
      defaults: {
        label: 'field',
        layout: { min_width: 176, min_height: 34 },
        stroke: offStroke,
        anchors: ['left', 'right'],
      },
      anchor_rules: fieldRules,
    },
  },
  seed(document, projection) {
    const table = SsvgModel.addBox(document, {
      id: `${projection.id}:table`,
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      role: 'table',
      ...this.box_types.table.defaults,
    });
    const column = SsvgModel.addBox(document, {
      id: `${table.id}:c0`,
      projection_ref: projection.id,
      parent_ref: table.id,
      role: 'column',
      ...this.box_types.column.defaults,
    });
    const row = SsvgModel.addBox(document, {
      id: `${table.id}:r0`,
      projection_ref: projection.id,
      parent_ref: table.id,
      role: 'row',
      ...this.box_types.row.defaults,
    });
    SsvgModel.addBox(document, {
      id: `${table.id}:r0:c0`,
      projection_ref: projection.id,
      parent_ref: row.id,
      role: 'field',
      row_ref: row.id,
      col_ref: column.id,
      ...this.box_types.field.defaults,
      label: 'id',
    });
    column.member_refs = [`${table.id}:r0:c0`];
    return table.id;
  },
});

export const RelationalSchemaProjection = SchemaProjection;
