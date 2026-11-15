import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelZoomDistance,fitCameraToNodes }
  from '../../static/scene_camera_navigation.js';

const params={
  position:[0,3,16],reference:[0,0,0],
  fov:60,aspect:16/9,nearClip:.05,farClip:1000,
};
const box=(position,half_size)=>({position,half_size});

test('wheel zoom uses delta magnitude and zooms both directions',()=>{
  const out=wheelZoomDistance(100,120,0,.015);
  const incoming=wheelZoomDistance(100,-120,0,.015);
  assert.ok(out>110&&out<140);
  assert.ok(incoming>70&&incoming<90);
  assert.ok(out>100&&incoming<100);
});
test('wheel line-mode and pixel-mode are comparable',()=>{
  assert.ok(Math.abs(wheelZoomDistance(100,3,1,.015)-
    wheelZoomDistance(100,120,0,.015))<1e-9);
});
test('wheel zoom ignores zero delta and guards bad values',()=>{
  assert.equal(wheelZoomDistance(100,0,0,.015),100);
  assert.throws(()=>wheelZoomDistance(0,100,0,.015),/Invalid/);
  assert.throws(()=>wheelZoomDistance(100,Infinity,0,.015),/Invalid/);
});
test('small fit retains existing clipping capability',()=>{
  const fit=fitCameraToNodes([box([0,0,0],[1,1,1])],params);
  assert.ok(fit.distance>2);
  assert.ok(fit.farClip>=params.farClip);
  assert.ok(fit.nearest>fit.nearClip);
});
test('wide canonical projection expands far clipping',()=>{
  const fit=fitCameraToNodes([
    box([-1000,0,0],[10,10,10]),box([1000,0,0],[10,10,10]),
  ],params);
  assert.ok(fit.farClip>1000);
  assert.ok(fit.farthest<fit.farClip);
  assert.ok(fit.nearest>fit.nearClip);
});
test('tall scene fits with a portrait viewport',()=>{
  const fit=fitCameraToNodes(
    [box([0,0,0],[100,200,50])],{...params,aspect:.7});
  assert.ok(fit.distance>400);
  assert.ok(fit.nearest>fit.nearClip);
});
test('fit retains orbit viewing direction',()=>{
  const fit=fitCameraToNodes([box([100,50,-60],[10,20,30])],params);
  const before=params.position.map((x,i)=>x-params.reference[i]);
  const after=fit.position.map((x,i)=>x-fit.reference[i]);
  const norm=v=>v.map(x=>x/Math.hypot(...v));
  assert.ok(norm(before).every((x,i)=>Math.abs(x-norm(after)[i])<1e-9));
});
test('empty and invalid scene bounds do not produce a broken camera',()=>{
  assert.equal(fitCameraToNodes([],params),null);
  assert.throws(()=>fitCameraToNodes([
    box([Infinity,0,0],[1,1,1]),
  ],params),/invalid world-space/);
  assert.throws(()=>fitCameraToNodes([
    box([0,0,0],[1,1,1]),
  ],{...params,aspect:0}),/Invalid camera framing/);
});
