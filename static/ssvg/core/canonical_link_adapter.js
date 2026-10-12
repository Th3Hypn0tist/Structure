// Canonical CW Link adapter for the 2D editor.
//
// CW owns semantic relation truth. document.links is a rebuildable editor/render
// index plus projection attachment state. Canonical Link endpoints are exact
// Entity identities or owner-scoped Property addresses {entity_ref, property_ref}.
// Projection representations never promote a Property endpoint into a surrogate Entity.

import { SsvgModel } from './model.js';

function clone(value) {
  return structuredClone(value);
}

function ensureWorkingSet(document) {
  if (!document.cw || typeof document.cw !== 'object') document.cw = { entities: [] };
  if (!Array.isArray(document.cw.entities)) document.cw.entities = [];
  if (!document.link_projection_state || typeof document.link_projection_state !== 'object') {
    document.link_projection_state = {};
  }
  return document.cw;
}

function canonicalEntity(document, entityRef) {
  if (!entityRef) return null;
  ensureWorkingSet(document);
  return document.cw.entities.find(entity => entity.id === entityRef) ?? null;
}

function propertyAddress(ownerRef, propertyRef) {
  if (!ownerRef || !propertyRef) return null;
  return { entity_ref: ownerRef, property_ref: propertyRef };
}

function isPropertyAddress(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && !Array.isArray(value)
    && typeof value.entity_ref === 'string'
    && value.entity_ref
    && typeof value.property_ref === 'string'
    && value.property_ref
  );
}

function endpointEntityRef(value) {
  if (typeof value === 'string' && value) return value;
  if (isPropertyAddress(value)) return value.entity_ref;
  return null;
}

function normalizeEndpointRef(value) {
  if (typeof value === 'string' && value) return value;
  if (isPropertyAddress(value)) return propertyAddress(value.entity_ref, value.property_ref);
  throw new Error('canonical Link endpoint must be Entity.id or {entity_ref, property_ref}');
}

function endpointEquals(left, right) {
  if (typeof left === 'string' || typeof right === 'string') return left === right;
  return isPropertyAddress(left)
    && isPropertyAddress(right)
    && left.entity_ref === right.entity_ref
    && left.property_ref === right.property_ref;
}

function ensureEndpointEntity(document, record) {
  if (!record?.id) throw new Error('canonical Link endpoint requires an editor record');
  ensureWorkingSet(document);

  // A Property representation points at its real owning Entity. Never create a
  // surrogate Entity whose identity is the row/field/port primitive.
  if (record.property_ref) {
    if (!record.entity_ref) throw new Error(`Property endpoint ${record.id} requires entity_ref`);
    const owner = canonicalEntity(document, record.entity_ref);
    if (!owner) throw new Error(`Property endpoint owner does not resolve: ${record.entity_ref}`);
    if (!Array.isArray(owner.properties)) owner.properties = [];
    return owner;
  }

  if (!record.entity_ref) record.entity_ref = record.id;
  let entity = canonicalEntity(document, record.entity_ref);
  if (!entity) {
    entity = {
      id: record.entity_ref,
      name: record.label ?? record.entity_ref,
      entity_type_ref: record.data?.entity_type_ref ?? 'generic',
      status: 'unlocked',
      properties: [],
      metadata: { structure_editor_stub: true },
    };
    document.cw.entities.push(entity);
  }
  if (!Array.isArray(entity.properties)) entity.properties = [];
  return entity;
}

function propertyAt(document, ownerRef, propertyRef) {
  const owner = canonicalEntity(document, ownerRef);
  const property = owner?.properties?.find(candidate => candidate.id === propertyRef) ?? null;
  return property ? { owner, property } : null;
}

function endpointForRecord(document, record) {
  const owner = ensureEndpointEntity(document, record);
  if (!record.property_ref) {
    return { kind: 'Entity', owner, entity: owner, ref: owner.id };
  }

  const found = propertyAt(document, owner.id, record.property_ref);
  if (!found) {
    throw new Error(`Property endpoint does not resolve: ${owner.id}/${record.property_ref}`);
  }
  return {
    kind: 'Property',
    owner,
    property: found.property,
    ref: propertyAddress(owner.id, found.property.id),
  };
}

function recordEndpointRef(record) {
  if (!record?.entity_ref) return null;
  if (record.property_ref) return propertyAddress(record.entity_ref, record.property_ref);
  return record.entity_ref;
}

