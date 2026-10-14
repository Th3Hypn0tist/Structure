// SSVG structural model.
// Structure owns meaning. Layout owns geometry. SVG owns rendering. Editor owns interaction.
// Geometry MUST NOT be used to infer containment, hierarchy, row/column membership or links.
// Containment has one source of truth: parent_ref on FRAME/GROUP/BOX/ITEM.

const KINDS = Object.freeze(['frame', 'group', 'box', 'item', 'link']);
const CONTAINMENT_KINDS = Object.freeze(['frame', 'group', 'box', 'item']);
const ENDPOINT_KINDS = Object.freeze(['box', 'item']);
const LINK_TYPES = Object.freeze({
  parent: Object.freeze({ id: 'parent', label: 'Parent', color: '#6f86a5' }),
  dependency: Object.freeze({ id: 'dependency', label: 'Dependency', color: '#e0a458' }),
  ownership: Object.freeze({ id: 'ownership', label: 'Ownership', color: '#c88be8' }),
  authority: Object.freeze({ id: 'authority', label: 'Authority', color: '#ef8aa5' }),
  containment: Object.freeze({ id: 'containment', label: 'Containment', color: '#76b98d' }),
  architecture_parent: Object.freeze({ id: 'architecture_parent', label: 'Architecture parent', color: '#8fa8c7' }),
  relation: Object.freeze({ id: 'relation', label: 'Relation', color: '#55b6b2' }),
  reference: Object.freeze({ id: 'reference', label: 'Reference', color: '#9b8afb' }),
  flow: Object.freeze({ id: 'flow', label: 'Flow', color: '#67adff' }),
});
const CROSS_PARENT_LINK_TYPES = Object.freeze(Object.keys(LINK_TYPES).filter(linkType => linkType !== 'parent'));
const SIDES = Object.freeze(['top', 'right', 'bottom', 'left']);
let sequence = 0;

function nextId(prefix) {
  sequence += 1;
  return `${prefix}_${String(sequence).padStart(4, '0')}`;
}

function clone(value) {
  return structuredClone(value);
}

function normalizeStrokeSide(value = {}) {
  return {
    enabled: value?.enabled === true,
    color: typeof value?.color === 'string' && value.color ? value.color : '#51627a',
  };
}

function normalizeStroke(value = {}) {
  return Object.fromEntries(SIDES.map(side => [side, normalizeStrokeSide(value?.[side])]));
}

function createDocument() {
  return {
    format: 'SSVG',
    version: '0.3',
    // Canonical CW working set. Entity/Property/Link truth lives here.
    // Editor collections below are derived interaction/render state.
    cw: {
      entities: [],
    },
    // Projection attachment state keyed by canonical Link Property address.
    link_projection_state: {},
    // Noncanonical mutable Structure simulation VALUE slots keyed by
    // JSON.stringify([entity_ref, property_ref]).
    runtime_values: {},
    frames: [],
    groups: [],
    boxes: [],
    items: [],
    links: [],
    projections: [],
  };
}

function collectionName(kind) {
  if (!KINDS.includes(kind)) throw new Error(`unsupported SSVG primitive kind: ${kind}`);
  return kind === 'box' ? 'boxes' : `${kind}s`;
}

function recordArray(document, kind) {
  return document[collectionName(kind)];
}

function index(document) {
  const map = new Map();
  for (const kind of KINDS) {
    for (const record of recordArray(document, kind)) {
      if (map.has(record.id)) throw new Error(`duplicate SSVG id: ${record.id}`);
      map.set(record.id, { kind, record });
    }
  }
  return map;
}

function containmentIndex(document) {
  const childrenByParent = new Map();
  for (const kind of CONTAINMENT_KINDS) {
    for (const record of recordArray(document, kind)) {
      if (!record.parent_ref) continue;
      if (!childrenByParent.has(record.parent_ref)) childrenByParent.set(record.parent_ref, []);
      childrenByParent.get(record.parent_ref).push(record.id);
    }
  }
  return childrenByParent;
}

function childrenOf(document, parentRef) {
  const map = index(document);
  return [...(containmentIndex(document).get(parentRef) ?? [])].sort((a, b) => {
    const ao = Number(map.get(a)?.record?.order ?? 0);
    const bo = Number(map.get(b)?.record?.order ?? 0);
    return ao - bo || String(a).localeCompare(String(b));
  });
}

