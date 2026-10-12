// CW-backed SVG projection codec.
//
// CW Entity/Property/Link data is canonical authority.
// SVG/editor records and geometry are explicit noncanonical projection state.
// Version 0.2 remains readable for previously exported experimental packages.

import { SsvgModel } from './model.js';
import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { RuntimeState } from './runtime_state.js';

const META_ID = 'ssvg-cw-parent';
const FORMAT = 'SSVG_CW_PARENT';
const VERSION = '0.3';

function clone(value) {
  return structuredClone(value);
}

function projectionRecordRefs(document, projection) {
  const refs = new Set([projection.frame_ref, projection.group_ref]);
  for (const collection of ['frames', 'groups', 'boxes', 'items']) {
    for (const record of document[collection] ?? []) {
      if (record.projection_ref === projection.id) refs.add(record.id);
    }
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (const collection of ['frames', 'groups', 'boxes', 'items']) {
      for (const record of document[collection] ?? []) {
        if (refs.has(record.parent_ref) && !refs.has(record.id)) {
          refs.add(record.id);
          changed = true;
        }
      }
    }
  }
  return refs;
}

function editorRecord(record) {
  return clone(record);
}

function canonicalEntitiesForRecords(document, records) {
  const entityRefs = new Set();

  for (const record of records) {
    // Floating ITEMs are authored semantic nodes. BOX is a projection primitive
    // and becomes canonical only when explicitly bound (for example by a Link).
    if (record.kind === 'item') {
      const entity = CanonicalLinkAdapter.ensureEndpointEntity(document, record);
      entityRefs.add(entity.id);
    } else if (record.kind === 'box' && record.entity_ref) {
      entityRefs.add(record.entity_ref);
    }
  }

  // Include canonical owners that carry Link Properties touching this projection.
  // They are usually already endpoint Entities, but explicit owner-local Property
  // identity means ownership must never be guessed from the derived edge.
  for (const link of document.links ?? []) {
    if (!records.some(record => record.id === link.source_ref || record.id === link.target_ref)) continue;
    const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
    if (canonical?.owner?.id) entityRefs.add(canonical.owner.id);
  }

  return (document.cw?.entities ?? [])
    .filter(entity => entityRefs.has(entity.id))
    .map(clone);
}

function projectionLinkState(document, projection) {
  const states = {};
  for (const link of document.links ?? []) {
    if (link.projection_ref !== projection.id) continue;
    const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
    if (!canonical) continue;
    const key = JSON.stringify([canonical.owner.id, canonical.property.id, projection.id]);
    states[key] = clone(document.link_projection_state?.[key] ?? {
      runtime_id: link.id,
      projection_ref: link.projection_ref,
      source_anchor: link.source_anchor ?? null,
      target_anchor: link.target_anchor ?? null,
      order: Number(link.order ?? 0),
    });
  }
  return states;
}

export function encodeParent(document, projection) {
  const refs = projectionRecordRefs(document, projection);
  const records = [];
  for (const collection of ['frames', 'groups', 'boxes', 'items']) {
    for (const record of document[collection] ?? []) {
      if (refs.has(record.id)) records.push(record);
    }
  }

  const entities = canonicalEntitiesForRecords(document, records);

  return {
    format: FORMAT,
    version: VERSION,
    status: 'experimental',
    parent_ref: projection.id,
    projection_type: projection.type,

    canonical: {
      entities,
    },

    runtime_state: {
      values: RuntimeState.subsetForEntities(
        document,
        new Set(entities.map(entity => entity.id)),
      ),
    },

    editor_state: {
      records: {
        frames: records.filter(record => record.kind === 'frame').map(editorRecord),
        groups: records.filter(record => record.kind === 'group').map(editorRecord),
        boxes: records.filter(record => record.kind === 'box').map(editorRecord),
        items: records.filter(record => record.kind === 'item').map(editorRecord),
      },
    },

    projection_state: {
      root_ref: projection.root_ref ?? null,
      frame_ref: projection.frame_ref ?? null,
      group_ref: projection.group_ref ?? null,
      child_group_positions: clone(projection.child_group_positions ?? {}),
      child_group_settings: clone(projection.child_group_settings ?? {}),
      dynamic_port_settings: clone(projection.dynamic_port_settings ?? {}),
      auto_align_enabled: projection.auto_align_enabled !== false,
      // World placement belongs to All/Frame view state and is intentionally absent.
      link_projection_state: projectionLinkState(document, projection),
    },
  };
}

function decodeV03(payload) {
  if (!payload.canonical || !Array.isArray(payload.canonical.entities)) {
    throw new Error('CW-backed parent is missing canonical.entities');
  }
  const records = payload.editor_state?.records;
  if (!records || !['frames', 'groups', 'boxes', 'items'].every(key => Array.isArray(records[key]))) {
    throw new Error('CW-backed parent is missing editor_state.records');
  }

  const document = SsvgModel.createDocument();
  document.cw.entities = clone(payload.canonical.entities);
  document.frames = clone(records.frames);
  document.groups = clone(records.groups);
  document.boxes = clone(records.boxes);
  document.items = clone(records.items);
  document.link_projection_state = clone(payload.projection_state?.link_projection_state ?? {});
  document.runtime_values = clone(payload.runtime_state?.values ?? {});

  document.projections.push({
    id: payload.parent_ref,
    type: payload.projection_type,
    frame_ref: payload.projection_state?.frame_ref ?? document.frames[0]?.id ?? null,
    group_ref: payload.projection_state?.group_ref ?? document.groups[0]?.id ?? null,
    root_ref: payload.projection_state?.root_ref ?? null,
    origin: [0, 0],
    child_group_positions: clone(payload.projection_state?.child_group_positions ?? {}),
    child_group_settings: clone(payload.projection_state?.child_group_settings ?? {}),
    dynamic_port_settings: clone(payload.projection_state?.dynamic_port_settings ?? {}),
    auto_align_enabled: payload.projection_state?.auto_align_enabled !== false,
  });

  // Derived editor Links are rebuilt from canonical Link Properties plus
  // noncanonical attachment state. No edge store is loaded as semantic truth.
  CanonicalLinkAdapter.rebuildDerivedLinks(document);
  return document;
}