function canonicalLinksBetween(document, sourceRef, targetRef, linkTypeRef) {
  const source = normalizeEndpointRef(sourceRef);
  const target = normalizeEndpointRef(targetRef);
  const result = [];
  for (const owner of document.cw?.entities ?? []) {
    for (const property of owner.properties ?? []) {
      if (
        property.property_type_ref !== 'link'
        || property.value?.link_type_ref !== linkTypeRef
        || !endpointEquals(property.value?.parent_ref, source)
        || !endpointEquals(property.value?.child_ref, target)
      ) continue;
      result.push({
        address: propertyAddress(owner.id, property.id),
        owner,
        property,
      });
    }
  }
  return result;
}

function addressKey(ownerRef, propertyRef) {
  return JSON.stringify([ownerRef, propertyRef]);
}

function stateKey(ownerRef, propertyRef, projectionRef = null) {
  return JSON.stringify([ownerRef, propertyRef, projectionRef ?? null]);
}

function parseStateKey(key) {
  try {
    const parsed = JSON.parse(key);
    if (!Array.isArray(parsed) || parsed.length < 2) return null;
    return {
      owner_ref: parsed[0],
      property_ref: parsed[1],
      projection_ref: parsed.length >= 3 ? parsed[2] : null,
    };
  } catch {
    return null;
  }
}

function linkAddress(link) {
  return propertyAddress(link?.canonical_owner_ref, link?.canonical_property_ref);
}

function nextLinkId(document, ownerRef = null) {
  const owner = ownerRef ? canonicalEntity(document, ownerRef) : null;
  const used = new Set(
    owner
      ? (owner.properties ?? []).map(property => property.id)
      : (document.cw?.entities ?? []).flatMap(entity => (entity.properties ?? []).map(property => property.id)),
  );
  let sequence = 1;
  while (used.has(`link_${String(sequence).padStart(4, '0')}`)) sequence += 1;
  return `link_${String(sequence).padStart(4, '0')}`;
}

function runtimeId(ownerRef, propertyRef, projectionRef = null) {
  const projection = projectionRef == null ? 'global' : projectionRef;
  return `cwlink:${encodeURIComponent(ownerRef)}:${encodeURIComponent(propertyRef)}:${encodeURIComponent(projection)}`;
}

function projectionState(document, ownerRef, propertyRef, projectionRef = null, create = false) {
  ensureWorkingSet(document);
  const key = stateKey(ownerRef, propertyRef, projectionRef);
  if (!document.link_projection_state[key] && create) document.link_projection_state[key] = {};
  return document.link_projection_state[key] ?? null;
}

function projectionStatesForAddress(document, ownerRef, propertyRef) {
  ensureWorkingSet(document);
  const result = [];
  for (const [key, state] of Object.entries(document.link_projection_state)) {
    const parsed = parseStateKey(key);
    if (!parsed) continue;
    if (parsed.owner_ref !== ownerRef || parsed.property_ref !== propertyRef) continue;
    result.push({ key, projection_ref: parsed.projection_ref, state });
  }
  return result;
}

function writeProjectionState(document, ownerRef, propertyRef, projectionRef, patch = {}) {
  const state = projectionState(document, ownerRef, propertyRef, projectionRef, true);
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) state[key] = clone(value);
  }
  state.projection_ref = projectionRef ?? null;
  return state;
}

function recordMatchesEndpoint(record, endpointRef) {
  if (typeof endpointRef === 'string') {
    return record?.entity_ref === endpointRef && !record?.property_ref;
  }
  return isPropertyAddress(endpointRef)
    && record?.entity_ref === endpointRef.entity_ref
    && record?.property_ref === endpointRef.property_ref;
}

function runtimeRecordForEndpoint(document, endpointRef, preferredRecordRef = null, projectionRef = undefined) {
  const normalized = normalizeEndpointRef(endpointRef);
  let records = [...(document.boxes ?? []), ...(document.items ?? [])]
    .filter(record => recordMatchesEndpoint(record, normalized));

  if (preferredRecordRef) {
    const exact = records.find(record => record.id === preferredRecordRef);
    if (exact) return exact;
  }

  if (projectionRef !== undefined) {
    const inProjection = records.filter(record => record.projection_ref === projectionRef);
    if (inProjection.length === 1) return inProjection[0];
    records = inProjection;
  }
  return records.length === 1 ? records[0] : null;
}

