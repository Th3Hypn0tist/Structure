// Projection grammars are data/modules. Editor core remains projection-neutral.

const registry = new Map();
const aliases = new Map();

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
  if (registry.has(projection.id) || aliases.has(projection.id)) {
    throw new Error(`projection already registered: ${projection.id}`);
  }
  registry.set(projection.id, Object.freeze(projection));
  return projection;
}

function registerAlias(alias, canonicalId) {
  if (typeof alias !== 'string' || !alias) throw new Error('projection alias requires id');
  if (typeof canonicalId !== 'string' || !canonicalId) throw new Error('projection alias requires canonical id');
  if (!registry.has(canonicalId)) throw new Error(`projection alias target not registered: ${canonicalId}`);
  if (registry.has(alias) || aliases.has(alias)) throw new Error(`projection already registered: ${alias}`);
  aliases.set(alias, canonicalId);
  return canonicalId;
}

function get(id) {
  const canonicalId = aliases.get(id) ?? id;
  const projection = registry.get(canonicalId);
  if (!projection) throw new Error(`projection not registered: ${id}`);
  return projection;
}

function list() {
  return [...registry.values()];
}

export const ProjectionRegistry = Object.freeze({ register, registerAlias, get, list });
