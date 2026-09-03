// Resolve observed code execution/activity evidence to Function surface refs.
// Event fire, callable invocation and data/control-flow reach are execution
// touches. Pointer hover and selection are not inputs here.
import { FunctionTouchRuntime } from './function_touch_runtime.js';

function codeNodes(model) {
  return Array.isArray(model?.nodes)
    ? model.nodes.filter(node => node?.source_kind === 'code_file')
    : [];
}

function functionName(value) {
  const parts = String(value || '').replace(/\(\)$/, '').split('.');
  return parts[parts.length - 1] || '';
}

function functionSurfaces(node) {
  return Array.isArray(node?.function_surfaces)
    ? node.function_surfaces.filter(surface => typeof surface?.function_ref === 'string')
    : [];
}

function resolve(model, touch) {
  if (!touch || typeof touch !== 'object') throw new Error('code execution touch must be an object');
  if (typeof touch.function_ref === 'string' && touch.function_ref) return [touch.function_ref];

  if (typeof touch.event_id === 'string' && touch.event_id) {
    for (const node of codeNodes(model)) {
      for (const event of node.event_surfaces || []) {
        if (event?.event_id === touch.event_id && typeof event.function_ref === 'string') return [event.function_ref];
      }
    }
    return [];
  }

  const entityRef = touch.target_entity_ref || touch.entity_ref || null;
  const interfaceName = touch.target_interface || touch.interface || touch.function || null;
  if (typeof entityRef !== 'string' || !entityRef || typeof interfaceName !== 'string' || !interfaceName) return [];

  const expected = functionName(interfaceName);
  const node = codeNodes(model).find(item =>
    item.canonical_ref === entityRef || item.observed_entity_ref === entityRef || item.entity_id === entityRef
  );
  if (!node) return [];
  return functionSurfaces(node)
    .filter(surface => functionName(surface.label) === expected)
    .map(surface => surface.function_ref);
}

function begin(model, touch) {
  const refs = resolve(model, touch);
  for (const ref of refs) FunctionTouchRuntime.begin(ref);
  return refs;
}

function end(model, touch) {
  const refs = resolve(model, touch);
  for (const ref of refs) FunctionTouchRuntime.end(ref);
  return refs;
}

export const CodeExecutionTouch = Object.freeze({ resolve, begin, end });
