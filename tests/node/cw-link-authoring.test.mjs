import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDependencyLink, deleteCanonicalLink } from '../../static/cw/link_authoring.js';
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