function assertParent(document, parentRef) {
  if (!parentRef) return;
  const parent = index(document).get(parentRef);
  if (!parent || parent.kind === 'link') {
    throw new Error(`parent_ref must resolve to FRAME, GROUP, BOX or ITEM: ${parentRef}`);
  }
}

function addFrame(document, values = {}) {
  assertParent(document, values.parent_ref ?? null);
  const frame = {
    id: values.id ?? nextId('frame'),
    kind: 'frame',
    parent_ref: values.parent_ref ?? null,
    split: values.split ?? null,
    ratio: Array.isArray(values.ratio) ? [...values.ratio] : null,
    gap: Number(values.gap ?? 12),
    padding: Number(values.padding ?? 12),
  };
  if (![null, 'h', 'v'].includes(frame.split)) throw new Error('frame.split must be null, h or v');
  document.frames.push(frame);
  return frame;
}

function addGroup(document, values = {}) {
  assertParent(document, values.parent_ref ?? null);
  const group = {
    id: values.id ?? nextId('group'),
    kind: 'group',
    projection_ref: values.projection_ref ?? null,
    parent_ref: values.parent_ref ?? null,
    label: values.label ?? '',
  };
  document.groups.push(group);
  return group;
}

function addBox(document, values = {}) {
  assertParent(document, values.parent_ref ?? null);
  const box = {
    id: values.id ?? nextId('box'),
    kind: 'box',
    projection_ref: values.projection_ref ?? null,
    parent_ref: values.parent_ref ?? null,
    role: values.role ?? 'box',
    label: values.label ?? '',
    order: Number(values.order ?? childrenOf(document, values.parent_ref ?? null).length),
    anchors: Array.isArray(values.anchors) ? [...values.anchors] : [],
    layout: values.layout && typeof values.layout === 'object' ? clone(values.layout) : {},
    stroke: normalizeStroke(values.stroke),
    member_refs: Array.isArray(values.member_refs) ? [...values.member_refs] : [],
    row_ref: values.row_ref ?? null,
    col_ref: values.col_ref ?? null,
    data: values.data && typeof values.data === 'object' ? clone(values.data) : {},
    entity_ref: values.entity_ref ?? null,
    property_ref: values.property_ref ?? null,
    parent_link_type: values.parent_link_type ?? 'parent',
  };
  document.boxes.push(box);
  return box;
}

function addItem(document, values = {}) {
  assertParent(document, values.parent_ref ?? null);
  const item = {
    id: values.id ?? nextId('item'),
    kind: 'item',
    projection_ref: values.projection_ref ?? null,
    parent_ref: values.parent_ref ?? null,
    item_type: values.item_type ?? 'node',
    label: values.label ?? 'Item',
    anchors: Array.isArray(values.anchors) ? [...values.anchors] : ['top', 'right', 'bottom', 'left'],
    order: Number(values.order ?? childrenOf(document, values.parent_ref ?? null).length),
    // Free/spatial ITEM geometry is projection state. Structural semantics never derive from it.
    x: Number(values.x ?? 0),
    y: Number(values.y ?? 0),
    // Projection-only node-local Auto Align participation.
    // true means the sibling-axis solver may place this node on its group's
    // alignment axis; false means the authored coordinate is a fixed anchor.
    auto_align_enabled: values.auto_align_enabled !== false,
    // Authored position relative to the topology parent, excluding the
    // parent-side layout-handle offset. It becomes the fixed sibling-axis
    // coordinate when Auto Align is OFF and always owns the orthogonal axis.
    auto_align_position: Array.isArray(values.auto_align_position)
      && values.auto_align_position.length >= 2
      ? [Number(values.auto_align_position[0]), Number(values.auto_align_position[1])]
      : null,
    w: Number(values.w ?? 150),
    h: Number(values.h ?? 48),
    data: values.data && typeof values.data === 'object' ? clone(values.data) : {},
    entity_ref: values.entity_ref ?? null,
    property_ref: values.property_ref ?? null,
    // Projection-only auto-align group selector. Never semantic topology.
    output_anchor: values.output_anchor ?? 'right',
    parent_link_type: values.parent_link_type ?? 'parent',
  };
  document.items.push(item);
  return item;
}

