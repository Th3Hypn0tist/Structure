import { test } from 'node:test';
import assert from 'node:assert/strict';
import {modelClosureView} from '../../static/cw/model_projection.js';

test('ABS-less CW Model stays navigable using only existing canonical Entity ids',()=>{
  const original={entities:Array.from({length:55},(_,i)=>({
    id:`#FILE:flow:${String(i).padStart(2,'0')}`,name:`Step ${i}`,
    entity_type_ref:'FILE',properties:[],
  }))};
  const before=structuredClone(original);
  const focus=original.entities[0].id;
  const first=modelClosureView(original,focus,0,48);
  assert.equal(first.source,'canonical_model_closure');
  assert.equal(first.pages,2);
  assert.equal(first.total_members,54);
  assert.equal(first.refs[0],focus);
  assert.equal(first.refs.length,49);
  const second=modelClosureView(original,focus,1,48);
  assert.equal(second.refs.length,7);
  assert.equal(second.refs[0],focus);
  assert.deepEqual(original,before);
});
test('model closure rejects missing and duplicate identifiers rather than fabricating Entities',()=>{
  assert.throws(()=>modelClosureView({entities:[{id:'A'},{id:'A'}]},'A'),/unique/);
  assert.throws(()=>modelClosureView({entities:[{id:'A'}]},'not-declared'),/canonical Entity/);
});
