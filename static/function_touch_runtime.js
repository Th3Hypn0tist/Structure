// Runtime/view-only execution touch state for canonical Function surfaces.
// Keys are transient owner-scoped browser keys, never canonical Property identities.
import { state } from './structure_runtime.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { propertyRuntimeKey } from './cw_runtime_keys.js';

const manualCounts = new Map();
const scopedKeys = new Map();

function normalizeKey(key) {
  if (typeof key !== 'string' || !key) throw new Error('Function touch key must be a non-empty string');
  return key;
}
function normalizeScope(scope) {
  if (typeof scope !== 'string' || !scope) throw new Error('Function touch scope must be a non-empty string');
  return scope;
}
function keyFor(ownerEntityRef, functionPropertyId) {
  return propertyRuntimeKey(ownerEntityRef, functionPropertyId);
}
function effectiveKeys() {
  const keys = new Set();
  for (const [key, count] of manualCounts) if (count > 0) keys.add(key);
  for (const values of scopedKeys.values()) for (const key of values) keys.add(key);
  return keys;
}
function sync(reason) {
  const next = effectiveKeys();
  let changed = next.size !== state.functionTouchRefs.size;
  if (!changed) for (const key of next) if (!state.functionTouchRefs.has(key)) { changed = true; break; }
  if (!changed) return new Set(state.functionTouchRefs);
  state.functionTouchRefs.clear();
  for (const key of next) state.functionTouchRefs.add(key);
  StructureRenderBatch.invalidate(reason);
  return new Set(state.functionTouchRefs);
}
function active(key) { return state.functionTouchRefs.has(normalizeKey(key)); }
function begin(key) {
  const value = normalizeKey(key);
  manualCounts.set(value, (manualCounts.get(value) || 0) + 1);
  sync(`function_touch_begin:${value}`);
  return value;
}
function end(key) {
  const value = normalizeKey(key);
  const count = manualCounts.get(value) || 0;
  if (count <= 1) manualCounts.delete(value);
  else manualCounts.set(value, count - 1);
  sync(`function_touch_end:${value}`);
  return value;
}
function setScope(scope, keys) {
  const scopeKey = normalizeScope(scope);
  const next = new Set([...keys].map(normalizeKey));
  if (next.size) scopedKeys.set(scopeKey, next);
  else scopedKeys.delete(scopeKey);
  return sync(`function_touch_scope:${scopeKey}`);
}
function clearScope(scope) {
  const key = normalizeScope(scope);
  if (!scopedKeys.delete(key)) return new Set(state.functionTouchRefs);
  return sync(`function_touch_scope_clear:${key}`);
}
function replace(keys) {
  manualCounts.clear();
  scopedKeys.clear();
  const next = new Set([...keys].map(normalizeKey));
  if (next.size) scopedKeys.set('replace', next);
  return sync('function_touch_replace');
}
function clear() {
  if (!manualCounts.size && !scopedKeys.size && !state.functionTouchRefs.size) return;
  manualCounts.clear();
  scopedKeys.clear();
  state.functionTouchRefs.clear();
  StructureRenderBatch.invalidate('function_touch_clear');
}
function nodeTouched(ownerEntityRef, functionSurfaces) {
  return (functionSurfaces || []).some(surface =>
    typeof surface?.function_property_id === 'string'
    && state.functionTouchRefs.has(keyFor(ownerEntityRef, surface.function_property_id))
  );
}

export const FunctionTouchRuntime = Object.freeze({
  active, begin, end, setScope, clearScope, replace, clear, nodeTouched, keyFor,
  activeKeys: () => new Set(state.functionTouchRefs),
  manualCount: key => manualCounts.get(normalizeKey(key)) || 0,
});
