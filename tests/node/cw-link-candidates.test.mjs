import {test} from 'node:test';
import assert from 'node:assert/strict';
import {availableCanonicalLinkCandidates} from '../../static/cw/link_candidates.js';
import {createCanonicalLink} from '../../static/cw/link_authoring.js';
import {inspectCanonicalLinks} from '../../static/cw/link_projection.js';

const entity=(id,properties=[],profile=null)=>({
  id,name:id,entity_type_ref:'FILE',status:'unlocked',properties,
  ...(profile?{metadata:{structure:{node_flow_type_ref:profile}}}:{}),
});
const prop=(id,property_type_ref)=>({
  id,property_type_ref,ruleset_ref:'RULESET_'+property_type_ref.toUpperCase(),
  status:'unlocked',value:{properties:{}},
});
const rule=(type,required_fields=[])=>({
  id:'RULESET_LINK_'+type.toUpperCase(),
  property_type_ref:'link',link_type_ref:type,required_fields,
  parent_role:'source',child_role:'target',
});
const catalog={link_rulesets:[
  rule('dependency'),rule('flow'),rule('event_input'),rule('event_handler'),
  rule('event_cause'),rule('event_effect'),rule('event_condition',['condition_mode']),
  rule('function_call',['input_refs','output_refs']),rule('state_bind'),
],forbidden_link_types:[]};
const address=(entity_ref,property_ref)=>({type:'prop',entity_ref,property_ref});
const main=entity_ref=>({type:'main',entity_ref});

test('candidate matcher distinguishes main and owner-local prop endpoints',()=>{
  const model={entities:[
    entity('A',[prop('DATA','data'),prop('EVENT','event'),
      prop('FUNCTION','function'),prop('EFFECT','effect')],'start'),
    entity('B',[prop('EVENT','event')],'process'),
    entity('S',[],'slider'),
    entity('G',[],'general'),
  ]};
  const types=(a,b)=>availableCanonicalLinkCandidates(model,catalog,a,b).map(x=>x.link_type_ref);
  assert.deepEqual(types(address('A','DATA'),address('A','EVENT')),['event_input']);
  assert.deepEqual(types(address('A','EVENT'),address('A','FUNCTION')),['event_handler']);
  assert.deepEqual(types(address('A','FUNCTION'),address('B','EVENT')),['event_cause']);
  assert.deepEqual(types(address('A','EVENT'),address('A','EFFECT')),['event_effect']);
  assert.deepEqual(types(main('A'),main('B')),['dependency','flow']);
  assert.deepEqual(types(main('S'),main('B')),['dependency','state_bind']);
  assert.deepEqual(types(main('G'),main('B')),['dependency']);
  assert.deepEqual(types(address('A','DATA'),address('B','EVENT')),[]);
  assert.deepEqual(types(address('A','EVENT'),address('B','EVENT')),[]);
});

test('Event handler and cross Entity event cause encode exact canonical Property addresses',()=>{
  const model={entities:[
    entity('A',[prop('EVENT','event'),prop('FUNCTION','function')]),
    entity('B',[prop('EVENT','event')]),
  ]};
  const choose=(doc,source,target,type)=>{
    const candidate=availableCanonicalLinkCandidates(doc,catalog,source,target)
      .find(x=>x.link_type_ref===type);
    assert.ok(candidate);
    return createCanonicalLink(doc,catalog,candidate);
  };
  const first=choose(model,address('A','EVENT'),address('A','FUNCTION'),'event_handler');
  assert.equal(first.model.entities[0].properties.at(-1).value.parent_ref,'EVENT');
  assert.equal(first.model.entities[0].properties.at(-1).value.child_ref,'FUNCTION');
  const next=choose(first.model,address('A','FUNCTION'),address('B','EVENT'),'event_cause');
  const cause=next.model.entities[0].properties.at(-1);
  assert.equal(cause.ruleset_ref,'RULESET_LINK_EVENT_CAUSE');
  assert.deepEqual(cause.value,{
    link_type_ref:'event_cause',parent_ref:'FUNCTION',
    child_ref:{entity_ref:'B',property_ref:'EVENT'},properties:{},
  });
  assert.equal(next.model.entities[1].properties.length,1);
  const resolved=inspectCanonicalLinks(next.model);
  assert.equal(resolved.length,2);
  assert.ok(resolved.every(x=>x.status==='resolved'));
  const duplicate=choose(next.model,address('A','FUNCTION'),address('B','EVENT'),'event_cause');
  assert.equal(duplicate.existing,true);
  assert.deepEqual(duplicate.model,next.model);
  assert.equal(model.entities[0].properties.length,2);
});

