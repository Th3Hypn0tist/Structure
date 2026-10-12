import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
import { RuntimeState } from '../../static/ssvg/core/runtime_state.js';
import {
  ProjectionRegistry,
  SchemaProjection,
} from '../../static/ssvg/projections/index.js';

function createSchemaDocument(type = 'schema') {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'frame' });
  const group = SsvgModel.addGroup(document, { id: 'group', parent_ref: frame.id });
  const projection = {
    id: 'schema_1',
    type,
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [0, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  document.projections.push(projection);
  const descriptor = ProjectionRegistry.get(type);
  projection.root_ref = descriptor.seed(document, projection);
  return { document, projection, descriptor };
}

test('Schema is canonical and relational_schema resolves only as a compatibility alias', () => {
  assert.equal(SchemaProjection.id, 'schema');
  assert.equal(SchemaProjection.label, 'Schema');
  assert.equal(ProjectionRegistry.get('relational_schema'), SchemaProjection);
  assert.deepEqual(
    ProjectionRegistry.list().map(projection => projection.id),
    ['mindmap', 'matrix', 'schema', 'flowchart', 'timeline'],
  );
});

test('one Schema projection seeds exactly one table definition with field rows', () => {
  const { document, projection } = createSchemaDocument();
  const root = SsvgModel.index(document).get(projection.root_ref)?.record;

  assert.equal(root?.role, 'table');
  const rows = SsvgModel.directBoxes(document, root.id, 'row');
  assert.equal(rows.length, 1);

  const fields = SsvgModel.directBoxes(document, rows[0].id, 'field');
  assert.equal(fields.length, 1);
  assert.equal(fields[0].label, 'id');
  assert.equal(fields[0].property_ref, 'id');
  assert.equal(document.cw.entities[0].properties[0].id, 'id');
  assert.equal(document.cw.entities[0].properties[0].value.data_type_ref, 'string');
  assert.deepEqual(fields[0].data.semantic_targets.row, { target_kind: 'schema_property', semantic_class: 'relation' });
  assert.deepEqual(fields[0].data.semantic_targets.value, { target_kind: 'state_value', semantic_class: 'state_bind' });
  assert.equal(SchemaProjection.box_types.field.bindable, true);
  assert.deepEqual(SchemaProjection.box_types.field.bind_sides, ['left', 'right']);
});

test('Schema reserves a visible footer add-field control', () => {
  const table = SchemaProjection.box_types.table;
  assert.equal(table.operations.add_field.control.label, '+');
  assert.equal(table.operations.add_field.control.position, 'bottom-right');
  assert.deepEqual(table.defaults.layout.padding, {
    top: 0,
    right: 0,
    bottom: 24,
    left: 0,
  });
});

test('Schema field authoring adds a BoxStyle row without creating a second table entity', () => {
  const { document, projection, descriptor } = createSchemaDocument();
  const root = SsvgModel.index(document).get(projection.root_ref)?.record;

  const result = SemanticCommands.addSchemaField(document, descriptor, root);
  assert.ok(result.field);
  assert.equal(result.field.property_ref, 'field');
  assert.equal(result.field.label, 'field');
  const property = SemanticCommands.schemaProperty(document, result.field.entity_ref, result.field.property_ref);
  assert.equal(SemanticCommands.schemaPropertyType(property), 'string');
  assert.equal(result.field.data.semantic_targets.row.target_kind, 'schema_property');
  assert.equal(result.field.data.semantic_targets.value.target_kind, 'state_value');

  const tables = document.boxes.filter(box =>
    box.projection_ref === projection.id && box.role === 'table'
  );
  assert.equal(tables.length, 1);

  const rows = SsvgModel.directBoxes(document, root.id, 'row');
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.flatMap(row => SsvgModel.directBoxes(document, row.id, 'field')).map(field => field.id),
    [`${root.id}:r0:c0`, `${root.id}:r1:c0`],
  );
});


test('Schema field NAME is canonical Property identity while visual row ids are positional', () => {
  const { document, projection, descriptor } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref)?.record;
  const firstField = SsvgModel.directBoxes(
    document,
    SsvgModel.directBoxes(document, table.id, 'row')[0].id,
    'field',
  )[0];

  assert.equal(document.cw.entities.length, 1);
  assert.equal(table.entity_ref, document.cw.entities[0].id);
  assert.equal(firstField.entity_ref, table.entity_ref);
  assert.equal(firstField.property_ref, 'id');
  assert.equal(firstField.label, firstField.property_ref);

  const added = SemanticCommands.addSchemaField(document, descriptor, table).field;
  assert.equal(added.entity_ref, table.entity_ref);
  assert.equal(added.property_ref, 'field');
  assert.equal(added.label, added.property_ref);

  const rows = SsvgModel.directBoxes(document, table.id, 'row');
  SsvgModel.reorderBox(document, rows[1].id, 0);
  SsvgModel.reindexSingleColumnTable(document, table.id);

  const fields = SsvgModel.directBoxes(document, table.id, 'row')
    .flatMap(row => SsvgModel.directBoxes(document, row.id, 'field'));
  assert.deepEqual(new Set(fields.map(field => field.property_ref)), new Set(['id', 'field']));
  assert.deepEqual(
    new Set(document.cw.entities[0].properties.filter(property => property.property_type_ref === 'data').map(property => property.id)),
    new Set(['id', 'field']),
  );
});

