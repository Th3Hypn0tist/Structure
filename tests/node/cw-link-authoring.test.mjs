import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDependencyLink, deleteCanonicalLink, batchDependencyOnProvider } from '../../static/cw/link_authoring.js';
const e=(id,properties=[])=>({id,name:id,entity_type_ref:'ABS',status:'unlocked',properties});
const catalog={forbidden_link_types:[],link_rulesets:[{
  id:'RULESET_LINK_DEPENDENCY',property_type_ref:'link',
  link_type_ref:'dependency',required_fields:[],
}]};
test('dependency Link creation uses selected declarer and one package-pinned Ruleset',()=>{
  const model={entities:[e('#ABS:A'),e('#ABS:B')]};
  const x=createDependencyLink(model,catalog,{
    source_entity_ref:'#ABS:A',target_entity_ref:'#ABS:B',declaring_entity_ref:'#ABS:A',
  });
  assert.equal(model.entities[0].properties.length,0);
  assert.equal(x.owner_entity_ref,'#ABS:A');
  assert.equal(x.model.entities[0].properties[0].ruleset_ref,'RULESET_LINK_DEPENDENCY');
  assert.deepEqual(x.model.entities[0].properties[0].value,{
    link_type_ref:'dependency',parent_ref:'#ABS:A',child_ref:'#ABS:B',properties:{},
  });
  const repeated=createDependencyLink(x.model,catalog,{
    source_entity_ref:'#ABS:A',target_entity_ref:'#ABS:B',declaring_entity_ref:'#ABS:A',
  });
  assert.equal(repeated.existing,true);
  assert.equal(repeated.model.entities[0].properties.length,1);
  const deleted=deleteCanonicalLink(repeated.model,{
    owner_entity_ref:'#ABS:A',property_ref:repeated.property_ref,
  });
  assert.equal(deleted.model.entities[0].properties.length,0);
});
test('no mutable guesses for unsupported/ambiguous Ruleset and invalid refs',()=>{
  const model={entities:[e('#ABS:A'),e('#ABS:B')]};
  const args={source_entity_ref:'#ABS:A',target_entity_ref:'#ABS:B',declaring_entity_ref:'#ABS:A'};
  assert.throws(()=>createDependencyLink(model,null,args),/exactly one/);
  assert.throws(()=>createDependencyLink(model,{...catalog,forbidden_link_types:['dependency']},args),/forbidden/);
  assert.throws(()=>createDependencyLink(model,{...catalog,link_rulesets:catalog.link_rulesets.concat(catalog.link_rulesets)},args),/exactly one/);
  assert.throws(()=>createDependencyLink(model,catalog,{...args,target_entity_ref:'#ABS:unknown'}),/does not resolve/);
  assert.equal(model.entities[0].properties.length,0);
});
test('cross-Entity Property references block guarded Link deletion',()=>{
  const link=createDependencyLink({entities:[e('#ABS:A'),e('#ABS:B')]},catalog,{
    source_entity_ref:'#ABS:A',target_entity_ref:'#ABS:B',declaring_entity_ref:'#ABS:A',
  });
  const model=structuredClone(link.model);
  model.entities[1].properties.push({
    id:'USE',property_type_ref:'data',ruleset_ref:'RULESET_DATA',status:'unlocked',
    value:{target_ref:{entity_ref:'#ABS:A',property_ref:link.property_ref}},
  });
  assert.throws(()=>deleteCanonicalLink(model,{
    owner_entity_ref:'#ABS:A',property_ref:link.property_ref,
  }),/referenced/);
  assert.equal(model.entities[0].properties.length,1);
});

test('multi-selected consumers depend on one explicit provider in one canonical candidate',()=>{
  const original={entities:[e('#ABS:P'),e('#ABS:A'),e('#ABS:B'),e('#ABS:C')]};
  const first=batchDependencyOnProvider(original,catalog,{
    provider_entity_ref:'#ABS:P',
    consumer_entity_refs:['#ABS:A','#ABS:B','#ABS:C'],
  });
  assert.equal(first.created.length,3);
  assert.equal(first.existing.length,0);
  assert.equal(original.entities[0].properties.length,0);
  assert.equal(first.model.entities[0].properties.length,3);
  assert.deepEqual(first.model.entities[0].properties.map(p=>p.value.child_ref),
    ['#ABS:A','#ABS:B','#ABS:C']);
  const repeated=batchDependencyOnProvider(first.model,catalog,{
    provider_entity_ref:'#ABS:P',
    consumer_entity_refs:['#ABS:A','#ABS:B'],
  });
  assert.equal(repeated.created.length,0);
  assert.equal(repeated.existing.length,2);
  assert.equal(repeated.model.entities[0].properties.length,3);
});
test('batch rejects invalid consumers and locked providers without mutation',()=>{
  const original={entities:[e('#ABS:P'),e('#ABS:A')]};
  const before=structuredClone(original);
  assert.throws(()=>batchDependencyOnProvider(original,catalog,{
    provider_entity_ref:'#ABS:P',consumer_entity_refs:['#ABS:A','#ABS:Missing'],
  }),/does not resolve/);
  assert.throws(()=>batchDependencyOnProvider(original,catalog,{
    provider_entity_ref:'#ABS:P',consumer_entity_refs:['#ABS:A','#ABS:A'],
  }),/distinct/);
  assert.deepEqual(original,before);
  original.entities[0].status='locked';
  assert.throws(()=>batchDependencyOnProvider(original,catalog,{
    provider_entity_ref:'#ABS:P',consumer_entity_refs:['#ABS:A'],
  }),/locked/);
});

test('same dependency endpoints with different canonical metadata are not collapsed',()=>{
  const original={entities:[e('#ABS:P',[{
    id:'LINK_AUTHORED',property_type_ref:'link',
    ruleset_ref:'RULESET_LINK_DEPENDENCY',status:'unlocked',
    value:{link_type_ref:'dependency',parent_ref:'#ABS:P',
      child_ref:'#ABS:C',required_link_ref:'REQ_TARGET',properties:{}},
  }]),e('#ABS:C')]};
  const result=createDependencyLink(original,catalog,{
    source_entity_ref:'#ABS:P',target_entity_ref:'#ABS:C',
    declaring_entity_ref:'#ABS:P',
  });
  assert.equal(result.existing,false);
  assert.equal(result.model.entities[0].properties.length,2);
  assert.equal(result.model.entities[0].properties[0].value.required_link_ref,'REQ_TARGET');
  assert.equal(original.entities[0].properties.length,1);
});