test('Flow Link candidate uses explicit metadata and fixed Ruleset; no inferred node types',()=>{
  const model={entities:[entity('A',[],'start'),entity('B',[],'process'),
    entity('C',[],'general'),entity('D')]};
  const candidate=availableCanonicalLinkCandidates(model,catalog,main('A'),main('B'))
    .find(x=>x.link_type_ref==='flow');
  const result=createCanonicalLink(model,catalog,candidate);
  assert.equal(result.model.entities[0].properties.at(-1).value.link_type_ref,'flow');
  assert.equal(result.model.entities[0].properties.at(-1).ruleset_ref,'RULESET_LINK_FLOW');
  assert.equal(availableCanonicalLinkCandidates(model,catalog,main('A'),main('C'))
    .some(x=>x.link_type_ref==='flow'),false);
  assert.equal(availableCanonicalLinkCandidates(model,catalog,main('A'),main('D'))
    .some(x=>x.link_type_ref==='flow'),false);
});

test('unknown, incompatible, ambiguous or required-field signatures fail closed',()=>{
  const model={entities:[entity('A',[prop('DATA','data'),prop('EVENT','event')]),
    entity('B',[prop('DATA','data')])]};
  assert.throws(()=>availableCanonicalLinkCandidates(model,catalog,
    address('A','MISSING'),address('A','EVENT')),/does not resolve/);
  assert.deepEqual(availableCanonicalLinkCandidates(model,catalog,
    address('A','DATA'),address('B','DATA')),[]);
  const options=availableCanonicalLinkCandidates(model,catalog,
    address('A','DATA'),address('A','EVENT'));
  const stale={...options[0],id:'RULESET_LINK_IMAGINARY'};
  assert.throws(()=>createCanonicalLink(model,catalog,stale),/not compatible/);
  const duplicate={...catalog,link_rulesets:[...catalog.link_rulesets,rule('event_input')]};
  assert.deepEqual(availableCanonicalLinkCandidates(model,duplicate,
    address('A','DATA'),address('A','EVENT')),[]);
  const forbidden={...catalog,forbidden_link_types:['event_input']};
  assert.deepEqual(availableCanonicalLinkCandidates(model,forbidden,
    address('A','DATA'),address('A','EVENT')),[]);
  assert.equal(model.entities[0].properties.length,2);
});

test('state_bind permits exact State→Flow only and requires explicit bind point',()=>{
  const model={entities:[
    entity('S',[],'toggle'),entity('F',[],'decision'),entity('T',[],'slider'),
    entity('E',[],'end'),
  ]};
  const choices=availableCanonicalLinkCandidates(model,catalog,main('S'),main('F'));
  assert.deepEqual(choices.map(c=>c.link_type_ref),['dependency','state_bind']);
  const state=choices.find(c=>c.link_type_ref==='state_bind');
  assert.throws(()=>createCanonicalLink(model,catalog,state),/explicit bind_point_ref/);
  assert.throws(()=>createCanonicalLink(model,catalog,{
    ...state,bind_point_ref:''
  }),/explicit bind_point_ref/);
  const result=createCanonicalLink(model,catalog,{...state,bind_point_ref:'condition'});
  assert.equal(result.model.entities[0].properties.length,1);
  assert.deepEqual(result.model.entities[0].properties[0].value,{
    link_type_ref:'state_bind',parent_ref:'S',child_ref:'F',
    properties:{bind_point_ref:'condition'},
  });
  assert.equal(result.model.entities[0].properties[0].ruleset_ref,'RULESET_LINK_STATE_BIND');
  const duplicate=createCanonicalLink(result.model,catalog,{...state,bind_point_ref:'condition'});
  assert.equal(duplicate.existing,true);
  const different=createCanonicalLink(result.model,catalog,{...state,bind_point_ref:'alternate'});
  assert.equal(different.existing,false);
  assert.equal(different.model.entities[0].properties.length,2);
  assert.deepEqual(availableCanonicalLinkCandidates(model,catalog,main('F'),main('S'))
    .map(c=>c.link_type_ref),['dependency']);
  assert.deepEqual(availableCanonicalLinkCandidates(model,catalog,main('T'),main('S'))
    .map(c=>c.link_type_ref),['dependency']);
  assert.equal(model.entities[0].properties.length,0);
});