// Legacy v0.2 reader. This imports old embedded SSVG-shaped semantics into the
// current editor model; subsequent canonical mutations lazily adopt those Links.
function propertyValue(entity, propertyType) {
  return entity.properties?.find(property => property.property_type_ref === propertyType) ?? null;
}

function decodeV02(payload) {
  if (!Array.isArray(payload.entities)) throw new Error('SSVG CW parent entities must be an array');

  const document = SsvgModel.createDocument();
  const known = new Set();

  for (const entity of payload.entities) {
    if (!entity?.id || known.has(entity.id)) throw new Error(`invalid or duplicate CW entity id: ${entity?.id}`);
    known.add(entity.id);
    const kind = entity.ssvg_kind;
    if (!['frame', 'group', 'box', 'item'].includes(kind)) throw new Error(`unsupported SSVG CW entity kind: ${kind}`);

    const data = propertyValue(entity, 'data');
    if (!data?.value?.value || typeof data.value.value !== 'object') {
      throw new Error(`CW entity ${entity.id} is missing SSVG data Property`);
    }

    const parent = entity.properties?.find(property =>
      property.property_type_ref === 'link'
      && property.value?.child_ref === entity.id
      && property.id === `PARENT:${entity.id}`
    ) ?? null;

    const record = {
      id: entity.id,
      kind,
      projection_ref: payload.parent_ref,
      parent_ref: parent?.value?.parent_ref ?? null,
      ...clone(data.value.value),
    };

    if (kind === 'frame') {
      delete record.projection_ref;
      document.frames.push(record);
    } else if (kind === 'group') {
      document.groups.push(record);
    } else if (kind === 'box') {
      document.boxes.push(record);
    } else {
      const state = payload.projection_state?.items?.[entity.id] ?? {};
      record.output_anchor = state.output_anchor ?? record.output_anchor ?? record.layout_side ?? 'right';
      record.order = Number(state.order ?? record.order ?? 0);
      delete record.layout_side;
      document.items.push(record);
    }
  }

  for (const entity of payload.entities) {
    for (const property of entity.properties ?? []) {
      if (property.property_type_ref !== 'link') continue;
      if (property.id === `PARENT:${entity.id}`) continue;
      const sourceRef = property.value?.parent_ref;
      const targetRef = property.value?.child_ref;
      if (!known.has(sourceRef) || !known.has(targetRef)) {
        throw new Error(`internal CW Link does not resolve: ${property.id}`);
      }
      const state = payload.projection_state?.links?.[property.id] ?? {};
      SsvgModel.addLink(document, {
        id: property.id,
        projection_ref: payload.parent_ref,
        source_ref: sourceRef,
        target_ref: targetRef,
        link_type: property.value?.link_type_ref ?? 'relation',
        label: property.value?.properties?.label ?? '',
        source_anchor: state.source_anchor ?? null,
        target_anchor: state.target_anchor ?? null,
        order: Number(state.order ?? 0),
      });
    }
  }

  document.projections.push({
    id: payload.parent_ref,
    type: payload.projection_type,
    frame_ref: document.frames[0]?.id ?? null,
    group_ref: payload.root_entity_ref,
    root_ref: payload.projection_state?.root_ref ?? null,
    origin: [0, 0],
    child_group_positions: clone(payload.projection_state?.child_group_positions ?? {}),
    child_group_settings: clone(payload.projection_state?.child_group_settings ?? {}),
    auto_align_enabled: true,
  });

  return document;
}

export function decodeParent(payload) {
  if (!payload || payload.format !== FORMAT) throw new Error('SVG metadata is not a CW-backed Structure parent');
  if (!payload.parent_ref || !payload.projection_type) throw new Error('CW-backed parent requires parent_ref and projection_type');

  if (payload.version === '0.2') return decodeV02(payload);
  if (payload.version !== VERSION) throw new Error(`unsupported CW-backed parent version: ${payload.version}`);
  return decodeV03(payload);
}

export function appendParentMetadata(svgRoot, payload) {
  const metadata = globalThis.document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
  metadata.setAttribute('id', META_ID);
  metadata.setAttribute('data-format', FORMAT);
  metadata.textContent = JSON.stringify(payload);
  svgRoot.insertBefore(metadata, svgRoot.firstChild);
  svgRoot.setAttribute('data-parent-ref', payload.parent_ref);
  svgRoot.setAttribute('data-projection-type', payload.projection_type);
  return metadata;
}

export function parseParentSvg(svgText) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(svgText, 'image/svg+xml');
  const parserError = xml.querySelector('parsererror');
  if (parserError) throw new Error('invalid parent SVG XML');
  const root = xml.documentElement;
  const metadata = root.querySelector(`metadata#${META_ID}`);
  if (!metadata) throw new Error('parent SVG is missing CW metadata');

  let payload;
  try {
    payload = JSON.parse(metadata.textContent ?? '');
  } catch (error) {
    throw new Error(`invalid CW metadata JSON in parent SVG: ${error.message}`);
  }

  return {
    payload,
    document: decodeParent(payload),
    xml,
  };
}

export const SsvgCwSvgCodec = Object.freeze({
  FORMAT,
  VERSION,
  encodeParent,
  decodeParent,
  appendParentMetadata,
  parseParentSvg,
  projectionRecordRefs,
});
