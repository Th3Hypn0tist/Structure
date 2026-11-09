import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reorderMember} from '../../static/cw/authoring.js';
const abs=(id,refs=[],status='unlocked')=>({
  id,name:id,entity_type_ref:'ABS',status,properties:[{
    id:'MEMBERS',property_type_ref:'members',ruleset_ref:'RULESET_MEMBERS',
    status:'unlocked',value:{member_refs:refs,properties:{}},
  }],
});
test('MEMBERS reorder changes only selected abstraction, preserving shared membership',()=>{
  const root='#ABS:Root';
  const child='#ABS:Other';
  const refs=['#FILE:A','#FILE:B','#FILE:C'];
  const original={entities:[abs(root,refs),abs(child,[refs[1],refs[0]]),
    ...refs.map(id=>({id,name:id,entity_type_ref:'FILE',status:'unlocked',properties:[]}))]};
  const before=structuredClone(original);
  const next=reorderMember(original,root,refs[1],-1);
  assert.equal(next.changed,true);
  assert.deepEqual(next.model.entities[0].properties[0].value.member_refs,
    [refs[1],refs[0],refs[2]]);
  assert.deepEqual(next.model.entities[1],before.entities[1]);
  assert.deepEqual(original,before);
});
test('MEMBERS reorder is no-op at boundary and rejects undeclared membership',()=>{
  const root='#ABS:Root';
  const doc={entities:[abs(root,['#FILE:A']),{
    id:'#FILE:A',name:'A',entity_type_ref:'FILE',status:'unlocked',properties:[],
  }]};
  assert.equal(reorderMember(doc,root,'#FILE:A',-1).changed,false);
  assert.throws(()=>reorderMember(doc,root,'#FILE:No',1),/not a direct MEMBER/);
  assert.throws(()=>reorderMember(doc,root,'#FILE:A',5),/direction/);
});
test('locked parent or MEMBERS cannot be changed',()=>{
  const root='#ABS:Root';
  const doc={entities:[abs(root,['#FILE:A','#FILE:B'],'locked'),
    ...['#FILE:A','#FILE:B'].map(id=>({
      id,name:id,entity_type_ref:'FILE',status:'unlocked',properties:[],
    }))]};
  assert.throws(()=>reorderMember(doc,root,'#FILE:A',1),/Locked MEMBERS/);
  doc.entities[0].status='unlocked';
  doc.entities[0].properties[0].status='locked';
  assert.throws(()=>reorderMember(doc,root,'#FILE:A',1),/Locked MEMBERS/);
});
