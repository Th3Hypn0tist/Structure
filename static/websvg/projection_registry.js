// Projection grammars are data/modules. Editor core remains projection-neutral.

const registry = new Map();
const plugins = new Map();

function validate(descriptor) {
  if (!descriptor || typeof descriptor !== 'object') throw new Error('projection descriptor must be an object');
  if (typeof descriptor.id !== 'string' || !descriptor.id) throw new Error('projection descriptor requires id');
  if (typeof descriptor.seed !== 'function') throw new Error(`projection ${descriptor.id} requires seed(document, projection)`);
  const hasItems = descriptor.item_types && typeof descriptor.item_types === 'object';
  const hasBoxes = descriptor.box_types && typeof descriptor.box_types === 'object';
  if (!hasItems && !hasBoxes) throw new Error(`projection ${descriptor.id} requires item_types and/or box_types`);
  return descriptor;
}

function register(descriptor) {
  const projection = validate(descriptor);
  if (registry.has(projection.id)) {
    throw new Error(`projection already registered: ${projection.id}`);
  }
  registry.set(projection.id, Object.freeze(projection));
  plugins.set(projection.id, Object.freeze({ projection: registry.get(projection.id) }));
  return projection;
}

function registerPlugin(plugin) {
  if (!plugin || typeof plugin !== 'object') throw new Error('projection plugin must be an object');
  const projection = validate(plugin.projection);
  if (registry.has(projection.id)) {
    throw new Error(`projection already registered: ${projection.id}`);
  }
  const frozenProjection = Object.freeze(projection);
  const frozenPlugin = Object.freeze({
    projection: frozenProjection,
    ...(plugin.editor ? { editor: Object.freeze(plugin.editor) } : {}),
    ...(plugin.runtime ? { runtime: Object.freeze(plugin.runtime) } : {}),
    ...(plugin.style ? { style: plugin.style } : {}),
  });
  registry.set(projection.id, frozenProjection);
  plugins.set(projection.id, frozenPlugin);
  return frozenPlugin;
}


function get(id) {
  const projection = registry.get(id);
  if (!projection) throw new Error(`projection not registered: ${id}`);
  return projection;
}

function list() {
  return [...registry.values()];
}

function plugin(id) {
  const value = plugins.get(id);
  if (!value) throw new Error(`projection not registered: ${id}`);
  return value;
}

function capability(id, name) {
  if (!id || !name) return null;
  return plugin(id)?.[name] ?? null;
}

export const ProjectionRegistry = Object.freeze({
  register,
  registerPlugin,
  get,
  list,
  plugin,
  capability,
});
