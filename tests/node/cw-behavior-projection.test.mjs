import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectCanonicalLinks} from '../../static/cw/link_projection.js';
import {projectBehavior} from '../../static/cw/behavior_projection.js';
const entity=(id,props)=>({id,name:id,entity_type_ref:'FILE',properties:props});
const prop=(id,type,value={})=>({
  id,property_type_ref:type,ruleset_ref:`RULESET_${type.toUpperCase()}`,
  value,status:'unlocked',
});
const link=(id,type,parent_ref,child_ref)=>({
  id,property_type_ref:'link',ruleset_ref:`RULESET_LINK_${type.toUpperCase()}`,
  status:'unlocked',value:{link_type_ref:type,parent_ref,child_ref,properties:{}},
});
test('behavior projection uses only explicitly declared local Property Link addresses',()=>{
  const model={entities:[
    entity('A',[
      prop('DATA','data'),prop('EVENT','event'),prop('FUNC','function'),
      link('L1','event_input','DATA','EVENT'),
      link('L2','event_handler','EVENT','FUNC'),
      link('L3','event_cause','FUNC',{entity_ref:'B',property_ref:'EVENT'}),
    ]),
    entity('B',[prop('EVENT','event')]),
  ]};
  const before=structuredClone(model);
  const links=inspectCanonicalLinks(model);
  const graph=projectBehavior(model,links,'A');
  assert.equal(graph.edges.length,3);
  assert.equal(graph.gaps.length,0);
  assert.deepEqual(graph.edges.map(e=>e.type),
    ['event_input','event_handler','event_cause']);
  assert.deepEqual(graph.edges[2].to,{entity_ref:'B',property_ref:'EVENT'});
  assert.ok(graph.addresses.some(e=>e.entity_ref==='B'
    &&e.property_ref==='EVENT'&&e.kind==='event'));
  assert.deepEqual(model,before);
});
test('unresolved behavior endpoint remains diagnostic, never invented target',()=>{
  const model={entities:[entity('A',[prop('EVENT','event'),
    link('L1','event_cause','EVENT',
      {entity_ref:'MISSING',property_ref:'EVENT'})])]};
  const result=projectBehavior(model,inspectCanonicalLinks(model),'A');
  assert.equal(result.edges.length,0);
  assert.equal(result.gaps[0].reason,'unresolved_endpoint');
});
test('structural dependencies do not become causal Event relations',()=>{
  const model={entities:[entity('A',[
    prop('EVENT','event'),link('D','dependency','A','B'),
  ]),entity('B',[])]};
  const result=projectBehavior(model,inspectCanonicalLinks(model),'A');
  assert.equal(result.edges.length,0);
  assert.equal(result.addresses.length,0);
});
