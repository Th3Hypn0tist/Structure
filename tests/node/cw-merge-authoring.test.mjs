import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareSafeEntityMerge} from '../../static/cw/merge_authoring.js';

const entity=(id,properties=[],name='Same',metadata={})=>({
  id,name,entity_type_ref:'FILE',status:'unlocked',metadata,properties,
});
const prop=(id,type,value,status='unlocked')=>({
  id,property_type_ref:type,ruleset_ref:'RULESET_'+type.toUpperCase(),
  status,value,
});
const members=(...refs)=>prop('MEMBERS','members',{
  member_refs:refs,properties:{},
});
const dep=(id,from,to)=>prop(id,'link',{
  link_type_ref:'dependency',parent_ref:from,child_ref:to,properties:{},
});
test('canonical merge removes one Entity and safely rewrites MEMBERS and Link endpoints',()=>{
  const original={entities:[
    entity('#FILE:A',[prop('EVENT','event',{event_type_ref:'open'})]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'open'})]),
    entity('#ABS:Parent',[members('#FILE:A','#FILE:B')],'Parent'),
    entity('#FILE:Other',[dep('LINK','#FILE:A','#FILE:Other')],'Other'),
  ]};
  const before=structuredClone(original);
  const result=prepareSafeEntityMerge(original,'#FILE:A','#FILE:B');
  assert.deepEqual(result.model.entities.map(e=>e.id),
    ['#FILE:B','#ABS:Parent','#FILE:Other']);
  assert.deepEqual(result.model.entities[1].properties[0].value.member_refs,
    ['#FILE:B']);
  assert.equal(result.model.entities[2].properties[0].value.parent_ref,'#FILE:B');
  assert.deepEqual(result.exact_property_ids,['EVENT']);
  assert.equal(result.model.entities[0].properties.length,1);
  assert.deepEqual(original,before);
});
test('unique source Properties are retained with owner-local IDs',()=>{
  const original={entities:[
    entity('#FILE:A',[prop('NEW','data',{value:null})]),
    entity('#FILE:B',[prop('EXISTING','data',{value:null})]),
  ]};
  const output=prepareSafeEntityMerge(original,'#FILE:A','#FILE:B');
  assert.deepEqual(output.merged_property_ids,['NEW']);
  assert.deepEqual(output.model.entities[0].properties.map(p=>p.id),['EXISTING','NEW']);
  assert.equal(output.kept_name,'Same');
});
test('differing Event or Link payloads with same Property id are not silently merged',()=>{
  const original={entities:[
    entity('#FILE:A',[prop('EVENT','event',{event_type_ref:'open'})]),
    entity('#FILE:B',[prop('EVENT','event',{event_type_ref:'close'})]),
  ]};
  const before=structuredClone(original);
  assert.throws(()=>prepareSafeEntityMerge(original,'#FILE:A','#FILE:B'),
    /Conflicting owner-local Property EVENT/);
  assert.deepEqual(original,before);
});
test('unknown nested cross-entity reference refuses merge, without guessing',()=>{
  const original={entities:[
    entity('#FILE:A'),entity('#FILE:B'),
    entity('#FILE:C',[prop('DATA','data',{resource:{entity_ref:'#FILE:A'}})]),
  ]};
  assert.throws(()=>prepareSafeEntityMerge(original,'#FILE:A','#FILE:B'),
    /Unrecognized canonical reference/);
});
test('locked Entity and external model reference block merge without mutation',()=>{
  const original={entities:[
    entity('#FILE:A'),entity('#FILE:B'),
  ],topology:{ref:'#FILE:A'}};
  assert.throws(()=>prepareSafeEntityMerge(original,'#FILE:A','#FILE:B'),
    /External Model metadata/);
  delete original.topology;
  original.entities[1].status='locked';
  assert.throws(()=>prepareSafeEntityMerge(original,'#FILE:A','#FILE:B'),
    /Locked target Entity/);
});
test('conflicting NodeTypes and metadata never normalize implicitly',()=>{
  const original={entities:[
    entity('#FILE:A'),{...entity('#FILE:B'),entity_type_ref:'ABS'},
  ]};
  assert.throws(()=>prepareSafeEntityMerge(original,'#FILE:A','#FILE:B'),
    /NodeTypes differ/);
  original.entities[1].entity_type_ref='FILE';
  original.entities[1].metadata={structure:{node_flow_type_ref:'start'}};
  assert.throws(()=>prepareSafeEntityMerge(original,'#FILE:A','#FILE:B'),
    /metadata differs/);
});

test('sharded CW Model closure removes only deleted Entity shard declaration',()=>{
  const model={entities:[entity('#FILE:A'),entity('#FILE:B')],
    shards:[
      {entity_ref:'#FILE:A',artifact_ref:'FILE/A.cw'},
      {entity_ref:'#FILE:B',artifact_ref:'FILE/B.cw'},
    ]};
  const before=structuredClone(model);
  const result=prepareSafeEntityMerge(model,'#FILE:A','#FILE:B');
  assert.deepEqual(result.model.shards,[
    {entity_ref:'#FILE:B',artifact_ref:'FILE/B.cw'},
  ]);
  assert.deepEqual(result.removed_model_shard,{
    entity_ref:'#FILE:A',artifact_ref:'FILE/A.cw',
  });
  assert.deepEqual(model,before);
});
test('shard closure cannot remove ambiguous or incomplete declarations',()=>{
  const model={entities:[entity('#FILE:A'),entity('#FILE:B')],
    shards:[
      {entity_ref:'#FILE:A',artifact_ref:'FILE/A.cw',unexpected:'authority'},
      {entity_ref:'#FILE:B',artifact_ref:'FILE/B.cw'},
    ]};
  assert.throws(()=>prepareSafeEntityMerge(model,'#FILE:A','#FILE:B'),
    /Unsupported Model shard fields/);
  delete model.shards[0].unexpected;
  model.shards.push({...model.shards[0]});
  assert.throws(()=>prepareSafeEntityMerge(model,'#FILE:A','#FILE:B'),
    /exactly one Model shard/);
});

test('identity-bound Asset payloads block implicit Entity merge',()=>{
  const model={entities:[
    entity('#FILE:A',[prop('ASSET','asset',{
      asset_ref:'assets/FILE/%23FILE%3AA.txt',
      file_type_ref:'text',properties:{},
    })]),
    entity('#FILE:B'),
  ]};
  const before=structuredClone(model);
  assert.throws(()=>prepareSafeEntityMerge(model,'#FILE:A','#FILE:B'),
    /Source Asset requires explicit canonical payload migration/);
  assert.deepEqual(model,before);
});

test('Entity merge preserves unknown semantic fields or rejects incompatible source metadata',()=>{
  const a=entity('#FILE:A'),b=entity('#FILE:B');
  a.timestamp='20261110080911';a.hash='0'.repeat(32);
  b.timestamp='20261110080912';b.hash='1'.repeat(32);
  // CIC hash and timestamp are operational version stamps and may differ.
  assert.equal(prepareSafeEntityMerge({entities:[a,b]},a.id,b.id).model.entities.length,1);
  a.execution_profile={owner:'SOURCE_ONLY'};
  assert.throws(()=>prepareSafeEntityMerge({entities:[a,b]},a.id,b.id),
    /Unmapped canonical Entity field/);
  b.execution_profile={owner:'SOURCE_ONLY'};
  assert.equal(prepareSafeEntityMerge({entities:[a,b]},a.id,b.id).model.entities.length,1);
  a.status='draft';
  assert.throws(()=>prepareSafeEntityMerge({entities:[a,b]},a.id,b.id),
    /Entity status differs/);
});
