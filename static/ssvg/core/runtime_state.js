// Noncanonical mutable Structure simulation state.
//
// Canonical Schema Properties define variable identity and type.
// Mutable VALUE slots live here, keyed by the exact owner-scoped Property
// address. This store may be persisted with a workspace for reproducibility,
// but it never becomes canonical CW truth.

function ensure(document) {
  if (!document.runtime_values || typeof document.runtime_values !== 'object' || Array.isArray(document.runtime_values)) {
    document.runtime_values = {};
  }
  return document.runtime_values;
}

function key(entityRef, propertyRef) {
  if (typeof entityRef !== 'string' || !entityRef) throw new Error('runtime VALUE entity_ref must be non-empty');
  if (typeof propertyRef !== 'string' || !propertyRef) throw new Error('runtime VALUE property_ref must be non-empty');
  return JSON.stringify([entityRef, propertyRef]);
}

function parseKey(value) {
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    if (typeof parsed[0] !== 'string' || !parsed[0] || typeof parsed[1] !== 'string' || !parsed[1]) return null;
    return { entity_ref: parsed[0], property_ref: parsed[1] };
  } catch {
    return null;
  }
}

function has(document, entityRef, propertyRef) {
  return Object.prototype.hasOwnProperty.call(ensure(document), key(entityRef, propertyRef));
}

function get(document, entityRef, propertyRef) {
  const values = ensure(document);
  const address = key(entityRef, propertyRef);
  return Object.prototype.hasOwnProperty.call(values, address)
    ? structuredClone(values[address])
    : undefined;
}

function set(document, entityRef, propertyRef, value) {
  ensure(document)[key(entityRef, propertyRef)] = structuredClone(value);
  return value;
}

function remove(document, entityRef, propertyRef) {
  const values = ensure(document);
  const address = key(entityRef, propertyRef);
  const existed = Object.prototype.hasOwnProperty.call(values, address);
  if (existed) delete values[address];
  return existed;
}

function migrate(document, entityRef, oldPropertyRef, newPropertyRef) {
  const values = ensure(document);
  const oldKey = key(entityRef, oldPropertyRef);
  const newKey = key(entityRef, newPropertyRef);
  if (oldKey === newKey || !Object.prototype.hasOwnProperty.call(values, oldKey)) return false;
  if (Object.prototype.hasOwnProperty.call(values, newKey)) {
    throw new Error(`runtime VALUE target already exists: ${entityRef}/${newPropertyRef}`);
  }
  values[newKey] = values[oldKey];
  delete values[oldKey];
  return true;
}

function subsetForEntities(document, entityRefs) {
  const allowed = entityRefs instanceof Set ? entityRefs : new Set(entityRefs ?? []);
  const result = {};
  for (const [address, value] of Object.entries(ensure(document))) {
    const parsed = parseKey(address);
    if (!parsed || !allowed.has(parsed.entity_ref)) continue;
    result[address] = structuredClone(value);
  }
  return result;
}

function merge(target, source) {
  const targetValues = ensure(target);
  for (const [address, value] of Object.entries(ensure(source))) {
    if (
      Object.prototype.hasOwnProperty.call(targetValues, address)
      && JSON.stringify(targetValues[address]) !== JSON.stringify(value)
    ) {
      throw new Error(`conflicting runtime VALUE across Parents: ${address}`);
    }
    targetValues[address] = structuredClone(value);
  }
  return targetValues;
}

export const RuntimeState = Object.freeze({
  ensure,
  key,
  parseKey,
  has,
  get,
  set,
  remove,
  migrate,
  subsetForEntities,
  merge,
});
