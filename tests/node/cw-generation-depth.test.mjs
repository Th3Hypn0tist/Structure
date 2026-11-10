import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cwNavigation} from '../../static/cw/navigation.js';
import {projectWebSvgLayout} from '../../static/websvg/layout/projections.js';

const abs=(id,refs=[])=>({
  id,name:id,entity_type_ref:'ABS',status:'unlocked',properties:[{
    id:'MEMBERS',property_type_ref:'members',ruleset_ref:'RULESET_MEMBERS',
    status:'unlocked',value:{member_refs:refs,properties:{}},
  }],
});
const file=id=>({id,name:id,entity_type_ref:'FILE',status:'unlocked',properties:[]});

test('generation selector: zero shows focus, one direct, two grandchildren',()=>{
  const doc={entities:[
    abs('#ABS:R',['#ABS:A','#FILE:SIBLING']),
    abs('#ABS:A',['#ABS:B','#FILE:A_FILE']),
    abs('#ABS:B',['#FILE:LEAF']),
    ...['#FILE:SIBLING','#FILE:A_FILE','#FILE:LEAF'].map(file),
  ]};
  const before=structuredClone(doc);
  const nav=cwNavigation(doc);
  const zero=nav.view('#ABS:R',0,0);
  assert.deepEqual(zero.refs,['#ABS:R']);
  assert.deepEqual(zero.membership_edges,[]);
  const one=nav.view('#ABS:R',0,1);
  assert.deepEqual(one.refs,['#ABS:R','#ABS:A','#FILE:SIBLING']);
  assert.deepEqual(one.membership_edges,[
    {source_ref:'#ABS:R',target_ref:'#ABS:A'},
    {source_ref:'#ABS:R',target_ref:'#FILE:SIBLING'},
  ]);
  const two=nav.view('#ABS:R',0,2);
  assert.deepEqual(two.refs,['#ABS:R','#ABS:A','#FILE:SIBLING',
    '#ABS:B','#FILE:A_FILE']);
  assert.deepEqual(two.membership_edges.at(-1),{
    source_ref:'#ABS:A',target_ref:'#FILE:A_FILE',
  });
  assert.equal(two.depths['#ABS:B'],2);
  const three=nav.view('#ABS:R',0,3);
  assert.ok(three.refs.includes('#FILE:LEAF'));
  assert.equal(three.depths['#FILE:LEAF'],3);
  assert.deepEqual(doc,before);
});

test('multi-generation Hierarchy and Mindmap retain real parents and read-only identity',()=>{
  const doc={entities:[
    abs('#ABS:ROOT',['#ABS:BRANCH']),
    abs('#ABS:BRANCH',['#FILE:LEAF']),
    file('#FILE:LEAF'),
  ]};
  const view=cwNavigation(doc).view('#ABS:ROOT',0,2);
  for(const projection of ['hierarchy','mindmap']){
    const input={projection,root:'#ABS:ROOT',members:view.refs.slice(1),
      membershipEdges:view.membership_edges,depths:view.depths};
    const original=structuredClone(input);
    const layout=projectWebSvgLayout(input);
    assert.deepEqual([...layout.nodes.keys()],view.refs);
    assert.equal(layout.multiGeneration,true);
    assert.equal(layout.edges.length,2);
    assert.deepEqual(layout.edges.map(e=>[e.source_ref,e.target_ref]),[
      ['#ABS:ROOT','#ABS:BRANCH'],['#ABS:BRANCH','#FILE:LEAF'],
    ]);
    assert.deepEqual(input,original);
  }
});

test('repeated references are shown once, and cycles stay bounded',()=>{
  const doc={entities:[
    abs('#ABS:TOP',['#ABS:R']),
    abs('#ABS:R',['#ABS:A','#ABS:B']),
    abs('#ABS:A',['#ABS:R','#FILE:SHARED']),
    abs('#ABS:B',['#FILE:SHARED']),
    file('#FILE:SHARED'),
  ]};
  const view=cwNavigation(doc).view('#ABS:R',0,8);
  assert.deepEqual(new Set(view.refs).size,4);
  assert.equal(view.membership_edges.length,5);
  assert.equal(view.truncated,false);
});
test('deep projection remains bounded at 512 visible Entities',()=>{
  const refs=Array.from({length:700},(_,i)=>'#FILE:'+i);
  const doc={entities:[abs('#ABS:R',['#ABS:BRANCH']),
    abs('#ABS:BRANCH',refs),...refs.map(file)]};
  const view=cwNavigation(doc).view('#ABS:R',0,2);
  assert.equal(view.refs.length,512);
  assert.equal(view.truncated,true);
  assert.equal(view.membership_edges.every(e=>
    view.refs.includes(e.source_ref)&&view.refs.includes(e.target_ref)),true);
});
test('invalid generation settings are rejected rather than silently widened',()=>{
  const nav=cwNavigation({entities:[abs('#ABS:R')]});
  for(const n of [-1,1.5,9,NaN,Infinity]){
    assert.throws(()=>nav.view('#ABS:R',0,n),/generations/);
  }
});


test('multi-generation Auto Align preserves authored orthogonal axis per node',()=>{
  const root='#ABS:Root', parent='#ABS:Child', leaf='#FILE:Leaf';
  const members=[parent,leaf];
  const membershipEdges=[{source_ref:root,target_ref:parent},
    {source_ref:parent,target_ref:leaf}];
  const depths={[parent]:1,[leaf]:2};
  const authored={[leaf]:[711,733]};
  const auto={...authored};
  const horizontal=projectWebSvgLayout({projection:'hierarchy',root,members,
    membershipEdges,depths,positions:auto,side:'right'});
  assert.equal(horizontal.nodes.get(leaf).x,711);
  assert.notEqual(horizontal.nodes.get(leaf).y,733);
  const vertical=projectWebSvgLayout({projection:'hierarchy',root,members,
    membershipEdges,depths,positions:auto,side:'bottom'});
  assert.notEqual(vertical.nodes.get(leaf).x,711);
  assert.equal(vertical.nodes.get(leaf).y,733);
  const mindmap=projectWebSvgLayout({projection:'mindmap',root,members,
    membershipEdges,depths,positions:auto});
  assert.equal(mindmap.nodes.get(leaf).x,711);
  assert.notEqual(mindmap.nodes.get(leaf).y,733);
  const manual=projectWebSvgLayout({projection:'hierarchy',root,members,
    membershipEdges,depths,positions:auto,nodeModes:{[leaf]:false}});
  assert.equal(manual.nodes.get(leaf).x,711);
  assert.equal(manual.nodes.get(leaf).y,733);
});