function addLink(document, values = {}) {
  if (!values.source_ref || !values.target_ref) throw new Error('link requires source_ref and target_ref');
  const map = index(document);
  if (!ENDPOINT_KINDS.includes(map.get(values.source_ref)?.kind) || !ENDPOINT_KINDS.includes(map.get(values.target_ref)?.kind)) {
    throw new Error('SSVG LINK endpoints must be BOX or ITEM records');
  }
  const link = {
    id: values.id ?? nextId('link'),
    kind: 'link',
    projection_ref: values.projection_ref ?? null,
    source_ref: values.source_ref,
    target_ref: values.target_ref,
    link_type: values.link_type ?? 'relation',
    label: values.label ?? '',
    // Projection attachment state. Semantic identity remains source/target/type.
    source_anchor: SIDES.includes(values.source_anchor) ? values.source_anchor : null,
    target_anchor: SIDES.includes(values.target_anchor) ? values.target_anchor : null,
    order: Number(values.order ?? 0),
    canonical_owner_ref: values.canonical_owner_ref ?? null,
    canonical_property_ref: values.canonical_property_ref ?? null,
  };
  document.links.push(link);
  return link;
}

function descendants(document, rootRef) {
  const childrenByParent = containmentIndex(document);
  const result = [];
  const seen = new Set([rootRef]);
  const queue = [...(childrenByParent.get(rootRef) ?? [])];

  while (queue.length) {
    const ref = queue.shift();
    if (seen.has(ref)) throw new Error(`containment cycle detected at ${ref}`);
    seen.add(ref);
    result.push(ref);
    queue.push(...(childrenByParent.get(ref) ?? []));
  }
  return result;
}

function remove(document, ref) {
  const found = index(document).get(ref);
  if (!found) return false;
  const refs = new Set([ref, ...descendants(document, ref)]);

  for (const kind of CONTAINMENT_KINDS) {
    const collection = collectionName(kind);
    document[collection] = document[collection].filter(record => !refs.has(record.id));
  }
  document.links = document.links.filter(link => !refs.has(link.source_ref) && !refs.has(link.target_ref) && !refs.has(link.id));
  for (const box of document.boxes) box.member_refs = box.member_refs.filter(memberRef => !refs.has(memberRef));
  return true;
}

function duplicateItemTree(document, rootRef, offset = [28, 28]) {
  const map = index(document);
  const root = map.get(rootRef);
  if (root?.kind !== 'item') throw new Error('duplicate root must be ITEM');

  const childrenByParent = containmentIndex(document);
  const refMap = new Map();

  const copyOne = (ref, newParentRef = null) => {
    const source = index(document).get(ref);
    if (source?.kind !== 'item') return null;
    const item = source.record;
    const copyItem = addItem(document, {
      ...clone(item),
      id: undefined,
      // Duplicate is a new authored semantic object, not a second projection
      // representation of the same canonical Entity.
      entity_ref: null,
      parent_ref: newParentRef,
      x: item.x + offset[0],
      y: item.y + offset[1],
    });
    refMap.set(ref, copyItem.id);

    for (const childRef of childrenByParent.get(ref) ?? []) {
      if (map.get(childRef)?.kind === 'item') copyOne(childRef, copyItem.id);
    }
    return copyItem;
  };

  return { root: copyOne(rootRef, null), refMap };
}

function translateTree(document, ref, dx, dy) {
  const map = index(document);
  const root = map.get(ref);
  if (!root || root.kind === 'link') throw new Error('move root must be FRAME, GROUP, BOX or ITEM');

  const deltaX = Number(dx);
  const deltaY = Number(dy);
  const refs = [ref, ...descendants(document, ref)];

  for (const memberRef of refs) {
    const found = map.get(memberRef);
    if (!found || found.kind === 'link') continue;
    const record = found.record;
    if (typeof record.x === 'number') record.x += deltaX;
    if (typeof record.y === 'number') record.y += deltaY;
  }
  return root.record;
}

function moveItem(document, ref, x, y) {
  const found = index(document).get(ref);
  if (found?.kind !== 'item') throw new Error('move target must be ITEM');
  const nextX = Number(x);
  const nextY = Number(y);
  return translateTree(document, ref, nextX - found.record.x, nextY - found.record.y);
}

function reorderRecord(document, ref, targetIndex, expectedKind) {
  const map = index(document);
  const found = map.get(ref);
  if (found?.kind !== expectedKind) throw new Error(`reorder target must be ${expectedKind.toUpperCase()}`);
  if (!found.record.parent_ref) throw new Error('reorder target must have parent_ref');

  const siblings = childrenOf(document, found.record.parent_ref)
    .filter(siblingRef => map.get(siblingRef)?.kind === expectedKind && siblingRef !== ref);
  const indexValue = Math.max(0, Math.min(Number(targetIndex), siblings.length));
  siblings.splice(indexValue, 0, ref);

  siblings.forEach((siblingRef, order) => {
    map.get(siblingRef).record.order = order;
  });
  return found.record;
}