function materializeLink(document, ownerRef, property, state = null, preferred = {}) {
  const value = property?.value ?? {};
  const projectionRef = state?.projection_ref ?? preferred.projection_ref ?? null;
  let parentRef;
  let childRef;
  try {
    parentRef = normalizeEndpointRef(value.parent_ref);
    childRef = normalizeEndpointRef(value.child_ref);
  } catch {
    return null;
  }

  const source = runtimeRecordForEndpoint(
    document,
    parentRef,
    state?.source_record_ref ?? preferred.source_ref,
    projectionRef,
  );
  const target = runtimeRecordForEndpoint(
    document,
    childRef,
    state?.target_record_ref ?? preferred.target_ref,
    projectionRef,
  );
  if (!source || !target) return null;

  return {
    id: state?.runtime_id ?? preferred.id ?? runtimeId(ownerRef, property.id, projectionRef),
    kind: 'link',
    projection_ref: projectionRef,
    source_ref: source.id,
    target_ref: target.id,
    link_type: value.link_type_ref ?? 'relation',
    label: value.properties?.label ?? preferred.label ?? '',
    source_anchor: state?.source_anchor ?? preferred.source_anchor ?? null,
    target_anchor: state?.target_anchor ?? preferred.target_anchor ?? null,
    order: Number(state?.order ?? preferred.order ?? 0),
    canonical_owner_ref: ownerRef,
    canonical_property_ref: property.id,
  };
}

function createCanonical(document, {
  source_record,
  target_record,
  link_type = 'relation',
  label = '',
  ruleset_ref = 'RULESET_LINK',
  owner_ref = null,
  property_ref = null,
} = {}) {
  ensureWorkingSet(document);
  const sourceEndpoint = endpointForRecord(document, source_record);
  const targetEndpoint = endpointForRecord(document, target_record);
  const owner = owner_ref ? canonicalEntity(document, owner_ref) : sourceEndpoint.owner;
  if (!owner) throw new Error(`canonical Link owner does not resolve: ${owner_ref}`);
  if (!Array.isArray(owner.properties)) owner.properties = [];

  const propertyId = property_ref ?? nextLinkId(document, owner.id);
  if (owner.properties.some(property => property.id === propertyId)) {
    throw new Error(`duplicate canonical Property id in ${owner.id}: ${propertyId}`);
  }

  const property = {
    id: propertyId,
    property_type_ref: 'link',
    ruleset_ref,
    status: 'unlocked',
    value: {
      link_type_ref: link_type,
      parent_ref: clone(sourceEndpoint.ref),
      child_ref: clone(targetEndpoint.ref),
      properties: label ? { label } : {},
    },
  };
  owner.properties.push(property);
  return {
    address: propertyAddress(owner.id, property.id),
    owner,
    property,
    source_endpoint: sourceEndpoint,
    target_endpoint: targetEndpoint,
  };
}

function create(document, {
  projection_ref = null,
  source_record,
  target_record,
  link_type = 'relation',
  label = '',
  source_anchor = null,
  target_anchor = null,
  order = 0,
  ruleset_ref = 'RULESET_LINK',
  owner_ref = null,
  property_ref = null,
} = {}) {
  const canonical = createCanonical(document, {
    source_record,
    target_record,
    link_type,
    label,
    ruleset_ref,
    owner_ref,
    property_ref,
  });

  return attach(document, canonical.owner.id, canonical.property.id, {
    projection_ref,
    source_record,
    target_record,
    source_anchor,
    target_anchor,
    order,
  });
}

