// Transient keys for browser maps. These are NOT canonical CW identities.
// Entity.id is canonical; Property.id is local to its owning Entity.
function propertyRuntimeKey(ownerEntityRef, propertyId) {
  if (typeof ownerEntityRef !== 'string' || !ownerEntityRef) throw new Error('Property runtime key requires owner Entity ref');
  if (typeof propertyId !== 'string' || !propertyId) throw new Error('Property runtime key requires local Property id');
  return JSON.stringify(['property', ownerEntityRef, propertyId]);
}

function entityRuntimeKey(entityRef) {
  if (typeof entityRef !== 'string' || !entityRef) throw new Error('Entity runtime key requires Entity ref');
  return JSON.stringify(['entity', entityRef]);
}

function endpointRuntimeKey(endpoint) {
  if (!endpoint || typeof endpoint !== 'object') throw new Error('CW endpoint record required');
  if (endpoint.kind === 'entity') return entityRuntimeKey(endpoint.entity_ref);
  if (endpoint.kind === 'property') return propertyRuntimeKey(endpoint.entity_ref, endpoint.property_id);
  throw new Error(`unsupported CW endpoint kind: ${endpoint.kind}`);
}

function relationRuntimeKey(record) {
  return propertyRuntimeKey(record?.property_owner_entity_ref, record?.property_id);
}

export { propertyRuntimeKey, entityRuntimeKey, endpointRuntimeKey, relationRuntimeKey };
