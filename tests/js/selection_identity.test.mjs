import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCanonicalSelection,canonicalSelectionKey,
  reconcileCanonicalSelection} from '../../static/cw/selection_identity.js';

const navigation={byRef:new Map([
  ['A',{id:'A',properties:[
    {id:'state',property_type_ref:'data'},
    {id:'LINK',property_type_ref:'link'},
  ]}],
  ['B',{id:'B',properties:[
    {id:'state',property_type_ref:'data'},
  ]}],
])};
test('Entity selection is unique and deterministically ordered',()=>{
  assert.deepEqual(normalizeCanonicalSelection(navigation,{
    entity_refs:['B','A','B'],
  }),{entity_refs:['A','B'],property:null,link:null});
});
test('Property identity is owner-scoped, never looked up by bare id',()=>{
  assert.deepEqual(normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'B',property_ref:'state'},
  }),{entity_refs:[],property:{entity_ref:'B',property_ref:'state'},link:null});
  assert.notEqual(canonicalSelectionKey('CW',normalizeCanonicalSelection(
    navigation,{property:{entity_ref:'A',property_ref:'state'}})),
    canonicalSelectionKey('CW',normalizeCanonicalSelection(
      navigation,{property:{entity_ref:'B',property_ref:'state'}})));
});
test('Canonical Link identity is a Link Property of its exact owner',()=>{
  assert.deepEqual(normalizeCanonicalSelection(navigation,{
    link:{entity_ref:'A',property_ref:'LINK'},
  }),{entity_refs:[],property:null,link:{entity_ref:'A',property_ref:'LINK'}});
  assert.throws(()=>normalizeCanonicalSelection(navigation,{
    link:{entity_ref:'B',property_ref:'state'},
  }),/incorrect canonical Property type/);
});
test('A Link Property cannot be selected as an ordinary Property',()=>{
  assert.throws(()=>normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'A',property_ref:'LINK'},
  }),/incorrect canonical Property type/);
});
test('Mixed selection identities are rejected without implicit precedence',()=>{
  assert.throws(()=>normalizeCanonicalSelection(navigation,{
    entity_refs:['A'],property:{entity_ref:'B',property_ref:'state'},
  }),/cannot mix/);
  assert.throws(()=>normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'B',property_ref:'state'},
    link:{entity_ref:'A',property_ref:'LINK'},
  }),/cannot mix/);
});
test('Missing and ambiguous Property addresses fail closed',()=>{
  assert.throws(()=>normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'B',property_ref:'missing'},
  }),/does not resolve/);
  assert.throws(()=>normalizeCanonicalSelection(navigation,{
    entity_refs:['MISSING'],
  }),/does not resolve/);
  assert.throws(()=>normalizeCanonicalSelection({byRef:new Map([[
    'A',{properties:[{id:'dup',property_type_ref:'data'},
      {id:'dup',property_type_ref:'data'}]},
  ]])},{property:{entity_ref:'A',property_ref:'dup'}}),/uniquely/);
});
test('Selection keys distinguish source, Entity, Property and Link',()=>{
  const entity=normalizeCanonicalSelection(navigation,{entity_refs:['A']});
  const property=normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'A',property_ref:'state'}});
  const link=normalizeCanonicalSelection(navigation,{
    link:{entity_ref:'A',property_ref:'LINK'}});
  const keys=[
    canonicalSelectionKey('CW',entity),
    canonicalSelectionKey('CW',property),
    canonicalSelectionKey('CW',link),
    canonicalSelectionKey('OTHER',entity),
  ];
  assert.equal(new Set(keys).size,4);
});

test('accepted same-source snapshot keeps a still-valid owner-local target',()=>{
  const selected=normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'A',property_ref:'state'},
  });
  assert.deepEqual(reconcileCanonicalSelection(navigation,selected),selected);
});
test('deleted Property or hidden Ruleset target fails closed to empty',()=>{
  const old=normalizeCanonicalSelection(navigation,{
    property:{entity_ref:'A',property_ref:'state'},
  });
  const changed={byRef:new Map([['A',{id:'A',properties:[]}]] )};
  assert.deepEqual(reconcileCanonicalSelection(changed,old),{
    entity_refs:[],property:null,link:null,
  });
  assert.deepEqual(reconcileCanonicalSelection(navigation,null),{
    entity_refs:[],property:null,link:null,
  });
});
test('accepted snapshots cannot silently rebind a Link as an ordinary Property',()=>{
  const old=normalizeCanonicalSelection(navigation,{
    link:{entity_ref:'A',property_ref:'LINK'},
  });
  const changed={byRef:new Map([['A',{id:'A',properties:[
    {id:'LINK',property_type_ref:'data'},
  ]}]])};
  assert.deepEqual(reconcileCanonicalSelection(changed,old),{
    entity_refs:[],property:null,link:null,
  });
});