function reorderItem(document, ref, targetIndex) {
  return reorderRecord(document, ref, targetIndex, 'item');
}

function reorderBox(document, ref, targetIndex) {
  return reorderRecord(document, ref, targetIndex, 'box');
}

function reparentItem(document, ref, parentRef) {
  const map = index(document);
  const found = map.get(ref);
  const parent = map.get(parentRef);
  if (found?.kind !== 'item' || parent?.kind !== 'item') throw new Error('mindmap REPARENT requires ITEM -> ITEM');
  if (ref === parentRef) throw new Error('item cannot parent itself');
  if (descendants(document, ref).includes(parentRef)) throw new Error('reparent would create containment cycle');

  const oldParent = found.record.parent_ref;
  found.record.parent_ref = parentRef;
  found.record.order = childrenOf(document, parentRef).filter(candidate => candidate !== ref).length;

  if (oldParent) {
    const oldSiblings = childrenOf(document, oldParent).filter(candidate => candidate !== ref);
    oldSiblings.forEach((siblingRef, order) => {
      const sibling = index(document).get(siblingRef);
      if (sibling?.kind === 'item') sibling.record.order = order;
    });
  }
  return found.record;
}

function linkType(linkTypeRef) {
  if (typeof linkTypeRef !== 'string' || !linkTypeRef) return null;
  return LINK_TYPES[linkTypeRef] ?? Object.freeze({
    id: linkTypeRef,
    label: linkTypeRef,
    color: '#6f86a5',
    generic: true,
  });
}

function assertLinkType(linkTypeRef) {
  if (typeof linkTypeRef !== 'string' || !linkTypeRef) {
    throw new Error('canonical link_type_ref must be a non-empty string');
  }
  return linkTypeRef;
}

function rowRef(parentRef, rowIndex) {
  return `${parentRef}:r${Number(rowIndex)}`;
}

function colRef(parentRef, colIndex) {
  return `${parentRef}:c${Number(colIndex)}`;
}

function cellRef(parentRef, rowIndex, colIndex) {
  return `${rowRef(parentRef, rowIndex)}:c${Number(colIndex)}`;
}

function remapReferences(document, refMap) {
  if (!(refMap instanceof Map) || !refMap.size) return refMap;
  const targets = [...refMap.values()];
  if (new Set(targets).size !== targets.length) throw new Error('ref remap target collision');

  for (const kind of KINDS) {
    for (const record of recordArray(document, kind)) {
      const originalId = record.id;
      if (refMap.has(originalId)) record.id = refMap.get(originalId);
    }
  }

  const mapValue = value => refMap.get(value) ?? value;
  for (const kind of CONTAINMENT_KINDS) {
    for (const record of recordArray(document, kind)) {
      if (record.parent_ref) record.parent_ref = mapValue(record.parent_ref);
    }
  }
  for (const box of document.boxes) {
    if (box.row_ref) box.row_ref = mapValue(box.row_ref);
    if (box.col_ref) box.col_ref = mapValue(box.col_ref);
    box.member_refs = box.member_refs.map(mapValue);
  }
  for (const link of document.links) {
    link.source_ref = mapValue(link.source_ref);
    link.target_ref = mapValue(link.target_ref);
  }
  // Link attachment state is projection state keyed by canonical Property
  // address. Structural record reindexing must remap only its record refs.
  for (const state of Object.values(document.link_projection_state ?? {})) {
    if (state.source_record_ref) state.source_record_ref = mapValue(state.source_record_ref);
    if (state.target_record_ref) state.target_record_ref = mapValue(state.target_record_ref);
    if (state.matrix_cell_ref) state.matrix_cell_ref = mapValue(state.matrix_cell_ref);
  }
  for (const projection of document.projections) {
    if (projection.frame_ref) projection.frame_ref = mapValue(projection.frame_ref);
    if (projection.group_ref) projection.group_ref = mapValue(projection.group_ref);
  }
  return refMap;
}

function directBoxes(document, parentRef, role = null) {
  const map = index(document);
  return childrenOf(document, parentRef)
    .map(ref => map.get(ref))
    .filter(found => found?.kind === 'box' && (role == null || found.record.role === role))
    .map(found => found.record);
}

