import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WebSvgAnchors } from '../../static/websvg/anchors.js';

test('universal Anchor can be placed inside any element edge without creating identity',()=>{
  const item={x:0,y:0,w:200,h:100};
  for(const side of ['top','right','bottom','left']){
    const edge=WebSvgAnchors.placedAnchorPoint(item,{side,along:0,inset:0});
    const inside=WebSvgAnchors.placedAnchorPoint(item,{side,along:0,inset:12});
    if(side==='left')assert.equal(inside[0]-edge[0],12);
    if(side==='right')assert.equal(edge[0]-inside[0],12);
    if(side==='top')assert.equal(inside[1]-edge[1],12);
    if(side==='bottom')assert.equal(edge[1]-inside[1],12);
  }
});
test('anchor coordinates remain presentation-only with bounded along/inset',()=>{
  const item={x:17,y:25,w:140,h:64};
  const original=structuredClone(item);
  const [x,y]=WebSvgAnchors.placedAnchorPoint(item,{side:'right',along:-.25,inset:9});
  assert.equal(x,17+70-9);
  assert.equal(y,25-16);
  assert.deepEqual(item,original);
  assert.throws(()=>WebSvgAnchors.placedAnchorPoint(item,{side:'bad'}),/unknown/);
  assert.throws(()=>WebSvgAnchors.placedAnchorPoint(item,{side:'right',along:2}),/requires finite/);
});
