import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectCanonicalLinks, visibleCanonicalLinks, canonicalPropertyAddress }
  from '../../static/cw/link_projection.js';

const entity=(id,properties=[])=>({
  id,name:id,entity_type_ref:'FILE',status:'unlocked',properties,
});
const property=(id,property_type_ref='data',value={})=>({
  id,property_type_ref,ruleset_ref:'RULESET_'+property_type_ref.toUpperCase(),
  status:'unlocked',value,
});
const link=(id,parent_ref,child_ref)=>({
  ...property(id,'link',{parent_ref,child_ref,link_type_ref:'dependency',properties:{}}),
});

test('cross-Entity and owner-local Property addresses remain distinct',()=>{
  const m={entities:[
    entity('#FILE:A',[
      property('DATA'),
      link('L1',{entity_ref:'#FILE:B',property_ref:'DATA'},'DATA'),
    ]),
    entity('#FILE:B',[property('DATA')]),
  ]};
  const l=inspectCanonicalLinks(m);
  assert.equal(l.length,1);
  assert.equal(l[0].status,'resolved');
  assert.deepEqual(l[0].from,{status:'resolved',type:'prop',entity_ref:'#FILE:B',property_ref:'DATA'});
  assert.deepEqual(l[0].to,{status:'resolved',type:'prop',entity_ref:'#FILE:A',property_ref:'DATA'});
  assert.equal(visibleCanonicalLinks(l,['#FILE:A','#FILE:B']).length,1);
  assert.deepEqual(canonicalPropertyAddress('#FILE:A','DATA'),{entity_ref:'#FILE:A',property_ref:'DATA'});
});

test('unknown endpoints remain explicit gaps; never guess a global Property owner',()=>{
  const m={entities:[
    entity('#FILE:A',[link('L1','NOT_LOCAL','DATA')]),
    entity('#FILE:B',[property('DATA')]),
  ]};
  const [l]=inspectCanonicalLinks(m);
  assert.equal(l.status,'unresolved');
  assert.equal(l.from.reason,'unresolved_explicit_reference');
  assert.equal(l.to.reason,'unresolved_explicit_reference');
  assert.equal(visibleCanonicalLinks([l],['#FILE:A','#FILE:B']).length,0);
});

test('Entity endpoints resolve without inferring Link declarer from edge direction',()=>{
  const m={entities:[
    entity('#ABS:C',[link('L1','#FILE:B','#FILE:A')]),
    entity('#FILE:A'),entity('#FILE:B'),
  ]};
  const [l]=inspectCanonicalLinks(m);
  assert.equal(l.owner_entity_ref,'#ABS:C');
  assert.deepEqual(l.from,{status:'resolved',type:'main',entity_ref:'#FILE:B'});
  assert.deepEqual(l.to,{status:'resolved',type:'main',entity_ref:'#FILE:A'});
  assert.equal(visibleCanonicalLinks([l],['#FILE:B','#FILE:A']).length,1);
  assert.equal(visibleCanonicalLinks([l],['#FILE:B']).length,0);
});

test('reject duplicate Property identities only within the same Entity',()=>{
  const m={entities:[entity('#FILE:A',[property('X'),property('X')])]};
  assert.throws(()=>inspectCanonicalLinks(m),/Duplicate\/invalid local Property/);
});
