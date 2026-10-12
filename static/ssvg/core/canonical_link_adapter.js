// Canonical CW Link adapter for the 2D editor.
//
// CW owns semantic relation truth. document.links is a rebuildable editor/render
// index plus projection attachment state. The adapter deliberately keeps the
// current editor mechanics stable while moving Link authority underneath them.
//
// Endpoint records acquire an explicit entity_ref when first used semantically.
// During the migration to full CW-backed projections, editor-created endpoints
// use unlocked generic CW Entity stubs. Imported CW projections may provide
// their real entity_ref up front.

import { SsvgModel } from './model.js';

function clone(value) {
  return structuredClone(value);
}

function ensureWorkingSet(document) {
  if (!document.cw || typeof document.cw !== 'object') {
    document.cw = { entities: [] };
  }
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

function ensureEndpointEntity(document, record) {
  if (!record?.id) throw new Error('canonical Link endpoint requires an editor record');
  ensureWorkingSet(document);

  if (!record.entity_ref) record.entity_ref = record.id;
  let entity = canonicalEntity(document, record.entity_ref);
  if (!entity) {
    entity = {
      id: record.entity_ref,
      name: record.label ?? record.entity_ref,
      entity_type_ref: record.data?.entity_type_ref ?? 'generic',
      status: 'unlocked',
      properties: [],
      metadata: {
        structure_editor_stub: true,
      },
    };
    document.cw.entities.push(entity);
  }
  if (!Array.isArray(entity.properties)) entity.properties = [];
  return entity;
}

function propertyAddress(ownerRef, propertyRef) {
  if (!ownerRef || !propertyRef) return null;
  return { entity_ref: ownerRef, property_ref: propertyRef };
}

function stateKey(ownerRef, propertyRef) {
  return JSON.stringify([ownerRef, propertyRef]);
}

function linkAddress(link) {
  return propertyAddress(link?.canonical_owner_ref, link?.canonical_property_ref);
}

function propertyAt(document, ownerRef, propertyRef) {
  const owner = canonicalEntity(document, ownerRef);
  const property = owner?.properties?.find(candidate => candidate.id === propertyRef) ?? null;
  return property ? { owner, property } : null;
}

function nextLinkId(document) {
  const used = new Set(document.links.map(link => link.id));
  for (const entity of ensureWorkingSet(document).entities) {
    for (const property of entity.properties ?? []) {
      if (property.property_type_ref === 'link') used.add(property.id);
    }
  }
  let sequence = 1;
  while (used.has(`link_${String(sequence).padStart(4, '0')}`)) sequence += 1;
  return `link_${String(sequence).padStart(4, '0')}`;
}

function projectionState(document, ownerRef, propertyRef, create = false) {
  ensureWorkingSet(document);
  const key = stateKey(ownerRef, propertyRef);
  if (!document.link_projection_state[key] && create) {
    document.link_projection_state[key] = {};
  }
  return document.link_projection_state[key] ?? null;
}

function writeProjectionState(document, ownerRef, propertyRef, patch = {}) {
  const state = projectionState(document, ownerRef, propertyRef, true);
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) state[key] = clone(value);
  }
  return state;
}

function runtimeRecordForEntity(document, entityRef, preferredRecordRef = null, projectionRef = undefined) {
  let records = [...(document.boxes ?? []), ...(document.items ?? [])]
    .filter(record => record.entity_ref === entityRef);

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

function materializeLink(document, ownerRef, property, preferred = {}) {
  const value = property?.value ?? {};
  const state = projectionState(document, ownerRef, property.id, false) ?? {};
  const projectionRef = state.projection_ref ?? preferred.projection_ref;
  const source = runtimeRecordForEntity(
    document,
    value.parent_ref,
    state.source_record_ref ?? preferred.source_ref,
    projectionRef,
  );
  const target = runtimeRecordForEntity(
    document,
    value.child_ref,
    state.target_record_ref ?? preferred.target_ref,
    projectionRef,
  );
  if (!source || !target) return null;

  const id = state.runtime_id
    ?? preferred.id
    ?? `cwlink:${encodeURIComponent(ownerRef)}:${encodeURIComponent(property.id)}`;

  return {
    id,
    kind: 'link',
    projection_ref: state.projection_ref
      ?? preferred.projection_ref
      ?? (source.projection_ref === target.projection_ref ? source.projection_ref : null),
    source_ref: source.id,
    target_ref: target.id,
    link_type: value.link_type_ref ?? 'relation',
    label: value.properties?.label ?? preferred.label ?? '',
    source_anchor: state.source_anchor ?? preferred.source_anchor ?? null,
    target_anchor: state.target_anchor ?? preferred.target_anchor ?? null,
    order: Number(state.order ?? preferred.order ?? 0),
    canonical_owner_ref: ownerRef,
    canonical_property_ref: property.id,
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
  ensureWorkingSet(document);
  const sourceEntity = ensureEndpointEntity(document, source_record);
  const targetEntity = ensureEndpointEntity(document, target_record);
  const owner = owner_ref
    ? canonicalEntity(document, owner_ref)
    : sourceEntity;
  if (!owner) throw new Error(`canonical Link owner does not resolve: ${owner_ref}`);
  if (!Array.isArray(owner.properties)) owner.properties = [];

  const propertyId = property_ref ?? nextLinkId(document);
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
      parent_ref: sourceEntity.id,
      child_ref: targetEntity.id,
      properties: label ? { label } : {},
    },
  };
  owner.properties.push(property);

  const runtimeId = propertyId;
  writeProjectionState(document, owner.id, property.id, {
    runtime_id: runtimeId,
    projection_ref,
    source_record_ref: source_record.id,
    target_record_ref: target_record.id,
    source_anchor,
    target_anchor,
    order: Number(order ?? 0),
  });

  const link = SsvgModel.addLink(document, {
    id: runtimeId,
    projection_ref,
    source_ref: source_record.id,
    target_ref: target_record.id,
    link_type,
    label,
    source_anchor,
    target_anchor,
    order,
    canonical_owner_ref: owner.id,
    canonical_property_ref: property.id,
  });
  return link;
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

  const sourceEntity = ensureEndpointEntity(document, sourceRecord);
  const targetEntity = ensureEndpointEntity(document, targetRecord);
  const owner = sourceEntity;
  let propertyId = link.id;
  if (owner.properties.some(property => property.id === propertyId)) {
    propertyId = nextLinkId(document);
  }

  const property = {
    id: propertyId,
    property_type_ref: 'link',
    ruleset_ref: 'RULESET_LINK',
    status: 'unlocked',
    value: {
      link_type_ref: link.link_type ?? 'relation',
      parent_ref: sourceEntity.id,
      child_ref: targetEntity.id,
      properties: link.label ? { label: link.label } : {},
    },
  };
  owner.properties.push(property);

  link.canonical_owner_ref = owner.id;
  link.canonical_property_ref = property.id;
  writeProjectionState(document, owner.id, property.id, {
    runtime_id: link.id,
    projection_ref: link.projection_ref ?? null,
    source_record_ref: sourceRecord.id,
    target_record_ref: targetRecord.id,
    source_anchor: link.source_anchor ?? null,
    target_anchor: link.target_anchor ?? null,
    order: Number(link.order ?? 0),
  });
  return { link, owner, property };
}