function attach(document, ownerRef, propertyRef, {
  projection_ref = null,
  source_record,
  target_record,
  source_anchor = null,
  target_anchor = null,
  order = 0,
} = {}) {
  const found = propertyAt(document, ownerRef, propertyRef);
  if (!found || found.property.property_type_ref !== 'link') {
    throw new Error(`canonical Link Property does not resolve: ${ownerRef}/${propertyRef}`);
  }
  if (!source_record || !target_record) {
    throw new Error('canonical Link projection attachment requires source and target records');
  }

  const sourceEndpoint = endpointForRecord(document, source_record);
  const targetEndpoint = endpointForRecord(document, target_record);
  if (
    !endpointEquals(sourceEndpoint.ref, found.property.value?.parent_ref)
    || !endpointEquals(targetEndpoint.ref, found.property.value?.child_ref)
  ) {
    throw new Error('derived Link attachment endpoints do not match exact canonical Link endpoints');
  }

  const id = runtimeId(ownerRef, propertyRef, projection_ref);
  writeProjectionState(document, ownerRef, propertyRef, projection_ref, {
    runtime_id: id,
    source_record_ref: source_record.id,
    target_record_ref: target_record.id,
    source_anchor,
    target_anchor,
    order: Number(order ?? 0),
  });

  const duplicate = document.links.find(link => link.id === id);
  if (duplicate) {
    duplicate.source_ref = source_record.id;
    duplicate.target_ref = target_record.id;
    duplicate.source_anchor = source_anchor;
    duplicate.target_anchor = target_anchor;
    duplicate.order = Number(order ?? 0);
    return duplicate;
  }

  return SsvgModel.addLink(document, {
    id,
    projection_ref,
    source_ref: source_record.id,
    target_ref: target_record.id,
    link_type: found.property.value?.link_type_ref ?? 'relation',
    label: found.property.value?.properties?.label ?? '',
    source_anchor,
    target_anchor,
    order,
    canonical_owner_ref: ownerRef,
    canonical_property_ref: propertyRef,
  });
}

function adopt(document, link) {
  if (!link) throw new Error('canonical Link adoption requires a derived link');
  ensureWorkingSet(document);

  if (link.canonical_owner_ref && link.canonical_property_ref) {
    const found = propertyAt(document, link.canonical_owner_ref, link.canonical_property_ref);
    if (found) return { link, ...found };
  }

  const map = SsvgModel.index(document);
  const sourceRecord = map.get(link.source_ref)?.record ?? null;
  const targetRecord = map.get(link.target_ref)?.record ?? null;
  if (!sourceRecord || !targetRecord) {
    throw new Error(`cannot adopt derived Link with unresolved endpoints: ${link.id}`);
  }

  const sourceEndpoint = endpointForRecord(document, sourceRecord);
  const targetEndpoint = endpointForRecord(document, targetRecord);
  const owner = sourceEndpoint.owner;
  let propertyId = link.id;
  if (owner.properties.some(property => property.id === propertyId)) {
    propertyId = nextLinkId(document, owner.id);
  }

  const property = {
    id: propertyId,
    property_type_ref: 'link',
    ruleset_ref: 'RULESET_LINK',
    status: 'unlocked',
    value: {
      link_type_ref: link.link_type ?? 'relation',
      parent_ref: clone(sourceEndpoint.ref),
      child_ref: clone(targetEndpoint.ref),
      properties: link.label ? { label: link.label } : {},
    },
  };
  owner.properties.push(property);

  link.canonical_owner_ref = owner.id;
  link.canonical_property_ref = property.id;
  writeProjectionState(document, owner.id, property.id, link.projection_ref ?? null, {
    runtime_id: link.id,
    source_record_ref: sourceRecord.id,
    target_record_ref: targetRecord.id,
    source_anchor: link.source_anchor ?? null,
    target_anchor: link.target_anchor ?? null,
    order: Number(link.order ?? 0),
  });
  return { link, owner, property };
}

function updateCanonicalProperties(document, linkRef, patch = {}) {
  const canonical = canonicalLink(document, linkRef);
  if (!canonical) throw new Error(`canonical Link not found: ${linkRef}`);
  if (!canonical.property.value || typeof canonical.property.value !== 'object') {
    canonical.property.value = {};
  }
  if (!canonical.property.value.properties || typeof canonical.property.value.properties !== 'object') {
    canonical.property.value.properties = {};
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) delete canonical.property.value.properties[key];
    else canonical.property.value.properties[key] = clone(value);
  }
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (link && Object.prototype.hasOwnProperty.call(patch, 'label')) {
    link.label = patch.label ?? '';
  }
  return canonical;
}

function updateProjectionState(document, linkRef, patch = {}) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) throw new Error(`derived Link not found: ${linkRef}`);
  const adopted = adopt(document, link);

  const oldProjectionRef = link.projection_ref ?? null;
  const nextProjectionRef = Object.prototype.hasOwnProperty.call(patch, 'projection_ref')
    ? patch.projection_ref ?? null
    : oldProjectionRef;

  if (nextProjectionRef !== oldProjectionRef) {
    const oldKey = stateKey(adopted.owner.id, adopted.property.id, oldProjectionRef);
    const oldState = clone(document.link_projection_state?.[oldKey] ?? {});
    delete document.link_projection_state?.[oldKey];
    writeProjectionState(document, adopted.owner.id, adopted.property.id, nextProjectionRef, {
      ...oldState,
      ...patch,
    });
    link.projection_ref = nextProjectionRef;
    link.id = runtimeId(adopted.owner.id, adopted.property.id, nextProjectionRef);
  } else {
    writeProjectionState(document, adopted.owner.id, adopted.property.id, oldProjectionRef, patch);
  }

  if ('source_anchor' in patch) link.source_anchor = patch.source_anchor;
  if ('target_anchor' in patch) link.target_anchor = patch.target_anchor;
  if ('order' in patch) link.order = Number(patch.order ?? 0);
  return projectionState(document, adopted.owner.id, adopted.property.id, nextProjectionRef, false);
}

