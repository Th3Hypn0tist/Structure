import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveCanonicalLinkOwner,encodeCanonicalLinkEndpoint}
  from '../../static/cw/link_owner.js';
import {createCanonicalLink,rewireCanonicalLink}
  from '../../static/cw/link_authoring.js';
import {availableCanonicalLinkCandidates} from '../../static/cw/link_candidates.js';

const main=entity_ref=>({type:'main',entity_ref});
const prop=(entity_ref,property_ref)=>({type:'prop',entity_ref,property_ref});
const rule=(link_type_ref,property_owner,semantic_roles)=>({
  id:'RULESET_LINK_'+link_type_ref.toUpperCase(),property_type_ref:'link',
  link_type_ref,required_fields:[],property_owner,semantic_roles,
});
const entity=(id,props=[])=>({id,status:'unlocked',entity_type_ref:'FILE',
  properties:props});
const data=(id,type)=>({id,property_type_ref:type,status:'unlocked'});
test('pinned semantic_roles determine owner, never directed drawing',()=>{
  const parent=main('PROVIDER'),child=main('CONSUMER');
  const dependency=rule('dependency','dependent',{
    parent_ref:'dependency_target',child_ref:'dependent'});
  assert.equal(resolveCanonicalLinkOwner(dependency,parent,child),'CONSUMER');
  const cause=rule('event_cause','cause_source',{
    parent_ref:'cause_source',child_ref:'event'});
  assert.equal(resolveCanonicalLinkOwner(cause,prop('CAUSER','F'),
    prop('EVENT_OWNER','E')),'CAUSER');
  const read=rule('event_read','event',{
    parent_ref:'observed_source',child_ref:'event'});
  assert.equal(resolveCanonicalLinkOwner(read,prop('SOURCE','D'),
    prop('READER','E')),'READER');
});

test('missing or ambiguous role metadata refuses cross-owner mutation',()=>{
  assert.throws(()=>resolveCanonicalLinkOwner(rule('custom',undefined,undefined),
    main('A'),main('B')),/requires package-derived/);
  assert.throws(()=>resolveCanonicalLinkOwner(rule('custom','one',{
    parent_ref:'one',child_ref:'one',
  }),main('A'),main('B')),/exactly one endpoint/);
  assert.throws(()=>resolveCanonicalLinkOwner(rule('custom','none',{
    parent_ref:'one',child_ref:'two',
  }),main('A'),main('B')),/exactly one endpoint/);
});

test('encoded owner-local Property refs remain disambiguated when owner changes',()=>{
  assert.equal(encodeCanonicalLinkEndpoint(prop('EVENT','EVENT_PROP'),'EVENT'),
    'EVENT_PROP');
  assert.deepEqual(encodeCanonicalLinkEndpoint(prop('SOURCE','DATA'),'EVENT'),
    {entity_ref:'SOURCE',property_ref:'DATA'});
  assert.equal(encodeCanonicalLinkEndpoint(main('A'),'EVENT'),'A');
});

test('authoring uses declared role and keeps exact owner-local identity',()=>{
  const model={entities:[
    entity('SOURCE',[data('D','data')]),
    entity('TARGET',[data('E','event')]),
  ]};
  const declared=rule('event_input','event',{
    parent_ref:'input_source',child_ref:'event',
  });
  // The UI signature deliberately restricts event_input cross-owner; test
  // role resolution directly above and same-owner authoring separately.
  const same={entities:[
    entity('A',[data('D','data'),data('E','event')]),
    entity('B',[]),
  ]};
  const catalog={link_rulesets:[declared],forbidden_link_types:[]};
  const choices=availableCanonicalLinkCandidates(same,catalog,
    prop('A','D'),prop('A','E'));
  assert.equal(choices.length,1);
  const made=createCanonicalLink(same,catalog,choices[0]);
  assert.equal(made.owner_entity_ref,'A');
  assert.equal(made.model.entities[0].properties.at(-1).value.child_ref,'E');
  assert.equal(made.model.entities[1].properties.length,0);
});

test('rewire checks Ruleset owner role, not source visual endpoint',()=>{
  const model={entities:[
    entity('A',[data('D','data'),data('E','event')]),
    entity('B',[data('OTHER','event')]),
  ]};
  const declared=rule('event_input','event',{
    parent_ref:'input_source',child_ref:'event',
  });
  const catalog={link_rulesets:[declared],forbidden_link_types:[]};
  const candidate=availableCanonicalLinkCandidates(model,catalog,
    prop('A','D'),prop('A','E'))[0];
  const made=createCanonicalLink(model,catalog,candidate);
  assert.throws(()=>rewireCanonicalLink(made.model,catalog,{
    owner_entity_ref:'A',property_ref:made.property_ref,
    endpoint:'target',replacement:prop('B','OTHER'),
  }),/forbids|change canonical Link ownership/);
});

test('dependency rewire preserves dependent ownership on legacy DR',()=>{
  const dep={id:'RULESET_LINK_DEPENDENCY',
    property_type_ref:'link',link_type_ref:'dependency',required_fields:[]};
  const catalog={link_rulesets:[dep],forbidden_link_types:[]};
  const source={
    entities:[
      entity('A',[]),entity('B',[]),entity('C',[]),
    ],
  };
  const chosen=availableCanonicalLinkCandidates(source,catalog,
    main('A'),main('B'))[0];
  assert.ok(chosen);
  const created=createCanonicalLink(source,catalog,chosen);
  assert.equal(created.owner_entity_ref,'B');
  const rewired=rewireCanonicalLink(created.model,catalog,{
    owner_entity_ref:'B',property_ref:created.property_ref,
    endpoint:'source',replacement:main('C'),
  });
  assert.equal(rewired.model.entities[1].properties.at(-1).value.parent_ref,'C');
  assert.equal(rewired.model.entities[1].properties.at(-1).value.child_ref,'B');
  assert.throws(()=>rewireCanonicalLink(created.model,catalog,{
    owner_entity_ref:'B',property_ref:created.property_ref,
    endpoint:'target',replacement:main('C'),
  }),/change canonical Link ownership/);
});
