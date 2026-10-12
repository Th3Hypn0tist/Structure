import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
import { SchemaProjection } from '../../static/ssvg/projections/schema.js';
import { TargetAdapterRegistry, TargetExport } from '../../static/ssvg/core/target_export.js';

function schemaDocument() {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'schema-frame' });
  const group = SsvgModel.addGroup(document, { id: 'schema-group', parent_ref: frame.id });
  const projection = {
    id: 'schema-projection',
    type: 'schema',
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [0, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  document.projections.push(projection);
  projection.root_ref = SchemaProjection.seed(document, projection);
  const table = SsvgModel.index(document).get(projection.root_ref).record;
  const row = SsvgModel.directBoxes(document, table.id, 'row')[0];
  const field = SsvgModel.directBoxes(document, row.id, 'field')[0];
  SemanticCommands.renameSchemaRecord(document, field, 'temperature');
  SemanticCommands.setSchemaPropertyType(document, field, 'number');
  SemanticCommands.setSchemaRuntimeValue(document, field, 21.5);
  return { document, field };
}

function addStateBind(document, field) {
  document.cw.entities.push({
    id: 'SOURCE',
    name: 'Source',
    entity_type_ref: 'generic',
    status: 'unlocked',
    properties: [],
  });
  const source = SsvgModel.addItem(document, {
    id: 'source-record',
    entity_ref: 'SOURCE',
    item_type: 'node',
    label: 'Source',
  });
  return CanonicalLinkAdapter.create(document, {
    source_record: source,
    target_record: field,
    link_type: 'state_bind',
  });
}

test('target adapter registry is open-ended and has no privileged default target', () => {
  const registry = new TargetAdapterRegistry();
  assert.deepEqual(registry.list(), []);

  registry.register({
    id: 'example-a',
    version: '1.0.0',
    capabilities: [],
    materialize: () => ({ artifacts: [{ name: 'a.txt', content: 'a' }] }),
  });
  registry.register({
    id: 'example-b',
    version: '2.0.0',
    capabilities: [],
    materialize: () => ({ artifacts: [{ name: 'b.txt', content: 'b' }] }),
  });

  assert.deepEqual(registry.list().map(item => item.id), ['example-a', 'example-b']);
});

test('target readiness reports unsupported semantics instead of silently dropping StateBind', () => {
  const { document, field } = schemaDocument();
  addStateBind(document, field);

  const registry = new TargetAdapterRegistry();
  registry.register({
    id: 'schema-only',
    version: '1.0.0',
    capabilities: ['schema_variables', 'runtime_value_initialization'],
    materialize: () => ({ artifacts: [{ name: 'config.json', content: '{}' }] }),
  });

  const readiness = registry.readiness(document, 'schema-only');
  assert.equal(readiness.semantic_ready, true);
  assert.equal(readiness.target_ready, false);
  assert.ok(readiness.diagnostics.some(item =>
    item.code === 'UNSUPPORTED_TARGET_CAPABILITY' && item.capability === 'state_bind'
  ));
  assert.throws(
    () => registry.materialize(document, 'schema-only'),
    error => error.code === 'TARGET_EXPORT_NOT_READY',
  );
});

test('materialization uses Schema Property.id, runtime VALUE and explicit StateBind provenance', () => {
  const { document, field } = schemaDocument();
  addStateBind(document, field);
  const canonicalBefore = structuredClone(document.cw);

  const registry = new TargetAdapterRegistry();
  registry.register({
    id: 'test-runtime',
    version: '3.2.1',
    capabilities: ['schema_variables', 'runtime_value_initialization', 'state_bind'],
    materialize: context => ({
      artifacts: [{
        name: 'runtime.json',
        content: JSON.stringify({
          variables: context.variables,
          state_bindings: context.state_bindings,
        }),
      }],
    }),
  });

  const readiness = registry.readiness(document, 'test-runtime');
  assert.equal(readiness.semantic_ready, true);
  assert.equal(readiness.target_ready, true);

  const result = registry.materialize(document, 'test-runtime');
  const payload = JSON.parse(result.artifacts[0].content);
  assert.equal(payload.variables[0].logical_name, 'temperature');
  assert.equal(payload.variables[0].initial_value, 21.5);
  assert.deepEqual(payload.variables[0].source, {
    entity_ref: field.entity_ref,
    property_ref: 'temperature',
  });
  assert.equal(payload.state_bindings[0].target_ref.property_ref, 'temperature');
  assert.equal(result.provenance.target_adapter.id, 'test-runtime');
  assert.equal(result.provenance.generated_artifact_canonical, false);
  assert.equal(result.provenance.export_executes_target, false);
  assert.deepEqual(document.cw, canonicalBefore);
});

test('capability scan remains backend-agnostic and explicit', () => {
  const { document, field } = schemaDocument();
  addStateBind(document, field);
  assert.deepEqual(TargetExport.requiredCapabilities(document), [
    'runtime_value_initialization',
    'schema_variables',
    'state_bind',
  ]);
});