function rewire(document, linkRef, {
  source_record = null,
  target_record = null,
} = {}) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) throw new Error(`derived Link not found: ${linkRef}`);
  const adopted = adopt(document, link);

  const map = SsvgModel.index(document);
  const sourceRecord = source_record ?? map.get(link.source_ref)?.record ?? null;
  const targetRecord = target_record ?? map.get(link.target_ref)?.record ?? null;
  if (!sourceRecord || !targetRecord) throw new Error('canonical Link rewire requires resolved endpoints');

  const sourceEndpoint = endpointForRecord(document, sourceRecord);
  const targetEndpoint = endpointForRecord(document, targetRecord);
  adopted.property.value.parent_ref = clone(sourceEndpoint.ref);
  adopted.property.value.child_ref = clone(targetEndpoint.ref);

  for (const stateEntry of projectionStatesForAddress(document, adopted.owner.id, adopted.property.id)) {
    const projectionRef = stateEntry.projection_ref;
    const sourceCandidate = runtimeRecordForEndpoint(document, sourceEndpoint.ref, null, projectionRef);
    const targetCandidate = runtimeRecordForEndpoint(document, targetEndpoint.ref, null, projectionRef);
    if (projectionRef === (link.projection_ref ?? null)) {
      stateEntry.state.source_record_ref = sourceRecord.id;
      stateEntry.state.target_record_ref = targetRecord.id;
    } else if (sourceCandidate && targetCandidate) {
      stateEntry.state.source_record_ref = sourceCandidate.id;
      stateEntry.state.target_record_ref = targetCandidate.id;
    } else {
      delete document.link_projection_state[stateEntry.key];
    }
  }

  link.source_ref = sourceRecord.id;
  link.target_ref = targetRecord.id;

  document.links = document.links.filter(candidate => {
    if (
      candidate.canonical_owner_ref !== adopted.owner.id
      || candidate.canonical_property_ref !== adopted.property.id
    ) return true;
    if (candidate.id === link.id) return true;
    return Boolean(projectionState(
      document,
      adopted.owner.id,
      adopted.property.id,
      candidate.projection_ref ?? null,
      false,
    ));
  });
  return link;
}

function removeCanonical(document, ownerRef, propertyRef) {
  const found = propertyAt(document, ownerRef, propertyRef);
  if (!found || found.property.property_type_ref !== 'link') return false;

  found.owner.properties = (found.owner.properties ?? []).filter(property => property.id !== propertyRef);
  for (const entry of projectionStatesForAddress(document, ownerRef, propertyRef)) {
    delete document.link_projection_state[entry.key];
  }
  document.links = document.links.filter(candidate => !(
    candidate.canonical_owner_ref === ownerRef
    && candidate.canonical_property_ref === propertyRef
  ));
  return true;
}

function remove(document, linkRef) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) return false;
  const adopted = adopt(document, link);
  return removeCanonical(document, adopted.owner.id, adopted.property.id);
}

function removeIncident(document, recordRefs) {
  const refs = new Set(recordRefs ?? []);
  const linkRefs = document.links
    .filter(link => refs.has(link.source_ref) || refs.has(link.target_ref))
    .map(link => link.id);
  for (const linkRef of [...new Set(linkRefs)]) {
    if (document.links.some(link => link.id === linkRef)) remove(document, linkRef);
  }
  return linkRefs;
}

