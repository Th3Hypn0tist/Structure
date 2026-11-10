import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WEB_SVG_PROJECTION_IDS,projectWebSvgLayout,parseBoundTime}
  from '../../static/websvg/layout/projections.js';

const root='#ABS:Root';
const members=['#FILE:A','#FILE:B','#FILE:C','#FILE:D'];
const doc=()=>({entities:[{id:root},{id:members[0]}]});
const link=(a,b,type='dependency')=>({
  status:'resolved',link_type_ref:type,
  from:{status:'resolved',type:'main',entity_ref:a},
  to:{status:'resolved',type:'main',entity_ref:b},
});
test('all six WebSVG projections preserve supplied canonical Entity identities',()=>{
  assert.deepEqual(WEB_SVG_PROJECTION_IDS,[
    'hierarchy','mindmap','flowchart','matrix','relational_schema','timeline',
  ]);
  for(const projection of WEB_SVG_PROJECTION_IDS){
    const args={projection,root,members,links:[link(root,members[0])]};
    const original=structuredClone(args);
    const result=projectWebSvgLayout(args);
    assert.deepEqual([...result.nodes.keys()],[root,...members]);
    assert.equal(result.nodes.size,5);
    assert.deepEqual(args,original);
    assert.ok(Number.isFinite(result.junction[0])&&Number.isFinite(result.junction[1]));
  }
});
test('mindmap has balanced branches and only presentation-derived MEMBERS edges',()=>{
  const result=projectWebSvgLayout({projection:'mindmap',root,members});
  assert.equal(result.membershipEdges,true);
  assert.equal(result.edges.length,4);
  assert.equal(result.handles.length,2);
  assert.ok(result.nodes.get(members[0]).x<0);
  assert.ok(result.nodes.get(members[1]).x>0);
});
test('flowchart uses explicit directed Link topology, ignores unresolved, keeps cycles in source',()=>{
  const links=[
    link(root,members[0]),link(members[0],members[1]),
    link(members[1],root),
    {...link(root,members[2]),status:'unresolved'},
  ];
  const args={projection:'flowchart',root,members,links};
  const original=structuredClone(args);
  const result=projectWebSvgLayout(args);
  assert.equal(result.membershipEdges,false);
  assert.equal(result.edges.length,0);
  assert.ok(result.nodes.get(members[1]).x>result.nodes.get(members[0]).x);
  assert.deepEqual(args,original);
});
test('flowchart placement ignores non-flow canonical Link types',()=>{
  const root='#ABS:Root',members=['#FILE:A','#FILE:B'];
  const nonflow=[link(root,members[1],'dependency'),link(members[1],members[0],'state_bind')];
  const baseline=projectWebSvgLayout({projection:'flowchart',root,members,links:[]});
  const unrelated=projectWebSvgLayout({projection:'flowchart',root,members,links:nonflow});
  assert.deepEqual([...unrelated.nodes], [...baseline.nodes]);
  assert.match(unrelated.notice,/No explicit directed Link endpoints/);
  const flowing=projectWebSvgLayout({projection:'flowchart',root,members,
    links:[...nonflow,link(root,members[0],'flow')]});
  assert.notDeepEqual([...flowing.nodes], [...baseline.nodes]);
});
test('matrix and schema use view-only grids and schema heights reflect actual Property count',()=>{
  for(const projection of ['matrix','relational_schema']){
    const args={projection,root,members,arrayWidth:2,entities:{
      [members[0]]:{properties:[{id:'P1'},{id:'P2'}]},
      [members[1]]:{properties:[]},
    }};
    const result=projectWebSvgLayout(args);
    assert.equal(result.membershipEdges,false);
    assert.notEqual(result.nodes.get(members[0]).x,result.nodes.get(members[1]).x);
    if(projection==='relational_schema'){
      assert.ok(result.nodes.get(members[0]).h>result.nodes.get(members[1]).h);
    }
  }
});
test('timeline never infers dates from names or ordering',()=>{
  const unbound=projectWebSvgLayout({projection:'timeline',root,members});
  assert.equal(unbound.timeAxis.bound.length,0);
  assert.equal(unbound.timeAxis.unbound.length,members.length);
  assert.match(unbound.notice,/No explicit temporal bindings/);
  const bound=projectWebSvgLayout({
    projection:'timeline',root,members,
    timeBindings:{[members[0]]:'2026-11-09',[members[1]]:'2026-12-15'},
  });
  assert.equal(bound.timeAxis.bound.length,2);
  assert.equal(bound.timeAxis.unbound.length,2);
  assert.ok(bound.nodes.get(members[1]).x>bound.nodes.get(members[0]).x);
  assert.equal(parseBoundTime('2026-02-30'),null);
  assert.equal(parseBoundTime('unknown'),null);
});
test('invalid projection settings are rejected explicitly',()=>{
  assert.throws(()=>projectWebSvgLayout({projection:'bogus',root,members}),/Unknown WebSVG projection/);
  assert.throws(()=>projectWebSvgLayout({projection:'matrix',root,members,arrayWidth:0}),/Grid width/);
  assert.throws(()=>projectWebSvgLayout({projection:'mindmap',root,members:[members[0],members[0]]}),/distinct/);
});
