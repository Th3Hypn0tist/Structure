import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isStructureTree,projectionDimensionality,
  requireProjectionDimensionality,webSvgTopology,
} from '../../static/cw/projection_render_policy.js';

test('StructureTree always projects in 3D',()=>{
  assert.equal(isStructureTree('structure_tree'),true);
  assert.equal(projectionDimensionality('structure_tree','2d'),'3d');
  assert.equal(projectionDimensionality('structure_tree','3d'),'3d');
});
test('operator cannot set 2D on StructureTree',()=>{
  assert.throws(
    ()=>requireProjectionDimensionality('structure_tree','2d'),
    /3D-only/);
  assert.equal(requireProjectionDimensionality('structure_tree','3d'),'3d');
});
test('non-Tree topologies retain explicit dimensionality',()=>{
  for(const topology of ['all_entities','link:requires','link:event_cause']){
    assert.equal(projectionDimensionality(topology,'2d'),'2d');
    assert.equal(requireProjectionDimensionality(topology,'2d'),'2d');
    assert.equal(projectionDimensionality(topology,'3d'),'3d');
  }
});
test('legacy WebSVG Tree state is remapped before expensive 2D layout',()=>{
  assert.equal(webSvgTopology('structure_tree',{hasMembers:true}),'members');
  assert.equal(webSvgTopology('structure_tree',{hasMembers:false}),'model');
});
test('WebSVG remains available for other topologies',()=>{
  for(const topology of ['model','members','members:#ABS:ROOT','link:depends']){
    assert.equal(webSvgTopology(topology),topology);
  }
});
test('unknown dimension fails closed instead of assuming planar',()=>{
  assert.throws(()=>projectionDimensionality('structure_tree','flat'),/2d or 3d/);
  assert.throws(()=>projectionDimensionality('all_entities',undefined),/2d or 3d/);
});