function removeLinksForEndpoint(document, endpointRef) {
  const endpoint = normalizeEndpointRef(endpointRef);
  const removed = [];

  for (const owner of document.cw?.entities ?? []) {
    const keep = [];
    for (const property of owner.properties ?? []) {
      if (
        property.property_type_ref === 'link'
        && (
          endpointEquals(property.value?.parent_ref, endpoint)
          || endpointEquals(property.value?.child_ref, endpoint)
        )
      ) {
        removed.push({ owner_ref: owner.id, property_ref: property.id });
        continue;
      }
      keep.push(property);
    }
    owner.properties = keep;
  }

  for (const address of removed) {
    for (const entry of projectionStatesForAddress(document, address.owner_ref, address.property_ref)) {
      delete document.link_projection_state[entry.key];
    }
  }

  const removedKeys = new Set(removed.map(address => addressKey(address.owner_ref, address.property_ref)));
  document.links = (document.links ?? []).filter(link =>
    !removedKeys.has(addressKey(link.canonical_owner_ref, link.canonical_property_ref))
  );
  return removed;
}

function detachProjection(document, projectionRef) {
  ensureWorkingSet(document);
  const recordProjection = new Map([
    ...(document.boxes ?? []).map(record => [record.id, record.projection_ref ?? null]),
    ...(document.items ?? []).map(record => [record.id, record.projection_ref ?? null]),
  ]);

  for (const [key, state] of Object.entries(document.link_projection_state)) {
    const parsed = parseStateKey(key);
    if (!parsed) continue;
    const referencesProjection = parsed.projection_ref === projectionRef
      || recordProjection.get(state?.source_record_ref) === projectionRef
      || recordProjection.get(state?.target_record_ref) === projectionRef;
    if (referencesProjection) delete document.link_projection_state[key];
  }

  document.links = (document.links ?? []).filter(link =>
    link.projection_ref !== projectionRef
    && recordProjection.get(link.source_ref) !== projectionRef
    && recordProjection.get(link.target_ref) !== projectionRef
  );
}

function rebuildDerivedLinks(document) {
  ensureWorkingSet(document);

  const legacy = [];
  const preferredByState = new Map();
  for (const link of document.links ?? []) {
    if (link.canonical_owner_ref && link.canonical_property_ref) {
      preferredByState.set(
        stateKey(link.canonical_owner_ref, link.canonical_property_ref, link.projection_ref ?? null),
        clone(link),
      );
    } else {
      legacy.push(link);
    }
  }

  const rebuilt = [];
  for (const owner of document.cw.entities) {
    for (const property of owner.properties ?? []) {
      if (property.property_type_ref !== 'link') continue;

      const states = projectionStatesForAddress(document, owner.id, property.id);
      if (states.length) {
        for (const entry of states) {
          const materialized = materializeLink(
            document,
            owner.id,
            property,
            entry.state,
            preferredByState.get(entry.key) ?? {},
          );
          if (materialized) rebuilt.push(materialized);
        }
        continue;
      }

      const materialized = materializeLink(document, owner.id, property, null, {});
      if (materialized) rebuilt.push(materialized);
    }
  }

  document.links = [...rebuilt, ...legacy];
  return document.links;
}

function canonicalLink(document, linkRef) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) return null;
  const adopted = adopt(document, link);
  return {
    address: propertyAddress(adopted.owner.id, adopted.property.id),
    owner: adopted.owner,
    property: adopted.property,
  };
}

// Entity-level semantic zoom is an existence query. Array.some intentionally
// short-circuits at the first canonical Link that proves the projected edge.
function hasEntityLevelLink(document, sourceEntityRef, targetEntityRef, linkTypeRef) {
  ensureWorkingSet(document);
  return document.cw.entities.some(owner =>
    (owner.properties ?? []).some(property =>
      property.property_type_ref === 'link'
      && property.value?.link_type_ref === linkTypeRef
      && endpointEntityRef(property.value?.parent_ref) === sourceEntityRef
      && endpointEntityRef(property.value?.child_ref) === targetEntityRef
    )
  );
}

export const CanonicalLinkAdapter = Object.freeze({
  ensureWorkingSet,
  canonicalEntity,
  ensureEndpointEntity,
  endpointForRecord,
  recordEndpointRef,
  endpointEntityRef,
  endpointEquals,
  isPropertyAddress,
  propertyAddress,
  linkAddress,
  canonicalLink,
  runtimeRecordForEndpoint,
  canonicalLinksBetween,
  hasEntityLevelLink,
  createCanonical,
  create,
  attach,
  adopt,
  rewire,
  removeCanonical,
  remove,
  removeIncident,
  removeLinksForEndpoint,
  detachProjection,
  updateProjectionState,
  updateCanonicalProperties,
  rebuildDerivedLinks,
  projectionStatesForAddress,
});
