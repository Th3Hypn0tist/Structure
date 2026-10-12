import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
import { MatrixProjection } from '../../static/ssvg/projections/matrix.js';

function setupMatrix() {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'matrix-frame' });
  const group = SsvgModel.addGroup(document, { id: 'matrix-group', parent_ref: frame.id });
  const projection = {
    id: 'matrix-1',
    type: 'matrix',
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [0, 0],
    child_group_positions: {},
    child_group_settings: {},
    matrix_link_type_ref: 'relation',
  };
  document.projections.push(projection);
  projection.root_ref = MatrixProjection.seed(document, projection);
  const matrix = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SemanticCommands.addMatrixRow(document, MatrixProjection, matrix).row;
  const column = SemanticCommands.addMatrixColumn(document, MatrixProjection, matrix).column;
  const cell = SsvgModel.directBoxes(document, row.id, 'cell')[0];
  return { document, projection, matrix, row, column, cell };
}

function endpointItem(document, id, label = id) {
  return SsvgModel.addItem(document, {
    id: `record:${id}`,
    entity_ref: id,
    item_type: 'node',
    label,
  });
}

test('Matrix cell is derived from directed canonical Link existence, not local boolean state', () => {
  const { document, row, column, cell } = setupMatrix();
  const source = endpointItem(document, 'ENTITY_A', 'A');
  const target = endpointItem(document, 'ENTITY_B', 'B');

  SemanticCommands.bindMatrixAxis(document, row, source);
  SemanticCommands.bindMatrixAxis(document, column, target);

  cell.data.value = true;
  assert.equal(SemanticCommands.matrixCellContext(document, cell.id, 'relation').value, false);

  const on = SemanticCommands.toggleMatrixCell(document, cell.id, 'relation');
  assert.equal(on.value, true);
  assert.equal(on.changed, 'created');
  assert.equal(document.links.length, 0);
  assert.equal(CanonicalLinkAdapter.hasEntityLevelLink(document, 'ENTITY_A', 'ENTITY_B', 'relation'), true);
  assert.equal(CanonicalLinkAdapter.hasEntityLevelLink(document, 'ENTITY_B', 'ENTITY_A', 'relation'), false);

  const off = SemanticCommands.toggleMatrixCell(document, cell.id, 'relation');
  assert.equal(off.value, false);
  assert.equal(off.changed, 'removed');
  assert.equal(CanonicalLinkAdapter.hasEntityLevelLink(document, 'ENTITY_A', 'ENTITY_B', 'relation'), false);
});

test('Matrix supports exact Property to Property endpoints and open Link types', () => {
  const { document, row, column, cell } = setupMatrix();
  document.cw.entities.push(
    {
      id: 'TABLE_A',
      name: 'A',
      entity_type_ref: 'schema',
      status: 'unlocked',
      properties: [{
        id: 'account_id',
        property_type_ref: 'data',
        ruleset_ref: 'RULESET_DATA',
        status: 'unlocked',
        value: { data_type_ref: 'schema_field', value: { name: 'account_id' }, properties: {} },
      }],
    },
    {
      id: 'TABLE_B',
      name: 'B',
      entity_type_ref: 'schema',
      status: 'unlocked',
      properties: [{
        id: 'id',
        property_type_ref: 'data',
        ruleset_ref: 'RULESET_DATA',
        status: 'unlocked',
        value: { data_type_ref: 'schema_field', value: { name: 'id' }, properties: {} },
      }],
    },
  );

  const source = SsvgModel.addBox(document, {
    id: 'field-a',
    role: 'field',
    label: 'account_id',
    entity_ref: 'TABLE_A',
    property_ref: 'account_id',
  });
  const target = SsvgModel.addBox(document, {
    id: 'field-b',
    role: 'field',
    label: 'id',
    entity_ref: 'TABLE_B',
    property_ref: 'id',
  });

  SemanticCommands.bindMatrixAxis(document, row, source);
  SemanticCommands.bindMatrixAxis(document, column, target);
  const result = SemanticCommands.toggleMatrixCell(document, cell.id, 'references');

  assert.equal(result.value, true);
  const matches = CanonicalLinkAdapter.canonicalLinksBetween(
    document,
    { entity_ref: 'TABLE_A', property_ref: 'account_id' },
    { entity_ref: 'TABLE_B', property_ref: 'id' },
    'references',
  );
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0].property.value.parent_ref, {
    entity_ref: 'TABLE_A',
    property_ref: 'account_id',
  });
  assert.deepEqual(matches[0].property.value.child_ref, {
    entity_ref: 'TABLE_B',
    property_ref: 'id',
  });
});

test('Matrix OFF removes every exact duplicate matching the selected directed relation', () => {
  const { document, row, column, cell } = setupMatrix();
  const source = endpointItem(document, 'ENTITY_A', 'A');
  const target = endpointItem(document, 'ENTITY_B', 'B');
  SemanticCommands.bindMatrixAxis(document, row, source);
  SemanticCommands.bindMatrixAxis(document, column, target);

  CanonicalLinkAdapter.createCanonical(document, {
    source_record: row,
    target_record: column,
    link_type: 'dependency',
  });
  CanonicalLinkAdapter.createCanonical(document, {
    source_record: row,
    target_record: column,
    link_type: 'dependency',
  });
  assert.equal(
    CanonicalLinkAdapter.canonicalLinksBetween(document, 'ENTITY_A', 'ENTITY_B', 'dependency').length,
    2,
  );

  const result = SemanticCommands.toggleMatrixCell(document, cell.id, 'dependency');
  assert.equal(result.value, false);
  assert.equal(
    CanonicalLinkAdapter.canonicalLinksBetween(document, 'ENTITY_A', 'ENTITY_B', 'dependency').length,
    0,
  );
});

test('Matrix cell cannot author semantics before both axes resolve canonical endpoints', () => {
  const { document, row, cell } = setupMatrix();
  const source = endpointItem(document, 'ENTITY_A', 'A');
  SemanticCommands.bindMatrixAxis(document, row, source);

  const state = SemanticCommands.matrixCellContext(document, cell.id, 'relation');
  assert.equal(state.ready, false);
  assert.throws(
    () => SemanticCommands.toggleMatrixCell(document, cell.id, 'relation'),
    /both row and column/,
  );
});