test('Event Condition modes are derived from package and preserve typed expected values',()=>{
  const rules=structuredClone(catalog);
  const condition=rules.link_rulesets.find(r=>r.link_type_ref==='event_condition');
  condition.supported_condition_modes=['ready','value_equals'];
  condition.mode_fields={
    ready:{required:[],forbidden:['expected_value']},
    value_equals:{required:['expected_value'],forbidden:[]},
  };
  condition.expected_value_types=['boolean','integer','string'];
  const model={entities:[
    entity('SOURCE',[prop('D','data')]),
    entity('TARGET',[prop('E','event')]),
  ]};
  const options=availableCanonicalLinkCandidates(model,rules,
    address('SOURCE','D'),address('TARGET','E'));
  const selected=options.find(x=>x.link_type_ref==='event_condition');
  assert.ok(selected);
  const ready=createCanonicalLink(model,rules,{...selected,condition_mode:'ready'});
  const stored=ready.model.entities[1].properties.at(-1);
  assert.equal(ready.owner_entity_ref,'TARGET');
  assert.deepEqual(stored.value,{
    link_type_ref:'event_condition',
    parent_ref:{entity_ref:'SOURCE',property_ref:'D'},
    child_ref:'E',condition_mode:'ready',properties:{},
  });
  const equal=createCanonicalLink(model,rules,{
    ...selected,condition_mode:'value_equals',
    expected_value_type:'boolean',expected_value:false,
  });
  assert.strictEqual(equal.model.entities[1].properties.at(-1).value.expected_value,false);
  const zero=createCanonicalLink(model,rules,{
    ...selected,condition_mode:'value_equals',
    expected_value_type:'integer',expected_value:0,
  });
  assert.strictEqual(zero.model.entities[1].properties.at(-1).value.expected_value,0);
  const string=createCanonicalLink(model,rules,{
    ...selected,condition_mode:'value_equals',
    expected_value_type:'string',expected_value:'false',
  });
  assert.strictEqual(string.model.entities[1].properties.at(-1).value.expected_value,'false');
  assert.throws(()=>createCanonicalLink(model,rules,{
    ...selected,condition_mode:'ready',expected_value:false,
  }),/forbidden/);
  assert.throws(()=>createCanonicalLink(model,rules,{
    ...selected,condition_mode:'value_equals',expected_value_type:'integer',
    expected_value:2.5,
  }),/integer expected_value/);
  assert.deepEqual(availableCanonicalLinkCandidates(model,catalog,
    address('SOURCE','D'),address('TARGET','E')).find(x=>
      x.link_type_ref==='event_condition')?.condition_modes,[]);
});
test('Function Call requires exact owner-local Data refs and never crosses owners',()=>{
  const model={entities:[
    entity('A',[prop('CALL','function'),prop('CALLEE','function'),
      prop('X','data'),prop('Y','data')]),
    entity('B',[prop('OTHER','function'),prop('X','data')]),
  ]};
  const choices=availableCanonicalLinkCandidates(model,catalog,
    address('A','CALL'),address('A','CALLEE'));
  const selected=choices.find(c=>c.link_type_ref==='function_call');
  assert.ok(selected);
  const outcome=createCanonicalLink(model,catalog,{
    ...selected,input_refs:['X'],output_refs:['Y'],
  });
  const v=outcome.model.entities[0].properties.at(-1).value;
  assert.deepEqual(v,{link_type_ref:'function_call',parent_ref:'CALL',
    child_ref:'CALLEE',input_refs:['X'],output_refs:['Y'],properties:{}});
  assert.equal(availableCanonicalLinkCandidates(model,catalog,
    address('A','CALL'),address('B','OTHER'))
    .some(c=>c.link_type_ref==='function_call'),false);
  assert.throws(()=>createCanonicalLink(model,catalog,{
    ...selected,input_refs:['OTHER'],output_refs:[],
  }),/owner-local Data/);
  assert.throws(()=>createCanonicalLink(model,catalog,{
    ...selected,input_refs:['X','X'],output_refs:[],
  }),/distinct/);
  assert.equal(model.entities[0].properties.length,4);
});
