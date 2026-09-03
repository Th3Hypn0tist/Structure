// Runtime/view-only execution touch state for observed/canonical Function surfaces.
// Touch means semantic execution/activity reaches a function through an Event,
// call, data/control-flow or equivalent runtime trace. It is not hover/selection.
import { state } from './structure_runtime.js';
import { StructureRenderBatch } from './structure_render_batch.js';

const manualCounts = new Map();
const scopedRefs = new Map();

function normalizeRef(ref) {
  if (typeof ref !== 'string' || !ref) throw new Error('Function touch ref must be a non-empty string');
  return ref;
}

function normalizeScope(scope) {
  if (typeof scope !== 'string' || !scope) throw new Error('Function touch scope must be a non-empty string');
  return scope;
}

function effectiveRefs() {
  const refs = new Set();
  for (const [ref, count] of manualCounts) if (count > 0) refs.add(ref);
  for (const values of scopedRefs.values()) for (const ref of values) refs.add(ref);
  return refs;
}

function sync(reason) {
  const next = effectiveRefs();
  let changed = next.size !== state.functionTouchRefs.size;
  if (!changed) for (const ref of next) if (!state.functionTouchRefs.has(ref)) { changed = true; break; }
  if (!changed) return new Set(state.functionTouchRefs);
  state.functionTouchRefs.clear();
  for (const ref of next) state.functionTouchRefs.add(ref);
  StructureRenderBatch.invalidate(reason);
  return new Set(state.functionTouchRefs);
}

function active(ref) {
  return state.functionTouchRefs.has(normalizeRef(ref));
}

function begin(ref) {
  const value = normalizeRef(ref);
  manualCounts.set(value, (manualCounts.get(value) || 0) + 1);
  sync(`function_touch_begin:${value}`);
  return value;
}

function end(ref) {
  const value = normalizeRef(ref);
  const count = manualCounts.get(value) || 0;
  if (count <= 1) manualCounts.delete(value);
  else manualCounts.set(value, count - 1);
  sync(`function_touch_end:${value}`);
  return value;
}

function setScope(scope, refs) {
  const key = normalizeScope(scope);
  const next = new Set([...refs].map(normalizeRef));
  if (next.size) scopedRefs.set(key, next);
  else scopedRefs.delete(key);
  return sync(`function_touch_scope:${key}`);
}

function clearScope(scope) {
  const key = normalizeScope(scope);
  if (!scopedRefs.delete(key)) return new Set(state.functionTouchRefs);
  return sync(`function_touch_scope_clear:${key}`);
}

function replace(refs) {
  manualCounts.clear();
  scopedRefs.clear();
  const next = new Set([...refs].map(normalizeRef));
  if (next.size) scopedRefs.set('replace', next);
  return sync('function_touch_replace');
}

function clear() {
  if (!manualCounts.size && !scopedRefs.size && !state.functionTouchRefs.size) return;
  manualCounts.clear();
  scopedRefs.clear();
  state.functionTouchRefs.clear();
  StructureRenderBatch.invalidate('function_touch_clear');
}

function nodeTouched(functionSurfaces) {
  return (functionSurfaces || []).some(surface => typeof surface?.function_ref === 'string' && state.functionTouchRefs.has(surface.function_ref));
}

export const FunctionTouchRuntime = Object.freeze({
  active, begin, end, setScope, clearScope, replace, clear, nodeTouched,
  activeRefs: () => new Set(state.functionTouchRefs),
  manualCount: ref => manualCounts.get(normalizeRef(ref)) || 0,
});
