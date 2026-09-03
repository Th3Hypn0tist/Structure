// Runtime/view-only execution touch state for observed/canonical Function surfaces.
// Touch means semantic execution/activity reaches a function through an Event,
// call, data/control-flow or equivalent runtime trace. It is not hover/selection.
import { state } from './structure_runtime.js';
import { StructureRenderBatch } from './structure_render_batch.js';

function normalizeRef(ref) {
  if (typeof ref !== 'string' || !ref) throw new Error('Function touch ref must be a non-empty string');
  return ref;
}

function active(ref) {
  return state.functionTouchRefs.has(normalizeRef(ref));
}

function begin(ref) {
  const value = normalizeRef(ref);
  const changed = !state.functionTouchRefs.has(value);
  state.functionTouchRefs.add(value);
  if (changed) StructureRenderBatch.invalidate(`function_touch_begin:${value}`);
  return value;
}

function end(ref) {
  const value = normalizeRef(ref);
  const changed = state.functionTouchRefs.delete(value);
  if (changed) StructureRenderBatch.invalidate(`function_touch_end:${value}`);
  return value;
}

function replace(refs) {
  const next = new Set([...refs].map(normalizeRef));
  let changed = next.size !== state.functionTouchRefs.size;
  if (!changed) for (const ref of next) if (!state.functionTouchRefs.has(ref)) { changed = true; break; }
  state.functionTouchRefs.clear();
  for (const ref of next) state.functionTouchRefs.add(ref);
  if (changed) StructureRenderBatch.invalidate('function_touch_replace');
  return new Set(state.functionTouchRefs);
}

function clear() {
  if (!state.functionTouchRefs.size) return;
  state.functionTouchRefs.clear();
  StructureRenderBatch.invalidate('function_touch_clear');
}

function nodeTouched(functionSurfaces) {
  return (functionSurfaces || []).some(surface => typeof surface?.function_ref === 'string' && state.functionTouchRefs.has(surface.function_ref));
}

export const FunctionTouchRuntime = Object.freeze({ active, begin, end, replace, clear, nodeTouched });
