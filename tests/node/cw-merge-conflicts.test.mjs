import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMergePropertyConflicts,resolveMergePropertyConflicts}
  from '../../static/cw/merge_conflicts.js';

const prop=(id,type,value)=>({
  id,property_type_ref:type,ruleset_ref:'RULESET_'+type.toUpperCase(),
  status:'unlocked',value,
});
const entity=(id,properties=[])=>({
  id,name:'Same',entity_type_ref:'FILE',status:'unlocked',
  properties,metadata:{},
});
test('differing Event Property collision requires explicit choice, without mutation',()=>{
  const doc={entities:[
    entity('#FILE:A',[prop('EVENT','event',{event_type_ref:'open'})]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'close'})]),
  ]};
  const before=structuredClone(doc);
  const plan=analyzeMergePropertyConflicts(doc,'#FILE:A','#FILE:B');
  assert.equal(plan.can_choose,true);
  assert.deepEqual(plan.conflicts[0].allowed_decisions,['keep_target','keep_source']);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{}),
    /All and only colliding/);
  const keepSource=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:'keep_source',
  });
  assert.equal(keepSource.model.entities.length,1);
  assert.equal(keepSource.model.entities[0].id,'#FILE:B');
  assert.equal(keepSource.model.entities[0].properties[0].value.event_type_ref,'open');
  const keepTarget=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:'keep_target',
  });
  assert.equal(keepTarget.model.entities[0].properties[0].value.event_type_ref,'close');
  assert.deepEqual(doc,before);
});
test('different Link Property values are not combined or deduplicated by endpoints',()=>{
  const p=value=>prop('LINK','link',{
    link_type_ref:'dependency',parent_ref:'#FILE:A',
    child_ref:'#FILE:Other',properties:{label:value},
  });
  const doc={entities:[
    entity('#FILE:A',[p('first')]),
    entity('#FILE:B',[p('second')]),
    entity('#FILE:Other'),
  ]};
  const result=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    LINK:'keep_source',
  });
  assert.equal(result.model.entities.length,2);
  const link=result.model.entities[0].properties[0].value;
  assert.equal(link.properties.label,'first');
  assert.equal(link.parent_ref,'#FILE:B');
  assert.equal(link.child_ref,'#FILE:Other');
});
test('Property references, type mismatch, locked Properties and members fail closed',()=>{
  const doc={entities:[
    entity('#FILE:A',[prop('EVENT','event',{event_type_ref:'a'})]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'b'})]),
    entity('#FILE:C',[prop('HANDLER','link',{
      link_type_ref:'event_handler',
      parent_ref:{entity_ref:'#FILE:A',property_ref:'EVENT'},
      child_ref:'FUNCTION',properties:{},
    })]),
  ]};
  let plan=analyzeMergePropertyConflicts(doc,'#FILE:A','#FILE:B');
  assert.equal(plan.can_choose,false);
  assert.match(plan.conflicts[0].block_reasons.join(' '),/reference/i);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:'keep_target',
  }),/unresolvable/);
  doc.entities.pop();
  doc.entities[1].properties[0].property_type_ref='data';
  plan=analyzeMergePropertyConflicts(doc,'#FILE:A','#FILE:B');
  assert.equal(plan.can_choose,false);
  doc.entities[1].properties[0].property_type_ref='event';
  doc.entities[1].properties[0].status='locked';
  assert.equal(analyzeMergePropertyConflicts(doc,'#FILE:A','#FILE:B').can_choose,false);
});
test('collision decisions must cover every Property and reject invented choices',()=>{
  const doc={entities:[
    entity('#FILE:A',[
      prop('EVENT','event',{event_type_ref:'a'}),
      prop('DATA','data',{value:1}),
    ]),
    entity('#FILE:B',[
      prop('EVENT','event',{event_type_ref:'b'}),
      prop('DATA','data',{value:2}),
    ]),
  ]};
  const original=structuredClone(doc);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:'keep_target',
  }),/All and only/);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:'keep_target',DATA:'rename',
  }),/Unsupported or missing/);
  const accepted=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:'keep_source',DATA:'keep_target',
  });
  assert.deepEqual(accepted.model.entities[0].properties.map(p=>p.value),
    [{event_type_ref:'a'},{value:2}]);
  assert.deepEqual(doc,original);
});
