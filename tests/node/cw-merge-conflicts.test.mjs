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
  assert.deepEqual(plan.conflicts[0].allowed_decisions,
    ['keep_target','keep_source','keep_both']);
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

test('explicit Keep Both preserves two different Events with new owner-local Property ID',()=>{
  const doc={entities:[
    entity('#FILE:A',[prop('EVENT','event',{event_type_ref:'open'})]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'close'})]),
  ]};
  const before=structuredClone(doc);
  const result=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:{action:'keep_both',new_property_ref:'EVENT_FROM_A'},
  });
  assert.equal(result.model.entities.length,1);
  assert.equal(result.model.entities[0].id,'#FILE:B');
  assert.deepEqual(result.model.entities[0].properties.map(p=>[p.id,p.value.event_type_ref]),
    [['EVENT','close'],['EVENT_FROM_A','open']]);
  assert.deepEqual(result.remapped_property_identities,[{
    from:{entity_ref:'#FILE:A',property_ref:'EVENT'},
    to:{entity_ref:'#FILE:B',property_ref:'EVENT_FROM_A'},
    rewritten_links:[],
  }]);
  assert.deepEqual(doc,before);
});
test('Keep Both migrates typed source-owned Link endpoint while target endpoint remains distinct',()=>{
  const source=entity('#FILE:A',[
    prop('EVENT','event',{event_type_ref:'open'}),
    prop('HANDLER','link',{link_type_ref:'event_handler',
      parent_ref:'EVENT',child_ref:'FUNCTION',properties:{}}),
    prop('FUNCTION','function',{function_type_ref:'handler'}),
  ]);
  const target=entity('#FILE:B',[
    prop('EVENT','event',{event_type_ref:'close'}),
  ]);
  const doc={entities:[source,target]};
  const result=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:{action:'keep_both',new_property_ref:'EVENT_OPEN'},
  });
  const merged=result.model.entities[0];
  assert.deepEqual(merged.properties.map(p=>p.id),
    ['EVENT','EVENT_OPEN','HANDLER','FUNCTION']);
  assert.equal(merged.properties.find(p=>p.id==='HANDLER').value.parent_ref,'EVENT_OPEN');
  assert.equal(merged.properties.find(p=>p.id==='EVENT').value.event_type_ref,'close');
});
test('Keep Both remaps explicit cross-Entity scoped Link Property refs',()=>{
  const doc={entities:[
    entity('#FILE:A',[prop('DATA','data',{value:'source'})]),
    entity('#FILE:B',[prop('DATA','data',{value:'target'})]),
    entity('#FILE:C',[
      prop('EVENT','event',{event_type_ref:'received'}),
      prop('CALL','link',{
        link_type_ref:'event_input',
        parent_ref:{entity_ref:'#FILE:A',property_ref:'DATA'},
        child_ref:{entity_ref:'#FILE:C',property_ref:'EVENT'},
        properties:{},
      }),
    ]),
  ]};
  const out=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    DATA:{action:'keep_both',new_property_ref:'DATA_FROM_A'},
  });
  const v=out.model.entities.find(e=>e.id==='#FILE:C')
    .properties.find(p=>p.id==='CALL').value;
  assert.deepEqual(v.parent_ref,{
    entity_ref:'#FILE:B',property_ref:'DATA_FROM_A',
  });
  assert.deepEqual(doc.entities[2].properties.find(p=>p.id==='CALL').value.parent_ref,{
    entity_ref:'#FILE:A',property_ref:'DATA',
  });
});
test('Keep Both fails closed on new-ID collision, unknown references and Asset identity',()=>{
  const doc={entities:[
    entity('#FILE:A',[prop('EVENT','event',{event_type_ref:'open'})]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'close'}),
      prop('EVENT_FROM_A','data',{value:null})]),
  ]};
  const before=structuredClone(doc);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:{action:'keep_both',new_property_ref:'EVENT_FROM_A'},
  }),/already exists/);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    EVENT:{action:'keep_both',new_property_ref:'bad id'},
  }),/distinct and valid/);
  assert.deepEqual(doc,before);
  const blocked=structuredClone(doc);
  blocked.entities.push(entity('#FILE:C',[prop('UNKNOWN','data',{
    link:{entity_ref:'#FILE:A',property_ref:'EVENT'},
  })]));
  assert.equal(analyzeMergePropertyConflicts(blocked,'#FILE:A','#FILE:B').can_choose,false);
});

test('Keep Both supports multiple explicit Property-ID allocations as one atomic CW candidate',()=>{
  const doc={entities:[
    entity('#FILE:A',[
      prop('E','event',{event_type_ref:'open'}),
      prop('D','data',{value:'a'}),
    ]),
    entity('#FILE:B',[
      prop('E','event',{event_type_ref:'close'}),
      prop('D','data',{value:'b'}),
    ]),
  ]};
  const before=structuredClone(doc);
  const result=resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    E:{action:'keep_both',new_property_ref:'E_SOURCE'},
    D:{action:'keep_both',new_property_ref:'D_SOURCE'},
  });
  assert.deepEqual(result.model.entities[0].properties.map(x=>x.id),
    ['E','D','E_SOURCE','D_SOURCE']);
  assert.equal(result.remapped_property_identities.length,2);
  assert.deepEqual(doc,before);
  assert.throws(()=>resolveMergePropertyConflicts(doc,'#FILE:A','#FILE:B',{
    E:{action:'keep_both',new_property_ref:'D_SOURCE'},
    D:{action:'keep_both',new_property_ref:'D_SOURCE'},
  }),/already exists/);
});
test('Keep Both blocks unrecognized Link metadata referencing a source-owned Property',()=>{
  const doc={entities:[
    entity('#FILE:A',[
      prop('EVENT','event',{event_type_ref:'a'}),
      prop('CALL','link',{
        link_type_ref:'event_handler',parent_ref:'EVENT',
        child_ref:'FUNC',required_link_ref:'EVENT',properties:{},
      }),
      prop('FUNC','function',{function_type_ref:'call'}),
    ]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'b'})]),
  ]};
  const before=structuredClone(doc);
  const plan=analyzeMergePropertyConflicts(doc,'#FILE:A','#FILE:B');
  assert.equal(plan.can_choose,false);
  assert.ok(plan.conflicts[0].block_reasons.join(' '));
  assert.deepEqual(doc,before);
});
