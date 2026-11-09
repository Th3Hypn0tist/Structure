import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGeneral, renameGeneral, deleteLeafGeneral, duplicateLeafGeneral,
} from '../../static/cw/authoring.js';

const abs = (id, children = [], extra = []) => ({
  id, name: id, entity_type_ref: 'ABS', status: 'unlocked',
  properties: [{
    id: 'MEMBERS', property_type_ref: 'members', ruleset_ref: 'RULESET_MEMBERS',
    status: 'unlocked', value: { member_refs: children, properties: {} },
  }, ...extra],
});

test('canonical ABS create, rename, duplicate and leaf delete preserve untouched input', () => {
  const original = { entities: [abs('#ABS:Root', ['#ABS:Root:A']), abs('#ABS:Root:A')] };
  const snapshot = structuredClone(original);
  const created = createGeneral(original, '#ABS:Root', 'New General');
  assert.deepEqual(original, snapshot);
  assert.equal(created.entity_ref, '#ABS:Root:New_General');
  const renamed = renameGeneral(created.model, created.entity_ref, 'Renamed');
  assert.equal(renamed.model.entities.at(-1).name, 'Renamed');
  const copied = duplicateLeafGeneral(renamed.model, created.entity_ref);
  assert.equal(copied.model.entities.at(-1).entity_type_ref, 'ABS');
  assert.equal(copied.model.entities.at(-1).properties[0].value.member_refs.length, 0);
  const deleted = deleteLeafGeneral(copied.model, copied.entity_ref);
  assert.equal(deleted.model.entities.some(x => x.id === copied.entity_ref), false);
  assert.equal(deleted.model.entities[0].properties[0].value.member_refs.includes(copied.entity_ref), false);
  assert.equal(deleted.model.entities.some(x => x.id === created.entity_ref), true);
});

test('reject referenced and nonempty ABS deletion without data loss', () => {
  const model = { entities: [
    abs('#ABS:Root', ['#ABS:A']),
    abs('#ABS:A', ['#ABS:B']),
    abs('#ABS:B'),
    abs('#ABS:Other', [], [{ id:'LINK', property_type_ref:'link',
      ruleset_ref:'RULESET_LINK_RELATION', status:'unlocked',
      value:{ parent_ref:'#ABS:B', child_ref:'#ABS:Other', properties:{} } }]),
  ] };
  const original = structuredClone(model);
  assert.throws(() => deleteLeafGeneral(model, '#ABS:A'), /nonempty/);
  assert.throws(() => deleteLeafGeneral(model, '#ABS:B'), /referenced/);
  assert.deepEqual(model, original);
});

test('never clone complex canonical references or overwrite locked identity', () => {
  const model = { entities: [
    abs('#ABS:Root',['#ABS:A']),
    abs('#ABS:A',[],[{ id:'DATA', property_type_ref:'data',
      ruleset_ref:'RULESET_DATA', status:'unlocked', value: { value: 42 } }]),
  ] };
  assert.throws(() => duplicateLeafGeneral(model,'#ABS:A'), /reference remapping/);
  model.entities[1].status = 'locked';
  assert.throws(() => renameGeneral(model,'#ABS:A','new'), /Locked/);
  assert.throws(() => deleteLeafGeneral(model,'#ABS:A'), /Locked/);
});

test('locked canonical parent MEMBERS blocks implicit mutation', () => {
  const lockedParent = abs('#ABS:Root', ['#ABS:Child']);
  lockedParent.properties[0].status = 'locked';
  const model = { entities: [lockedParent, abs('#ABS:Child')] };
  const original = structuredClone(model);
  assert.throws(() => createGeneral(model, '#ABS:Root', 'new'), /Locked parent/);
  assert.throws(() => deleteLeafGeneral(model, '#ABS:Child'), /Locked parent/);
  assert.deepEqual(model, original);
});

test('contract references outside entities also block canonical deletion', () => {
  const model = {
    entities: [abs('#ABS:Root', ['#ABS:Child']), abs('#ABS:Child')],
    references: [{ id: 'ref', target_ref: '#ABS:Child', purpose: 'link' }],
  };
  assert.throws(() => deleteLeafGeneral(model, '#ABS:Child'), /External canonical contract/);
});
