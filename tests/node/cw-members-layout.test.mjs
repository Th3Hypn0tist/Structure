import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AutoAlignGraph } from '../../static/websvg/layout/graph.js';
import { AutoAlignLayout } from '../../static/websvg/layout/auto_align.js';

const records = ['root','a','b'].map((id,i) => ({
  id, kind:'item', projection_ref:'projection',
  w:150, h:48, x:i*230, y:0, order:i,
  output_anchor:'right', auto_align_enabled:true, auto_align_position:null,
}));
const grammar = { graph: { topology_link_type:'flow' } };
const projection = {
  id:'projection', root_ref:'root', origin:[0,0],
  child_group_positions:{}, child_group_settings:{},
  layout_topology:{ source:'cw-members', pairs:[
    {source_ref:'root',target_ref:'a'},
    {source_ref:'root',target_ref:'b'},
  ]},
};

test('MEMBERS projection supplies a visual spanning tree without invented canonical Links', () => {
  const document = { items:records, links:[] };
  const parents = AutoAlignGraph.parentMap(document,projection,grammar);
  assert.equal(parents.get('a'),'root');
  assert.equal(parents.get('b'),'root');
  assert.equal(document.links.length,0);
  const positions = AutoAlignLayout.layoutProjection(document,projection,grammar);
  assert.equal(positions.size,3);
  assert.ok(positions.get('a').x>positions.get('root').x);
  assert.ok(positions.get('b').x>positions.get('root').x);
});
test('ordinary topology uses canonical Link view, not MEMBERS-derived pairs', () => {
 const regular = {...projection,layout_topology:undefined};
 const document = {items:records,links:[{
   id:'link',projection_ref:'projection',source_ref:'root',
   target_ref:'a',link_type:'flow',
 }]};
 const parents = AutoAlignGraph.parentMap(document,regular,grammar);
 assert.equal(parents.get('a'),'root');
 assert.equal(parents.has('b'),false);
});
