import {test} from 'node:test';
import assert from 'node:assert/strict';
import {availableFlowProfiles,createFlowNode,createConnectedFlowNode,
  compatibleFlowChildProfiles}
  from '../../static/cw/flow_node_authoring.js';

const node=(id,role,properties=[])=>({
  id,name:id,entity_type_ref:'FILE',status:'unlocked',
  metadata:{structure:{node_flow_type_ref:role}},properties,
});
const catalog={node_types:['FILE','ABS']};
test('create canonical FlowNode from an explicit existing package profile',()=>{
  const input={entities:[
    node('#FILE:flowfixture:start','start',[{
      id:'LINK_01',property_type_ref:'link',ruleset_ref:'RULESET_LINK_FLOW',
      status:'unlocked',value:{
        link_type_ref:'flow',parent_ref:'#FILE:flowfixture:start',
        child_ref:'#FILE:flowfixture:process',properties:{},
      },
    }]),
    node('#FILE:flowfixture:process','process'),
    node('#FILE:flowfixture:second_start','start'),
  ]};
  const before=structuredClone(input);
  const profiles=availableFlowProfiles(input,catalog);
  assert.deepEqual(profiles.map(p=>p.node_flow_type_ref),['process','start']);
  const result=createFlowNode(input,catalog,{
    prototype_entity_ref:'#FILE:flowfixture:start',
    entity_ref:'#FILE:flowfixture:added',name:'New start',
  });
  assert.equal(result.model.entities.length,4);
  assert.deepEqual(result.model.entities.at(-1),{
    id:'#FILE:flowfixture:added',name:'New start',entity_type_ref:'FILE',
    status:'unlocked',metadata:{structure:{node_flow_type_ref:'start'}},
    properties:[],
  });
  assert.deepEqual(input,before);
});
test('reject ambiguous, unsupported, duplicate and incorrect families without mutation',()=>{
  const input={entities:[node('#FILE:A','start'),node('#FILE:B','process')]};
  const before=structuredClone(input);
  const attempt=(opts,overrideCatalog=catalog)=>createFlowNode(input,overrideCatalog,{
    prototype_entity_ref:'#FILE:A',entity_ref:'#FILE:C',name:'New',
    ...opts,
  });
  assert.throws(()=>attempt({entity_ref:'#FILE:A'}),/already exists/);
  assert.throws(()=>attempt({entity_ref:'#ABS:C'}),/family/);
  assert.throws(()=>attempt({prototype_entity_ref:'NO'}),/resolve uniquely/);
  assert.throws(()=>attempt({name:''}),/name required/);
  assert.throws(()=>attempt({}, {node_types:['ABS']}),/no package-supported/);
  assert.deepEqual(input,before);
});

test('Flowchart source main anchor can create one canonical FlowNode and one flow Link atomically',()=>{
  const model={entities:[
    node('#FILE:Start','start'),
    node('#FILE:Process','process'),
    node('#FILE:Toggle','toggle'),
    node('#FILE:End','end'),
  ]};
  const pinned={...catalog,link_rulesets:[{
    id:'RULESET_LINK_FLOW',property_type_ref:'link',
    link_type_ref:'flow',required_fields:[],
  }],forbidden_link_types:[]};
  const compatible=compatibleFlowChildProfiles(model,pinned,'#FILE:Start');
  assert.ok(compatible.some(p=>p.node_flow_type_ref==='process'));
  assert.ok(!compatible.some(p=>p.node_flow_type_ref==='toggle'));
  const original=structuredClone(model);
  const result=createConnectedFlowNode(model,pinned,{
    source_entity_ref:'#FILE:Start',prototype_entity_ref:'#FILE:Process',
    entity_ref:'#FILE:NewProcess',name:'New process',
  });
  assert.equal(result.model.entities.length,5);
  assert.equal(result.model.entities[4].properties.length,0);
  assert.equal(result.model.entities[0].properties.length,1);
  assert.equal(result.model.entities[0].properties[0].value.link_type_ref,'flow');
  assert.equal(result.model.entities[0].properties[0].value.parent_ref,'#FILE:Start');
  assert.equal(result.model.entities[0].properties[0].value.child_ref,'#FILE:NewProcess');
  assert.equal(result.link_owner_entity_ref,'#FILE:Start');
  assert.deepEqual(model,original);
  assert.throws(()=>createConnectedFlowNode(model,pinned,{
    source_entity_ref:'#FILE:Start',prototype_entity_ref:'#FILE:Toggle',
    entity_ref:'#FILE:NewToggle',name:'New toggle',
  }),/one compatible pinned flow/);
  assert.deepEqual(model,original);
});
