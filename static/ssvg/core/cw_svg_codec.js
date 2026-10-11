// Experimental CW-shaped codec for Semantic SVG parents.
//
// Semantic SVG is data first and visual by nature.
// Explicit SVG metadata carries Entity + Property + internal Link truth.
// Geometry/proximity is never interpreted as semantic structure.
//
// This codec deliberately keeps the editor runtime model separate from the
// persistence model so the current editor can dogfood CW-shaped SSVG before
// the persistence contract is locked.

const META_ID = 'ssvg-cw-parent';
const FORMAT = 'SSVG_CW_PARENT';
const VERSION = '0.2';

function clone(value) {
  return structuredClone(value);
}

function dataProperty(record) {
  const value = clone(record);
  delete value.id;
  delete value.kind;
  delete value.parent_ref;
  delete value.projection_ref;
  delete value.output_anchor;
  delete value.layout_side;
  delete value.order;
  return {
    id: `DATA:${record.id}`,
    property_type_ref: 'data',
    ruleset_ref: 'RULESET_DATA',
    status: 'draft',
    value: {
      data_type_ref: `ssvg_${record.kind}`,
      value,
      properties: {},
    },
  };
}

function parentProperty(record) {
  if (!record.parent_ref) return null;
  return {
    id: `PARENT:${record.id}`,
    property_type_ref: 'link',
    ruleset_ref: 'SSVG_LINK_PARENT',
    status: 'draft',
    value: {
      link_type_ref: record.parent_link_type ?? 'parent',
      parent_ref: record.parent_ref,
      child_ref: record.id,
      properties: {},
    },
  };
}

function linkProperty(link) {
  return {
    id: link.id,
    property_type_ref: 'link',
    ruleset_ref: `SSVG_LINK_${String(link.link_type ?? 'relation').toUpperCase()}`,
    status: 'draft',
    value: {
      link_type_ref: link.link_type ?? 'relation',
      parent_ref: link.source_ref,
      child_ref: link.target_ref,
      properties: {
        label: link.label ?? '',
      },
    },
  };
}

function entityForRecord(record) {
  const parent = parentProperty(record);
  return {
    id: record.id,
    name: record.label ?? record.id,
    entity_type_ref: 'component',
    status: 'draft',
    ssvg_kind: record.kind,
    properties: [
      ...(parent ? [parent] : []),
      dataProperty(record),
    ],
  };
}

function projectionRecordRefs(document, projection) {
  const refs = new Set([projection.frame_ref, projection.group_ref]);
  for (const collection of ['frames', 'groups', 'boxes', 'items']) {
    for (const record of document[collection] ?? []) {
      if (record.projection_ref === projection.id) refs.add(record.id);
    }
  }

  // FRAME/GROUP do not consistently carry projection_ref in the current runtime.
  // Walk containment upward/downward from known projection roots explicitly.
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

export function encodeParent(document, projection) {
  const refs = projectionRecordRefs(document, projection);
  const records = [];
  for (const collection of ['frames', 'groups', 'boxes', 'items']) {
    for (const record of document[collection] ?? []) {
      if (refs.has(record.id)) records.push(record);
    }
  }

  const entities = records.map(entityForRecord);
  const entityById = new Map(entities.map(entity => [entity.id, entity]));

  for (const link of document.links ?? []) {
    if (link.projection_ref !== projection.id) continue;
    const source = entityById.get(link.source_ref);
    if (!source || !entityById.has(link.target_ref)) {
      throw new Error(`internal parent link does not resolve inside ${projection.id}: ${link.id}`);
    }
    source.properties.push(linkProperty(link));
  }

  return {
    format: FORMAT,
    version: VERSION,
    status: 'experimental',
    parent_ref: projection.id,
    projection_type: projection.type,
    root_entity_ref: projection.group_ref,
    projection_state: {
      origin: Array.isArray(projection.origin)
        ? [Number(projection.origin[0] ?? 0), Number(projection.origin[1] ?? 0)]
        : [0, 0],
      root_ref: projection.root_ref ?? null,
      child_group_positions: clone(projection.child_group_positions ?? {}),
      items: Object.fromEntries(
        (document.items ?? [])
          .filter(item => refs.has(item.id))
          .map(item => [item.id, {
            output_anchor: item.output_anchor ?? item.layout_side ?? 'right',
            order: Number(item.order ?? 0),
          }]),
      ),
      links: Object.fromEntries(
        (document.links ?? [])
          .filter(link => link.projection_ref === projection.id)
          .map(link => [link.id, {
            source_anchor: link.source_anchor ?? null,
            target_anchor: link.target_anchor ?? null,
            order: Number(link.order ?? 0),
          }]),
      ),
    },
    entities,
  };
}

function propertyValue(entity, propertyType) {
  return entity.properties?.find(property => property.property_type_ref === propertyType) ?? null;
}

export function decodeParent(payload) {
  if (!payload || payload.format !== FORMAT) throw new Error('SVG metadata is not an SSVG CW parent');
  if (!Array.isArray(payload.entities)) throw new Error('SSVG CW parent entities must be an array');
  if (!payload.parent_ref || !payload.projection_type) throw new Error('SSVG CW parent requires parent_ref and projection_type');

  const document = {
    format: 'SSVG',
    version: '0.2',
    frames: [],
    groups: [],
    boxes: [],
    items: [],
    links: [],
    projections: [],
  };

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
      const projectionState = payload.projection_state?.items?.[entity.id] ?? {};
      record.output_anchor = projectionState.output_anchor ?? record.output_anchor ?? record.layout_side ?? 'right';
      record.order = Number(projectionState.order ?? record.order ?? 0);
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
      const linkState = payload.projection_state?.links?.[property.id] ?? {};
      document.links.push({
        id: property.id,
        kind: 'link',
        projection_ref: payload.parent_ref,
        source_ref: sourceRef,
        target_ref: targetRef,
        link_type: property.value?.link_type_ref ?? 'relation',
        label: property.value?.properties?.label ?? '',
        source_anchor: linkState.source_anchor ?? property.value?.properties?.source_anchor ?? null,
        target_anchor: linkState.target_anchor ?? property.value?.properties?.target_anchor ?? null,
        order: Number(linkState.order ?? property.value?.properties?.order ?? 0),
      });
    }
  }

  document.projections.push({
    id: payload.parent_ref,
    type: payload.projection_type,
    frame_ref: document.frames[0]?.id ?? null,
    group_ref: payload.root_entity_ref,
    root_ref: payload.projection_state?.root_ref ?? null,
    origin: Array.isArray(payload.projection_state?.origin)
      ? [
          Number(payload.projection_state.origin[0] ?? 0),
          Number(payload.projection_state.origin[1] ?? 0),
        ]
      : [0, 0],
    child_group_positions: clone(payload.projection_state?.child_group_positions ?? {}),
    auto_align_enabled: true,
  });

  return document;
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
  if (!metadata) throw new Error('parent SVG is missing CW semantic metadata');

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
