import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flowVisualProfile,flowLinkVisual,flowProjectionDiagnostics}
  from '../../static/cw/flow_projection.js';
const node=(id,role)=>({
  id,name:id,entity_type_ref:'FILE',metadata:role?{structure:{node_flow_type_ref:role}}:{},
  properties:[],
});
const link=(a,b,type='flow')=>({
  status:'resolved',owner_entity_ref:a,property_ref:'LINK_001',link_type_ref:type,
  from:{status:'resolved',type:'main',entity_ref:a},
  to:{status:'resolved',type:'main',entity_ref:b},
});
test('FlowNode profile is read only from explicit Structure metadata',()=>{
  assert.equal(flowVisualProfile(node('A','decision')).kind,'decision');
  assert.equal(flowVisualProfile(node('B','start')).kind,'terminal');
  assert.equal(flowVisualProfile(node('C','slider')).kind,'state');
  assert.equal(flowVisualProfile(node('D','process')).role,'process');
  assert.equal(flowVisualProfile(node('E')),null);
  assert.equal(flowVisualProfile({id:'X',name:'start'}),null);
});
test('Flow and state bind labels require explicit Link Property metadata',()=>{
  const flow=flowLinkVisual(link('A','B'),{
    value:{properties:{branch_name:'true'}},
  });
  assert.equal(flow.label,'true');
  assert.equal(flow.type,'flow');
  assert.equal(flow.canonical_property,'LINK_001');
  const bind=flowLinkVisual(link('A','B','state_bind'),{
    value:{properties:{bind_point_ref:'condition'}},
  });
  assert.equal(bind.label,'condition');
  assert.equal(flowLinkVisual(link('A','B','dependency'),{value:{}}),null);
  assert.equal(flowLinkVisual({...link('A','B'),status:'unresolved'},{}),null);
});
test('missing explicit FlowNode profiles are reported, not inferred',()=>{
  const entities=[node('A','start'),node('B'),node('C','process')];
  const links=[link('A','B'),link('A','C'),{...link('A','C','state_bind'),status:'unresolved'}];
  const before=structuredClone(entities);
  const missing=flowProjectionDiagnostics(entities,links);
  assert.deepEqual(missing.map(x=>x.reason),[
    'missing_explicit_flow_profile','unresolved_canonical_endpoint',
  ]);
  assert.deepEqual(entities,before);
});
