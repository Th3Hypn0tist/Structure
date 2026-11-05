import test from 'node:test';
import assert from 'node:assert/strict';
import { cwNavigation } from '../../static/ssvg/core/cw_navigation.js';

const members = member_refs => ({
  id: 'MEMBERS',
  property_type_ref: 'members',
  ruleset_ref: 'RULESET_MEMBERS',
  value: { member_refs, properties: {} },
});
const entity = (id, memberRefs = [], name = id) => ({
  id, name, entity_type_ref: id.startsWith('#ABS:') ? 'ABS' : 'FILE',
  properties: [members(memberRefs)],
});

test('ABS headings are the canonical MEMBERS hierarchy, not identity path guesses', () => {
  const model = { entities: [
    entity('#ABS:root', ['#ABS:one', '#FILE:top']),
    entity('#ABS:one', ['#FILE:child'], 'One'),
    entity('#FILE:top'),
    entity('#FILE:child'),
  ] };
  const nav = cwNavigation(model);
  assert.deepEqual(nav.roots, ['#ABS:root']);
  assert.deepEqual(nav.children('#ABS:root'), ['#ABS:one']);
  assert.deepEqual(nav.view('#ABS:root').refs, ['#ABS:root', '#ABS:one', '#FILE:top']);
  assert.deepEqual(nav.view('#ABS:one').refs, ['#ABS:one', '#FILE:child']);
  assert.equal(nav.byRef.get('#ABS:one').name, 'One');
  assert.deepEqual(model.entities[0].properties[0].value.member_refs, ['#ABS:one', '#FILE:top']);
});

test('large MEMBERS collections are paged without losing the canonical model', () => {
  const children = Array.from({length: 116}, (_, i) => `#FILE:f${i}`);
  const model = { entities: [entity('#ABS:root', children), ...children.map(ref => entity(ref))] };
  const nav = cwNavigation(model, 48);
  assert.equal(nav.view('#ABS:root').pages, 3);
  assert.equal(nav.view('#ABS:root').refs.length, 49);
  assert.equal(nav.view('#ABS:root', 2).refs.length, 21);
  assert.equal(nav.view('#ABS:root', 2).refs[1], '#FILE:f96');
  assert.equal(model.entities.length, 117);
});

test('bad identities and missing targets fail deterministically', () => {
  assert.throws(() => cwNavigation({ entities: [entity('#ABS:x'), entity('#ABS:x')] }), /unique/);
  assert.throws(() => cwNavigation({}), /canonical entities/);
  const nav = cwNavigation({ entities: [entity('#ABS:x')] });
  assert.throws(() => nav.view('#ABS:missing'), /not found/);
});
