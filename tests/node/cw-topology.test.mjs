import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkTopologyView } from '../../static/cw/topology.js';
const endpoint=id=>({status:'resolved',type:'main',entity_ref:id});
const link=(from,to,type='dependency')=>({
  status:'resolved',link_type_ref:type,from:endpoint(from),to:endpoint(to),
});
test('working topology derives only explicit directed Link endpoints, not visual geometry',()=>{
  const links=[
    link('A','B'),link('C','A','authority'),link('A','D'),
    link('A','B'),{...link('A','E'),status:'unresolved'},
  ];
  const all=linkTopologyView(links,'A');
  assert.deepEqual(all.refs,['A','B','C','D']);
  assert.equal(all.total_members,3);
  const deps=linkTopologyView(links,'A','dependency');
  assert.deepEqual(deps.refs,['A','B','D']);
  const authoritative=linkTopologyView(links,'A','authority');
  assert.deepEqual(authoritative.refs,['A','C']);
});
test('working topology paginates deterministically and does not modify CW',()=>{
  const links=Array.from({length:110},(_,i)=>link('root','child'+i));
  const original=structuredClone(links);
  const page=linkTopologyView(links,'root','*',1,48);
  assert.equal(page.page,1);
  assert.equal(page.refs.length,49);
  assert.equal(page.refs[0],'root');
  assert.equal(page.refs[1],'child48');
  assert.deepEqual(links,original);
});