function updateProjectionState(document, linkRef, patch = {}) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) throw new Error(`derived Link not found: ${linkRef}`);
  const adopted = adopt(document, link);
  const state = writeProjectionState(
    document,
    adopted.owner.id,
    adopted.property.id,
    patch,
  );

  if ('projection_ref' in patch) link.projection_ref = patch.projection_ref;
  if ('source_anchor' in patch) link.source_anchor = patch.source_anchor;
  if ('target_anchor' in patch) link.target_anchor = patch.target_anchor;
  if ('order' in patch) link.order = Number(patch.order ?? 0);
  return state;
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

  const sourceEntity = ensureEndpointEntity(document, sourceRecord);
  const targetEntity = ensureEndpointEntity(document, targetRecord);

  adopted.property.value.parent_ref = sourceEntity.id;
  adopted.property.value.child_ref = targetEntity.id;
  link.source_ref = sourceRecord.id;
  link.target_ref = targetRecord.id;
  writeProjectionState(document, adopted.owner.id, adopted.property.id, {
    source_record_ref: sourceRecord.id,
    target_record_ref: targetRecord.id,
  });
  return link;
}

function remove(document, linkRef) {
  const index = document.links.findIndex(candidate => candidate.id === linkRef);
  if (index < 0) return false;
  const link = document.links[index];

  if (link.canonical_owner_ref && link.canonical_property_ref) {
    const owner = canonicalEntity(document, link.canonical_owner_ref);
    if (owner?.properties) {
      owner.properties = owner.properties.filter(property => property.id !== link.canonical_property_ref);
    }
    delete document.link_projection_state?.[stateKey(link.canonical_owner_ref, link.canonical_property_ref)];
  }

  document.links.splice(index, 1);
  return true;
}

function removeIncident(document, recordRefs) {
  const refs = new Set(recordRefs ?? []);
  const linkRefs = document.links
    .filter(link => refs.has(link.source_ref) || refs.has(link.target_ref))
    .map(link => link.id);
  for (const linkRef of linkRefs) remove(document, linkRef);
  return linkRefs;
}

function rebuildDerivedLinks(document) {
  ensureWorkingSet(document);
  const existingByAddress = new Map();
  const legacy = [];

  for (const link of document.links ?? []) {
    if (link.canonical_owner_ref && link.canonical_property_ref) {
      existingByAddress.set(
        stateKey(link.canonical_owner_ref, link.canonical_property_ref),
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
      const key = stateKey(owner.id, property.id);
      const materialized = materializeLink(
        document,
        owner.id,
        property,
        existingByAddress.get(key) ?? {},
      );
      if (materialized) rebuilt.push(materialized);
    }
  }

  // Unadopted legacy edges remain visible during the migration. Canonical
  // mutations adopt them lazily; once adopted they rebuild from CW.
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

export const CanonicalLinkAdapter = Object.freeze({
  ensureWorkingSet,
  canonicalEntity,
  ensureEndpointEntity,
  propertyAddress,
  linkAddress,
  canonicalLink,
  create,
  adopt,
  rewire,
  remove,
  removeIncident,
  updateProjectionState,
  rebuildDerivedLinks,
});
