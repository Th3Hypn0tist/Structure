import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  projectionInstanceIdentity,projectionInstances,projectionInstance,
  nextProjectionInstanceId,insertProjectionInstance,
  replaceProjectionInstance,removeProjectionInstance,projectionInstanceDescriptor,
} from '../../static/cw/projection_registry.js';

test('projection identity is scoped to source and renderer',()=>{
  const a=projectionInstanceIdentity('#FILE:A','websvg','p1');
  const b=projectionInstanceIdentity('#FILE:A','s3d','p1');
  const c=projectionInstanceIdentity('#FILE:B','websvg','p1');
  assert.notEqual(a,b);assert.notEqual(a,c);
  assert.deepEqual(JSON.parse(a),['#FILE:A','websvg','p1']);
});
test('registry allocates valid distinct ids after stale serial',()=>{
  const records=[{id:'p1',visible:true},{id:'p2',visible:true}];
  assert.equal(nextProjectionInstanceId(records,{prefix:'p',start:2}),'p3');
  assert.equal(nextProjectionInstanceId(records,{
    prefix:'projection:CW:detached:',start:1}), 'projection:CW:detached:1');
});
test('registry mutations do not duplicate canonical state or mutate inputs',()=>{
  const original=[{id:'p1',visible:true,layout:'hierarchy'}];
  const added=insertProjectionInstance(original,{id:'p2',visible:true});
  assert.equal(original.length,1);
  assert.equal(added.length,2);
  const changed=replaceProjectionInstance(added,'p2',{visible:false});
  assert.equal(added[1].visible,true);
  assert.equal(changed[1].visible,false);
  assert.equal(projectionInstance(changed,'p2').id,'p2');
  assert.equal(projectionInstances(changed,{visibleOnly:true}).length,1);
  assert.deepEqual(removeProjectionInstance(changed,'p2'),original);
});
test('reject duplicate ids, identity rewrite and removal of last visible',()=>{
  const original=[{id:'p1',visible:true},{id:'p2',visible:false}];
  assert.throws(()=>insertProjectionInstance(original,{id:'p1'}),/Duplicate/);
  assert.throws(()=>replaceProjectionInstance(original,'p1',{visible:false}),
    /remain visible/);
  assert.throws(()=>replaceProjectionInstance(original,'p1',{id:'p9'}),
    /identity cannot change/);
  assert.throws(()=>removeProjectionInstance(original,'p1'),/last visible/);
  assert.throws(()=>removeProjectionInstance([original[0]],'p1'),
    /last Projection/);
});
test('renderer descriptors preserve independent view details and canonical source',()=>{
  const websvg=projectionInstanceDescriptor({id:'p1',layout:'flowchart',
    canvasOffset:[900,0],topology:'members'},{
    sourceId:'CW',rendererId:'websvg'});
  const s3d=projectionInstanceDescriptor({id:'projection:CW:primary',
    source_id:'CW',dimensionality:'3d',
    transform:{position:[0,0,0],scale:[1,1,1]}},
    {rendererId:'s3d'});
  assert.equal(websvg.source_id,s3d.source_id);
  assert.notEqual(websvg.key,s3d.key);
  assert.equal(websvg.presentation.canvas_offset[0],900);
  assert.equal(s3d.presentation.transform.position[2],0);
  assert.equal('document' in websvg,false);
});
