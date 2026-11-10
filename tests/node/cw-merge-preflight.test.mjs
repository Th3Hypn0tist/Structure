import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflightEntityMerge} from '../../static/cw/merge_preflight.js';
const property=(id,kind,value={})=>({
  id,property_type_ref:kind,ruleset_ref:'RULESET_'+kind.toUpperCase(),
  status:'unlocked',value,
});
const entity=(id,properties=[],metadata={})=>({
  id,name:'Shared name',entity_type_ref:'FILE',status:'unlocked',
  properties,metadata,
});
test('identical owner-local Event/Link Properties are exact matches, differing versions conflict',()=>{
  const original={entities:[
    entity('SOURCE',[
      property('EVENT','event',{event_type_ref:'open'}),
      property('LINK','link',{link_type_ref:'event_handler',
        parent_ref:'EVENT',child_ref:'FUNCTION',properties:{}}),
      property('DATA','data',{data_type:'string',value:'one'}),
      property('ONLY_SOURCE','data',{value:null}),
    ]),
    entity('TARGET',[
      property('LINK','link',{properties:{},child_ref:'FUNCTION',
        parent_ref:'EVENT',link_type_ref:'event_handler'}),
      property('EVENT','event',{event_type_ref:'open'}),
      property('DATA','data',{data_type:'string',value:'two'}),
    ]),
  ]};
  const before=structuredClone(original);
  const plan=preflightEntityMerge(original,'SOURCE','TARGET');
  assert.deepEqual(plan.exact_property_matches,['EVENT','LINK']);
  assert.deepEqual(plan.unique_property_ids,['ONLY_SOURCE']);
  assert.deepEqual(plan.property_conflicts.map(x=>x.property_ref),['DATA']);
  assert.equal(plan.can_auto_commit,false);
  assert.deepEqual(original,before);
});
test('preflight reports explicit and bare Entity reference sites without rewriting',()=>{
  const original={entities:[
    entity('SOURCE'),
    entity('TARGET'),
    entity('PARENT',[
      property('MEMBERS','members',{member_refs:['SOURCE','TARGET']}),
      property('LINK','link',{link_type_ref:'dependency',
        parent_ref:'SOURCE',child_ref:'TARGET',properties:{}}),
      property('POINTER','data',{target:{entity_ref:'SOURCE',property_ref:'DATA'}}),
    ]),
  ],topology:{primary_entity_ref:'SOURCE'}};
  const plan=preflightEntityMerge(original,'SOURCE','TARGET');
  assert.deepEqual(new Set(plan.reference_sites.map(x=>x.kind)),
    new Set(['member_ref','bare_entity_ref','explicit_entity_ref']));
  assert.equal(plan.external_reference_sites.length,1);
  assert.equal(plan.can_auto_commit,false);
  assert.deepEqual(original.entities[2].properties[0].value.member_refs,
    ['SOURCE','TARGET']);
});
test('different NodeTypes or metadata are flagged rather than normalized',()=>{
  const model={entities:[entity('A',[],{flow_type:'start'}),{
    ...entity('B'),entity_type_ref:'ABS',
  }]};
  const result=preflightEntityMerge(model,'A','B');
  assert.deepEqual(result.entity_conflicts.map(c=>c.kind),
    ['node_type_mismatch','entity_field_mismatch']);
  assert.throws(()=>preflightEntityMerge(model,'A','A'),/distinct/);
  assert.throws(()=>preflightEntityMerge(model,'NOT_FOUND','B'),/exactly once/);
});

test('preflight reports sharded CW closure as known serialization, not unknown external semantics',()=>{
  const doc={entities:[entity('#FILE:A'),entity('#FILE:B')],
    shards:[{entity_ref:'#FILE:A',artifact_ref:'FILE/A.cw'},
      {entity_ref:'#FILE:B',artifact_ref:'FILE/B.cw'}]};
  const result=preflightEntityMerge(doc,'#FILE:A','#FILE:B');
  assert.deepEqual(result.source_model_shards,[{
    entity_ref:'#FILE:A',artifact_ref:'FILE/A.cw',
  }]);
  assert.deepEqual(result.external_reference_sites,[]);
});
