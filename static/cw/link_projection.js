// CW Link projection: pure, read-only canonical reference resolution.
// Property identity is owner-local. Never infer missing endpoints by labels,
// visual proximity, or global searches for bare Property ids.

function entityIndex(document) {
  if (!document || !Array.isArray(document.entities)) throw new Error('CW entities required');
  const byEntity = new Map();
  for (const entity of document.entities) {
    if (!entity || typeof entity.id !== 'string' || byEntity.has(entity.id)) {
      throw new Error('CW Link index requires unique Entity ids');
    }
    const properties = new Map();
    for (const prop of entity.properties ?? []) {
      if (!prop || typeof prop.id !== 'string' || properties.has(prop.id)) {
        throw new Error(`Duplicate/invalid local Property in ${entity.id}`);
      }
      properties.set(prop.id, prop);
    }
    byEntity.set(entity.id, { entity, properties });
  }
  return byEntity;
}

function resolve(index, ownerRef, raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)
      && typeof raw.entity_ref === 'string') {
    const owner = index.get(raw.entity_ref);
    if (!owner) return { status: 'unresolved', input: raw, reason: 'missing_entity' };
    if (raw.property_ref == null) {
      return { status: 'resolved', type: 'main', entity_ref: raw.entity_ref };
    }
    if (typeof raw.property_ref !== 'string' || !owner.properties.has(raw.property_ref)) {
      return { status: 'unresolved', input: raw, reason: 'missing_property' };
    }
    return {
      status: 'resolved', type: 'prop',
      entity_ref: raw.entity_ref, property_ref: raw.property_ref,
    };
  }
  if (typeof raw === 'string' && raw) {
    const local = index.get(ownerRef)?.properties.has(raw) ?? false;
    const global = index.has(raw);
    if (local && global) {
      return { status: 'unresolved', input: raw, reason: 'ambiguous_local_vs_global' };
    }
    if (local) return {
      status: 'resolved', type: 'prop', entity_ref: ownerRef, property_ref: raw,
    };
    if (global) return { status: 'resolved', type: 'main', entity_ref: raw };
  }
  return { status: 'unresolved', input: raw, reason: 'unresolved_explicit_reference' };
}

export function inspectCanonicalLinks(document) {
  const index = entityIndex(document);
  const links = [];
  for (const { entity, properties } of index.values()) {
    for (const property of properties.values()) {
      if (property.property_type_ref !== 'link') continue;
      const v = property.value ?? {};
      // parent_ref and child_ref are the structured endpoint slots of the
      // pinned link contract. Their direction is NOT used to infer ownership.
      const from = resolve(index, entity.id, v.parent_ref);
      const to = resolve(index, entity.id, v.child_ref);
      const link = {
        owner_entity_ref: entity.id, property_ref: property.id,
        link_type_ref: v.link_type_ref ?? null, ruleset_ref: property.ruleset_ref,
        status: from.status === 'resolved' && to.status === 'resolved'
          ? 'resolved' : 'unresolved',
        from, to,
      };
      links.push(link);
    }
  }
  return links;
}

export function visibleCanonicalLinks(links, visibleEntityRefs, allowedTypes = null) {
  const visible = new Set(visibleEntityRefs);
  const allowed = allowedTypes == null ? null : new Set(allowedTypes);
  return links.filter(link => link.status === 'resolved'
    && visible.has(link.from.entity_ref) && visible.has(link.to.entity_ref)
    && (allowed === null || allowed.has(link.link_type_ref)));
}

export function canonicalPropertyAddress(ownerEntityRef, localPropertyId) {
  if (typeof ownerEntityRef !== 'string' || !ownerEntityRef
      || typeof localPropertyId !== 'string' || !localPropertyId) {
    throw new Error('Canonical Property address requires owner Entity and local Property');
  }
  return { entity_ref: ownerEntityRef, property_ref: localPropertyId };
}
