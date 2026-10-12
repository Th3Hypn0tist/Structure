import { SsvgModel } from '../core/model.js';

const EDGE = '#3f5068';
const FIELD_EDGE = '#51627a';

function ensureCanonicalWorkingSet(document) {
  if (!document.cw || typeof document.cw !== 'object') document.cw = { entities: [] };
  if (!Array.isArray(document.cw.entities)) document.cw.entities = [];
  return document.cw;
}

function addSchemaEntity(document, projection, name = 'Schema') {
  const cw = ensureCanonicalWorkingSet(document);
  const entityRef = `${projection.id}:schema`;
  let entity = cw.entities.find(candidate => candidate.id === entityRef) ?? null;
  if (!entity) {
    entity = {
      id: entityRef,
      name,
      entity_type_ref: 'schema',
      status: 'unlocked',
      properties: [],
    };
    cw.entities.push(entity);
  }
  if (!Array.isArray(entity.properties)) entity.properties = [];
  return entity;
}

function addSchemaFieldProperty(entity, propertyRef, typeRef = 'string') {
  const property = {
    id: propertyRef,
    property_type_ref: 'data',
    ruleset_ref: 'RULESET_DATA',
    status: 'unlocked',
    value: {
      data_type_ref: typeRef,
      value: null,
      properties: {},
    },
  };
  entity.properties.push(property);
  return property;
}

function schemaTargetMetadata() {
  return {
    row: {
      target_kind: 'schema_property',
      semantic_class: 'relation',
    },
    value: {
      target_kind: 'state_value',
      semantic_class: 'state_bind',
    },
  };
}

const fieldRules = {
  left: {
    link: true,
    link_type: 'relation',
    accept_link_types: ['relation'],
    target_role: 'field',
    disallow_same_ancestor_role: 'table',
  },
  right: {
    link: true,
    link_type: 'relation',
    accept_link_types: ['relation'],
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
          // Reserve a footer strip for the add-field control. Child rows render
          // above it, so the control cannot be covered by field BOXes.
          padding: { top: 0, right: 0, bottom: 24, left: 0 },
          min_width: 336,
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
          control: { position: 'bottom-right', label: '+', title: 'Add field' },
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
          min_width: 336,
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
      target_kinds: ['schema_property', 'state_value'],
      defaults: {
        label: 'field',
        layout: { min_width: 336, min_height: 34 },
        stroke: offStroke,
        anchors: ['left', 'right'],
      },
      anchor_rules: fieldRules,
    },
  },
  seed(document, projection) {
    const entity = addSchemaEntity(document, projection, 'Schema');
    addSchemaFieldProperty(entity, 'id', 'string');

    const table = SsvgModel.addBox(document, {
      id: `${projection.id}:table`,
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      role: 'table',
      entity_ref: entity.id,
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
      entity_ref: entity.id,
      property_ref: 'id',
      ...this.box_types.field.defaults,
      label: 'id',
      data: { semantic_targets: schemaTargetMetadata() },
    });
    column.member_refs = [`${table.id}:r0:c0`];
    return table.id;
  },
});

export const RelationalSchemaProjection = SchemaProjection;