function reindexLinearBoxes(document, parentRef, { role, prefix = 'r' } = {}) {
  const boxes = directBoxes(document, parentRef, role ?? null);
  const refMap = new Map();
  boxes.forEach((box, position) => {
    const nextRef = `${parentRef}:${prefix}${position}`;
    if (box.id !== nextRef) refMap.set(box.id, nextRef);
    box.order = position;
  });
  remapReferences(document, refMap);
  return refMap;
}

function reindexMatrix(document, matrixRef) {
  const rows = directBoxes(document, matrixRef, 'row');
  const columns = directBoxes(document, matrixRef, 'column');
  const refMap = new Map();
  const matrixDescendants = new Set(descendants(document, matrixRef));

  rows.forEach((row, position) => {
    const nextRef = rowRef(matrixRef, position);
    if (row.id !== nextRef) refMap.set(row.id, nextRef);
  });
  columns.forEach((column, position) => {
    const nextRef = colRef(matrixRef, position);
    if (column.id !== nextRef) refMap.set(column.id, nextRef);
  });

  const rowPosition = new Map(rows.map((row, position) => [row.id, position]));
  const colPosition = new Map(columns.map((column, position) => [column.id, position]));
  for (const cell of document.boxes.filter(box => box.role === 'cell' && matrixDescendants.has(box.id))) {
    const r = rowPosition.get(cell.row_ref);
    const c = colPosition.get(cell.col_ref);
    if (r == null || c == null) continue;
    const nextRef = cellRef(matrixRef, r, c);
    if (cell.id !== nextRef) refMap.set(cell.id, nextRef);
  }

  remapReferences(document, refMap);

  const map = index(document);
  const nextRows = directBoxes(document, matrixRef, 'row');
  const nextColumns = directBoxes(document, matrixRef, 'column');
  nextRows.forEach((row, position) => { row.order = position; });
  nextColumns.forEach((column, position) => { column.order = position; });

  for (const row of nextRows) {
    const cells = directBoxes(document, row.id, 'cell');
    cells.sort((a, b) => {
      const ac = nextColumns.findIndex(column => column.id === a.col_ref);
      const bc = nextColumns.findIndex(column => column.id === b.col_ref);
      return ac - bc;
    });
    cells.forEach((cell, position) => {
      cell.order = position;
      cell.row_ref = row.id;
    });
  }

  for (const column of nextColumns) {
    column.member_refs = nextRows
      .map(row => directBoxes(document, row.id, 'cell').find(cell => cell.col_ref === column.id)?.id)
      .filter(Boolean);
  }

  // Assert final identity uniqueness immediately after the atomic remap.
  index(document);
  return refMap;
}

function reindexSingleColumnTable(document, tableRef) {
  const rows = directBoxes(document, tableRef, 'row');
  const refMap = new Map();

  rows.forEach((row, position) => {
    const nextRowRef = rowRef(tableRef, position);
    if (row.id !== nextRowRef) refMap.set(row.id, nextRowRef);

    const field = directBoxes(document, row.id, 'field')[0];
    if (field) {
      const nextFieldRef = cellRef(tableRef, position, 0);
      if (field.id !== nextFieldRef) refMap.set(field.id, nextFieldRef);
    }
  });

  remapReferences(document, refMap);

  const nextRows = directBoxes(document, tableRef, 'row');
  const column = directBoxes(document, tableRef, 'column')[0] ?? null;
  nextRows.forEach((row, position) => {
    row.order = position;
    const field = directBoxes(document, row.id, 'field')[0];
    if (field) {
      field.order = 0;
      field.row_ref = row.id;
      field.col_ref = column?.id ?? colRef(tableRef, 0);
    }
  });

  if (column) {
    column.order = 0;
    column.member_refs = nextRows
      .map(row => directBoxes(document, row.id, 'field')[0]?.id)
      .filter(Boolean);
  }

  index(document);
  return refMap;
}

export const SsvgModel = Object.freeze({
  KINDS,
  LINK_TYPES,
  CROSS_PARENT_LINK_TYPES,
  collectionName,
  createDocument,
  index,
  containmentIndex,
  childrenOf,
  addFrame,
  addGroup,
  addBox,
  addItem,
  addLink,
  descendants,
  remove,
  duplicateItemTree,
  translateTree,
  moveItem,
  reorderItem,
  reorderBox,
  reparentItem,
  normalizeStroke,
  linkType,
  assertLinkType,
  rowRef,
  colRef,
  cellRef,
  remapReferences,
  directBoxes,
  reindexLinearBoxes,
  reindexMatrix,
  reindexSingleColumnTable,
});
