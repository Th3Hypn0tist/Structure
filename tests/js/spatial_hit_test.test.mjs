// Pure geometry/identity tests: no browser or canonical model fixtures needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitTestSpatialTargets,canvasPoint,
} from '../../static/cw/spatial_hit_test.js';

const project=point=>point;
const box=(kind,entity_ref,property_ref,center,half=[.2,.2,.2])=>({
  kind,source_id:'cw:1',entity_ref,property_ref,center,half,
  projection_instance_id:'projection:1',
});
const link=(owner,property,start=[0,0,0],end=[10,0,0])=>({
  kind:'link',source_id:'cw:1',entity_ref:owner,property_ref:property,
  projection_instance_id:'projection:1',start,end,
});
const pick=(geometry,point,options={})=>
  hitTestSpatialTargets(geometry,point,project,options);

test('Property target preserves exact owner-scoped identity',()=>{
  const target=pick({boxes:[
    box('entity','A',null,[0,0,0],[1,1,1]),
    box('property','A','speed',[0,0,-2]),
  ]},{x:0,y:0});
  assert.equal(target.kind,'property');
  assert.equal(target.entity_ref,'A');
  assert.equal(target.property_ref,'speed');
  assert.equal(target.projection_instance_id,'projection:1');
});
test('A near Entity occludes a distant Property',()=>{
  const target=pick({boxes:[
    box('entity','front',null,[0,0,-.5]),
    box('property','back','speed',[0,0,4]),
  ]},{x:0,y:0});
  assert.equal(target.kind,'entity');
  assert.equal(target.entity_ref,'front');
});
test('VALUE is a separate simulation target, never a canonical Property',()=>{
  const target=pick({boxes:[
    box('property','A','temperature',[0,0,0]),
    box('state_value','A','temperature',[2,0,0]),
  ]},{x:2,y:0});
  assert.equal(target.kind,'state_value');
  assert.equal(target.entity_ref,'A');
  assert.equal(target.property_ref,'temperature');
});
test('VALUE cannot be picked without a real owning Property ref',()=>{
  const target=pick({boxes:[
    box('state_value','A',null,[2,0,0]),
  ]},{x:2,y:0});
  assert.equal(target,null);
});
test('Link geometry resolves to its declaring Entity and exact Property',()=>{
  const target=pick({segments:[link('A','L')]},{x:5,y:0});
  assert.equal(target.kind,'link');
  assert.deepEqual(target.link_candidates,[{
    owner_entity_ref:'A',property_ref:'L',
  }]);
});
test('Overlapping canonical Links require explicit disambiguation',()=>{
  const target=pick({segments:[
    link('A','L1'),link('B','L2'),link('A','L1'),
  ]},{x:5,y:0});
  assert.equal(target.kind,'link');
  assert.deepEqual(target.link_candidates,[
    {owner_entity_ref:'A',property_ref:'L1'},
    {owner_entity_ref:'B',property_ref:'L2'},
  ]);
});
test('A distant nonoverlapping Link does not become a candidate',()=>{
  const target=pick({segments:[
    link('A','close'),link('B','far',[0,7,0],[10,7,0]),
  ]},{x:5,y:0});
  assert.deepEqual(target.link_candidates,[
    {owner_entity_ref:'A',property_ref:'close'},
  ]);
});
test('No synthetic fallback for unprojectable or distant targets',()=>{
  assert.equal(pick({boxes:[box('entity','A',null,[0,0,0])]},
    {x:100,y:100}),null);
  assert.equal(hitTestSpatialTargets({
    boxes:[box('property','A','P',[0,0,0])],
  },{x:0,y:0},()=>null),null);
});
test('Canvas coordinates follow backing resolution, not assumed DPR',()=>{
  const canvas={
    width:1000,height:500,
    getBoundingClientRect:()=>({left:100,top:50,width:200,height:100}),
  };
  assert.deepEqual(canvasPoint(150,75,canvas),{
    x:250,y:125,cssScale:5,
  });
  assert.equal(canvasPoint(50,75,canvas),null);
});
