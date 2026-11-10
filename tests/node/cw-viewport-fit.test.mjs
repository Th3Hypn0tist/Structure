import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitViewToNodes} from '../../static/websvg/viewport.js';
test('WebSVG Fit centers and magnifies small projections without changing geometry',()=>{
 const nodes=new Map([['R',{x:0,y:0,w:200,h:60}],['A',{x:250,y:100,w:200,h:60}]]);
 const snapshot=structuredClone([...nodes]);
 const fitted=fitViewToNodes(nodes);
 assert.ok(fitted.zoom>1);
 const centerX=(0-100+250+100)/2;
 const centerY=(-30+100+30)/2;
 assert.ok(Math.abs(fitted.x+centerX*fitted.zoom)<1e-8);
 assert.ok(Math.abs(fitted.y+centerY*fitted.zoom)<1e-8);
 assert.deepEqual([...nodes],snapshot);
});
test('Fit limits zoom on very large views and rejects nonfinite geometry',()=>{
 const nodes=new Map([['R',{x:0,y:0,w:100000,h:50}]]);
 assert.equal(fitViewToNodes(nodes).zoom,.12);
 assert.deepEqual(fitViewToNodes(new Map()),{x:0,y:0,zoom:1});
 assert.throws(()=>fitViewToNodes(new Map([['x',{x:NaN,y:0,w:2,h:2}]])),/Invalid WebSVG node geometry/);
});