test('canonical Link adapter preserves Property to Property endpoints exactly', () => {
  const left = createSchemaDocument();
  const rightFrame = SsvgModel.addFrame(left.document, { id: 'frame_right' });
  const rightGroup = SsvgModel.addGroup(left.document, { id: 'group_right', parent_ref: rightFrame.id });
  const rightProjection = {
    id: 'schema_2',
    type: 'schema',
    frame_ref: rightFrame.id,
    group_ref: rightGroup.id,
    origin: [400, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  left.document.projections.push(rightProjection);
  rightProjection.root_ref = SchemaProjection.seed(left.document, rightProjection);

  const fieldOf = projection => {
    const table = SsvgModel.index(left.document).get(projection.root_ref).record;
    const row = SsvgModel.directBoxes(left.document, table.id, 'row')[0];
    return SsvgModel.directBoxes(left.document, row.id, 'field')[0];
  };
  const source = fieldOf(left.projection);
  const target = fieldOf(rightProjection);

  const link = CanonicalLinkAdapter.create(left.document, {
    source_record: source,
    target_record: target,
    link_type: 'relation',
  });
  const canonical = CanonicalLinkAdapter.canonicalLink(left.document, link.id);

  assert.deepEqual(canonical.property.value.parent_ref, {
    entity_ref: source.entity_ref,
    property_ref: source.property_ref,
  });
  assert.deepEqual(canonical.property.value.child_ref, {
    entity_ref: target.entity_ref,
    property_ref: target.property_ref,
  });
  assert.equal(
    CanonicalLinkAdapter.hasEntityLevelLink(left.document, source.entity_ref, target.entity_ref, 'relation'),
    true,
  );
  assert.equal(left.document.cw.entities.some(entity => entity.id === source.id), false);
  assert.equal(left.document.cw.entities.some(entity => entity.id === target.id), false);
});


test('Schema field rename migrates canonical Property identity and representation together', () => {
  const { document, projection } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SsvgModel.directBoxes(document, table.id, 'row')[0];
  const field = SsvgModel.directBoxes(document, row.id, 'field')[0];
  const owner = document.cw.entities.find(entity => entity.id === field.entity_ref);

  SemanticCommands.renameSchemaRecord(document, field, 'account_id');

  const property = owner.properties.find(candidate => candidate.id === 'account_id');
  assert.equal(field.property_ref, 'account_id');
  assert.equal(field.label, 'account_id');
  assert.ok(property);
  assert.equal(property.value.value, null);
  assert.equal(owner.properties.some(candidate => candidate.id === 'id'), false);
});

test('Schema field rename migrates exact canonical Link endpoint addresses', () => {
  const left = createSchemaDocument();
  const frame = SsvgModel.addFrame(left.document, { id: 'rename_frame_right' });
  const group = SsvgModel.addGroup(left.document, { id: 'rename_group_right', parent_ref: frame.id });
  const projection = {
    id: 'rename_schema_2',
    type: 'schema',
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [400, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  left.document.projections.push(projection);
  projection.root_ref = SchemaProjection.seed(left.document, projection);

  const leftTable = SsvgModel.index(left.document).get(left.projection.root_ref).record;
  const leftRow = SsvgModel.directBoxes(left.document, leftTable.id, 'row')[0];
  const source = SsvgModel.directBoxes(left.document, leftRow.id, 'field')[0];
  const rightTable = SsvgModel.index(left.document).get(projection.root_ref).record;
  const rightRow = SsvgModel.directBoxes(left.document, rightTable.id, 'row')[0];
  const target = SsvgModel.directBoxes(left.document, rightRow.id, 'field')[0];

  const link = CanonicalLinkAdapter.create(left.document, {
    source_record: source,
    target_record: target,
    link_type: 'relation',
  });

  SemanticCommands.renameSchemaRecord(left.document, source, 'account_id');

  const canonical = CanonicalLinkAdapter.canonicalLink(left.document, link.id);
  assert.deepEqual(canonical.property.value.parent_ref, {
    entity_ref: source.entity_ref,
    property_ref: 'account_id',
  });
  assert.deepEqual(canonical.property.value.child_ref, {
    entity_ref: target.entity_ref,
    property_ref: 'id',
  });
  assert.equal(source.property_ref, 'account_id');
});

test('Schema field rename rejects duplicate Property identity without partial mutation', () => {
  const { document, projection, descriptor } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const added = SemanticCommands.addSchemaField(document, descriptor, table).field;
  const owner = document.cw.entities.find(entity => entity.id === table.entity_ref);

  assert.throws(
    () => SemanticCommands.renameSchemaRecord(document, added, 'id'),
    /Schema Property id already exists/,
  );
  assert.equal(added.property_ref, 'field');
  assert.equal(added.label, 'field');
  assert.deepEqual(
    owner.properties.filter(property => property.property_type_ref === 'data').map(property => property.id),
    ['id', 'field'],
  );
});

test('Schema field delete removes canonical Property and exact incident Links then reindexes visual rows', () => {
  const left = createSchemaDocument();
  const table = SsvgModel.index(left.document).get(left.projection.root_ref).record;
  const firstRow = SsvgModel.directBoxes(left.document, table.id, 'row')[0];
  const first = SsvgModel.directBoxes(left.document, firstRow.id, 'field')[0];
  const second = SemanticCommands.addSchemaField(left.document, left.descriptor, table).field;
  SemanticCommands.renameSchemaRecord(left.document, second, 'other_id');

  const frame2 = SsvgModel.addFrame(left.document, { id: 'delete_frame_right' });
  const group2 = SsvgModel.addGroup(left.document, { id: 'delete_group_right', parent_ref: frame2.id });
  const projection2 = {
    id: 'delete_schema_2',
    type: 'schema',
    frame_ref: frame2.id,
    group_ref: group2.id,
    origin: [400, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  left.document.projections.push(projection2);
  projection2.root_ref = SchemaProjection.seed(left.document, projection2);
  const rightTable = SsvgModel.index(left.document).get(projection2.root_ref).record;
  const rightRow = SsvgModel.directBoxes(left.document, rightTable.id, 'row')[0];
  const right = SsvgModel.directBoxes(left.document, rightRow.id, 'field')[0];

  CanonicalLinkAdapter.create(left.document, {
    source_record: first,
    target_record: right,
    link_type: 'relation',
  });
  assert.equal(left.document.links.length, 1);

  const result = SemanticCommands.removeSchemaField(left.document, first.id);
  assert.ok(result.refMap instanceof Map);
  assert.equal(left.document.links.length, 0);

  const owner = left.document.cw.entities.find(entity => entity.id === table.entity_ref);
  assert.equal(owner.properties.some(property => property.id === first.property_ref), false);
  assert.equal(owner.properties.some(property => property.id === second.property_ref), true);

  const remainingRows = SsvgModel.directBoxes(left.document, table.id, 'row');
  assert.equal(remainingRows.length, 1);
  const remaining = SsvgModel.directBoxes(left.document, remainingRows[0].id, 'field')[0];
  assert.equal(remaining.id, `${table.id}:r0:c0`);
  assert.equal(remaining.property_ref, second.property_ref);
});


test('Schema TYPE edits canonical Property semantics without creating runtime VALUE truth', () => {
  const { document, projection } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SsvgModel.directBoxes(document, table.id, 'row')[0];
  const field = SsvgModel.directBoxes(document, row.id, 'field')[0];

  SemanticCommands.setSchemaPropertyType(document, field, 'number');
  const property = SemanticCommands.schemaProperty(document, field.entity_ref, field.property_ref);

  assert.equal(SemanticCommands.schemaPropertyType(property), 'number');
  assert.equal(property.value.value, null);
  assert.equal(Object.prototype.hasOwnProperty.call(document, 'runtime_values'), false);
});


test('Schema VALUE lives outside canonical CW and is keyed by exact Property address', () => {
  const { document, projection } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SsvgModel.directBoxes(document, table.id, 'row')[0];
  const field = SsvgModel.directBoxes(document, row.id, 'field')[0];
  const property = SemanticCommands.schemaProperty(document, field.entity_ref, field.property_ref);

  SemanticCommands.setSchemaRuntimeValue(document, field, 21.5);

  assert.equal(SemanticCommands.schemaRuntimeValue(document, field), 21.5);
  assert.equal(RuntimeState.get(document, field.entity_ref, field.property_ref), 21.5);
  assert.equal(property.value.value, null);
  assert.deepEqual(Object.keys(document.runtime_values), [JSON.stringify([field.entity_ref, field.property_ref])]);
});

test('Schema rename migrates runtime VALUE key atomically with Property identity', () => {
  const { document, projection } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SsvgModel.directBoxes(document, table.id, 'row')[0];
  const field = SsvgModel.directBoxes(document, row.id, 'field')[0];

  SemanticCommands.setSchemaRuntimeValue(document, field, true);
  SemanticCommands.renameSchemaRecord(document, field, 'enabled');

  assert.equal(RuntimeState.has(document, field.entity_ref, 'id'), false);
  assert.equal(RuntimeState.get(document, field.entity_ref, 'enabled'), true);
  assert.equal(field.property_ref, 'enabled');
});

test('multiple Schema representations of one Property observe one runtime VALUE slot', () => {
  const { document, projection } = createSchemaDocument();
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SsvgModel.directBoxes(document, table.id, 'row')[0];
  const field = SsvgModel.directBoxes(document, row.id, 'field')[0];
  const mirror = { ...field, id: 'mirror_field' };

  SemanticCommands.setSchemaRuntimeValue(document, field, 42);
  assert.equal(SemanticCommands.schemaRuntimeValue(document, mirror), 42);
});
