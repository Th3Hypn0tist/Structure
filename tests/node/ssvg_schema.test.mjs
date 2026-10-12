import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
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
