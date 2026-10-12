import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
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
  assert.equal(SchemaProjection.box_types.field.bindable, true);
  assert.deepEqual(SchemaProjection.box_types.field.bind_sides, ['left', 'right']);
});

test('Schema field authoring adds a BoxStyle row without creating a second table entity', () => {
  const { document, projection, descriptor } = createSchemaDocument();
  const root = SsvgModel.index(document).get(projection.root_ref)?.record;

  const result = SemanticCommands.addSchemaField(document, descriptor, root);
  assert.ok(result.field);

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


test('Schema fields keep stable canonical Property identity while visual row ids are positional', () => {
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
  assert.equal(firstField.property_ref, 'field_0001');

  const added = SemanticCommands.addSchemaField(document, descriptor, table).field;
  assert.equal(added.entity_ref, table.entity_ref);
  assert.equal(added.property_ref, 'field_0002');

  const rows = SsvgModel.directBoxes(document, table.id, 'row');
  SsvgModel.reorderBox(document, rows[1].id, 0);
  SsvgModel.reindexSingleColumnTable(document, table.id);

  const fields = SsvgModel.directBoxes(document, table.id, 'row')
    .flatMap(row => SsvgModel.directBoxes(document, row.id, 'field'));
  assert.deepEqual(new Set(fields.map(field => field.property_ref)), new Set(['field_0001', 'field_0002']));
  assert.deepEqual(
    new Set(document.cw.entities[0].properties.filter(property => property.property_type_ref === 'data').map(property => property.id)),
    new Set(['field_0001', 'field_0002']),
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
