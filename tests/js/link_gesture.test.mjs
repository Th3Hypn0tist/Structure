import test from 'node:test';
import assert from 'node:assert/strict';
import {CanonicalLinkGesture,sameGestureEndpoint,exactGestureEndpoint}
  from '../../static/cw/link_gesture.js';

const entity=entity_ref=>({type:'main',entity_ref});
const property=(entity_ref,property_ref,target_kind='schema_property')=>
  ({type:'prop',entity_ref,property_ref,target_kind});

test('shared Link lifecycle arms, resolves and completes without mutation',()=>{
  const gesture=new CanonicalLinkGesture();
  assert.equal(gesture.mode,'idle');
  gesture.armSource(entity('SOURCE'),'P1');
  assert.equal(gesture.mode,'link');
  assert.equal(gesture.sourceInstanceId,'P1');
  const result=gesture.offer(property('TARGET','temperature','state_value'));
  assert.equal(result.kind,'link');
  assert.deepEqual(result.source,entity('SOURCE'));
  assert.deepEqual(result.target,property('TARGET','temperature','state_value'));
  assert.equal(gesture.mode,'link');
  gesture.complete();
  assert.equal(gesture.mode,'idle');
});
test('selection of same canonical anchor cancels source intent',()=>{
  const gesture=new CanonicalLinkGesture();
  gesture.armSource(entity('A'));
  assert.equal(gesture.offer(entity('A')).kind,'cancelled');
  assert.equal(gesture.mode,'idle');
});
test('Schema row and VALUE have different gesture semantics, same identity',()=>{
  const row=property('SCHEMA','state','schema_property');
  const value=property('SCHEMA','state','state_value');
  assert.equal(sameGestureEndpoint(row,value),false);
  assert.equal(row.entity_ref,value.entity_ref);
  assert.equal(row.property_ref,value.property_ref);
});
test('VALUE is never a source intent',()=>{
  const gesture=new CanonicalLinkGesture();
  assert.throws(()=>gesture.armSource(property('S','x','state_value')),
    /StateBind target/);
  assert.equal(gesture.mode,'idle');
});
test('rewire preserves exact owner Property and slot until completion',()=>{
  const gesture=new CanonicalLinkGesture();
  const rewire={owner_entity_ref:'LINK_OWNER',property_ref:'LINK_1',
    endpoint:'target'};
  gesture.armRewire(rewire);
  assert.equal(gesture.mode,'rewire');
  const result=gesture.offer(property('SCHEMA','temperature','state_value'));
  assert.equal(result.kind,'rewire');
  assert.deepEqual(result.rewire,rewire);
  assert.equal(gesture.mode,'rewire');
  gesture.clear();
  assert.equal(gesture.mode,'idle');
});
test('invalid endpoint types are rejected without implicit conversion',()=>{
  assert.throws(()=>exactGestureEndpoint({type:'main',entity_ref:'A',
    property_ref:'x'}),/cannot carry Property/);
  assert.throws(()=>exactGestureEndpoint({type:'prop',entity_ref:'A'}),
    /owner-scoped/);
  assert.throws(()=>exactGestureEndpoint({type:'main',entity_ref:'A',
    target_kind:'state_value'}),/requires a Property/);
});
test('new source overrides previous transient intent',()=>{
  const gesture=new CanonicalLinkGesture();
  gesture.armSource(entity('A'));
  gesture.armSource(entity('B'));
  assert.deepEqual(gesture.source,entity('B'));
  gesture.armRewire({owner_entity_ref:'C',property_ref:'L',endpoint:'source'});
  assert.equal(gesture.source,null);
  gesture.armSource(entity('D'));
  assert.equal(gesture.rewire,null);
});
