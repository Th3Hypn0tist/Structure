import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareDependencyLink,dependencyLinkPropertyId}
  from '../../static/cw/dependency_link.js';
import {createDependencyLink,batchDependencyOnProvider}
  from '../../static/cw/link_authoring.js';
import {commitCwOperation} from '../../static/cw/operations.js';

const rule={id:'RULESET_LINK_DEPENDENCY',property_type_ref:'link',
  link_type_ref:'dependency',required_fields:[]};
const catalog={link_rulesets:[rule],forbidden_link_types:[]};
const makeModel=()=>({entities:[
  {id:'PROVIDER',properties:[]},
  {id:'DEPENDENT',properties:[]},
  {id:'OTHER',properties:[]},
]});

test('dependency intent is owner-scoped to dependent and provider->dependent',()=>{
  const result=prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',rule,
  });
  assert.equal(result.owner_entity_ref,'DEPENDENT');
  assert.equal(result.property.id,'LINK_PROVIDER_DEPENDENCY');
  assert.deepEqual(result.property.value,{
    link_type_ref:'dependency',parent_ref:'PROVIDER',
    child_ref:'DEPENDENT',properties:{},
  });
});

test('2D dependency creates on dependent, not provider',()=>{
  const result=createDependencyLink(makeModel(),catalog,{
    source_entity_ref:'PROVIDER',target_entity_ref:'DEPENDENT',
  });
  assert.equal(result.owner_entity_ref,'DEPENDENT');
  assert.equal(result.model.entities[0].properties.length,0);
  assert.equal(result.model.entities[1].properties.length,1);
  const repeat=createDependencyLink(result.model,catalog,{
    source_entity_ref:'PROVIDER',target_entity_ref:'DEPENDENT',
  });
  assert.equal(repeat.existing,true);
  assert.equal(repeat.model.entities[1].properties.length,1);
});

test('same owner-local identity may occur on different dependents',()=>{
  const one=prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',rule,
  });
  const other=prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'OTHER',rule,
  });
  assert.equal(one.property_ref,other.property_ref);
  assert.notEqual(one.owner_entity_ref,other.owner_entity_ref);
});

test('existing collision uses suffix; explicit collision fails closed',()=>{
  const existing_properties=[{id:dependencyLinkPropertyId('PROVIDER'),
    property_type_ref:'text',value:'unrelated'}];
  const result=prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',
    rule,existing_properties,
  });
  assert.equal(result.property.id,'LINK_PROVIDER_DEPENDENCY_0002');
  assert.throws(()=>prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',
    rule,existing_properties,property_id:'LINK_PROVIDER_DEPENDENCY',
  }),/already exists/);
});

test('required link binding never overwrites canonical Link endpoints',()=>{
  const result=prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',rule,
    extra_value_fields:{required_link_ref:'REQUIRED_DEPENDENCY'},
  });
  assert.equal(result.property.value.required_link_ref,'REQUIRED_DEPENDENCY');
  assert.throws(()=>prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',rule,
    extra_value_fields:{parent_ref:'OTHER'},
  }),/cannot override/);
});

test('reject self dependency and missing or invalid Ruleset',()=>{
  assert.throws(()=>prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'PROVIDER',rule,
  }),/cannot equal/);
  assert.throws(()=>prepareDependencyLink({
    provider_entity_ref:'PROVIDER',dependent_entity_ref:'DEPENDENT',rule:{},
  }),/explicit package-derived/);
});

test('canonical write transport rejects missing accepted revision without fetch',async()=>{
  const old=globalThis.fetch;
  globalThis.fetch=()=>{throw Error('should not fetch');};
  try{
    await assert.rejects(commitCwOperation('create_property',{
      source_id:'source-a',expected_revision:'stale',
    }),/SHA-256/);
  }finally{globalThis.fetch=old;}
});

test('canonical write transport preserves accepted server projection',async()=>{
  const old=globalThis.fetch;
  const revision='a'.repeat(64),newRevision='b'.repeat(64);
  globalThis.fetch=async(url,request)=>{
    assert.equal(url,'/api/cw/property/create');
    assert.equal(JSON.parse(request.body).expected_revision,revision);
    return {ok:true,json:async()=>({
      ok:true,projection:{source_revision:newRevision},
    })};
  };
  try{
    const result=await commitCwOperation('create_property',{
      source_id:'source-a',expected_revision:revision,
    });
    assert.equal(result.projection.source_revision,newRevision);
  }finally{globalThis.fetch=old;}
});
