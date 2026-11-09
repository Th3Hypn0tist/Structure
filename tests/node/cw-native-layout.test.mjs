import { test } from 'node:test';
import assert from 'node:assert/strict';
import { treeLayout } from '../../static/websvg/layout/tree.js';

test('layout creates stable keyed nodes from canonical Entity refs, never sequential SSVG ids', () => {
  const refs=['#ABS:Root:A','#ABS:Root:B','#FILE:Root:C'];
  const graph=treeLayout({root:'#ABS:Root',members:refs});
  assert.deepEqual([...graph.nodes.keys()],['#ABS:Root',...refs]);
  assert.equal(graph.edges.length,refs.length);
  assert.ok(graph.edges.every(edge=>edge.source_ref==='#ABS:Root'));
  assert.deepEqual(graph.junction.length,2);
});

test('authored positions survive recomputation and change only projection geometry',()=>{
  const positions={'#ABS:Root:A':[344,102]};
  const input=structuredClone(positions);
  const first=treeLayout({root:'#ABS:Root',members:['#ABS:Root:A'],positions});
  const second=treeLayout({root:'#ABS:Root',members:['#ABS:Root:A'],positions});
  assert.deepEqual(positions,input);
  assert.deepEqual(first.nodes.get('#ABS:Root:A'),second.nodes.get('#ABS:Root:A'));
  assert.equal(first.nodes.get('#ABS:Root:A').x,344);
  assert.equal(first.nodes.get('#ABS:Root:A').y,102);
});

test('all anchor orientations support layout handles without canonical link fabrication',()=>{
  for(const side of ['top','right','bottom','left']){
    const graph=treeLayout({root:'#ABS:Root',members:['#ABS:Root:A','#ABS:Root:B'],
      side,offset:[17,-9]});
    assert.equal(graph.side,side);
    assert.equal(graph.edges.length,2);
    assert.equal(graph.nodes.size,3);
  }
});

test('rejects duplicate Entity refs and invalid layout sides',()=>{
  assert.throws(()=>treeLayout({root:'#ABS:Root',members:['A','A']}),/distinct/);
  assert.throws(()=>treeLayout({root:'#ABS:Root',members:['A'],side:'diagonal'}),/unknown/);
  assert.throws(()=>treeLayout({root:'#ABS:Root',members:['#ABS:Root']}),/distinct/);
});
