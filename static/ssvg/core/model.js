// SSVG structural model.
// Geometry is projection state. Explicit structure lives in FRAME/GROUP/ITEM/LINK records.

const KINDS = Object.freeze(['frame', 'group', 'item', 'link']);
let sequence = 0;

function nextId(prefix) {
  sequence += 1;
  return `${prefix}_${String(sequence).padStart(4, '0')}`;
}

function clone(value) {
  return structuredClone(value);
}

function createDocument() {
  return {
    format: 'SSVG',
    version: '0.1',
    frames: [],
    groups: [],
    items: [],
    links: [],
    projections: [],
  };
}

function recordArray(document, kind) {
  if (!KINDS.includes(kind)) throw new Error(`unsupported SSVG primitive kind: ${kind}`);
  return document[`${kind}s`];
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

function addFrame(document, values = {}) {
  const frame = {
    id: values.id ?? nextId('frame'),
    kind: 'frame',
    parent_ref: values.parent_ref ?? null,
    split: values.split ?? null,
    ratio: Array.isArray(values.ratio) ? [...values.ratio] : null,
    gap: Number(values.gap ?? 12),
    padding: Number(values.padding ?? 12),
    children: Array.isArray(values.children) ? [...values.children] : [],
  };
  if (![null, 'h', 'v'].includes(frame.split)) throw new Error('frame.split must be null, h or v');
  document.frames.push(frame);
  attachChild(document, frame.parent_ref, frame.id);
  return frame;
}

function addGroup(document, values = {}) {
  const group = {
    id: values.id ?? nextId('group'),
    kind: 'group',
    projection_ref: values.projection_ref ?? null,
    parent_ref: values.parent_ref ?? null,
    label: values.label ?? '',
    children: Array.isArray(values.children) ? [...values.children] : [],
    x: Number(values.x ?? 0),
    y: Number(values.y ?? 0),
    w: Number(values.w ?? 0),
    h: Number(values.h ?? 0),
  };
  document.groups.push(group);
  attachChild(document, group.parent_ref, group.id);
  return group;
}

function addItem(document, values = {}) {
  const item = {
    id: values.id ?? nextId('item'),
    kind: 'item',
    projection_ref: values.projection_ref ?? null,
    parent_ref: values.parent_ref ?? null,
    item_type: values.item_type ?? 'node',
    label: values.label ?? 'Item',
    anchors: Array.isArray(values.anchors) ? [...values.anchors] : ['top', 'right', 'bottom', 'left'],
    children: Array.isArray(values.children) ? [...values.children] : [],
    x: Number(values.x ?? 0),
    y: Number(values.y ?? 0),
    w: Number(values.w ?? 150),
    h: Number(values.h ?? 48),
    data: values.data && typeof values.data === 'object' ? clone(values.data) : {},
  };
  document.items.push(item);
  attachChild(document, item.parent_ref, item.id);
  return item;
}

function addLink(document, values = {}) {
  if (!values.source_ref || !values.target_ref) throw new Error('link requires source_ref and target_ref');
  const map = index(document);
  if (map.get(values.source_ref)?.kind !== 'item' || map.get(values.target_ref)?.kind !== 'item') {
    throw new Error('SSVG LINK endpoints must be ITEM records');
  }
  const link = {
    id: values.id ?? nextId('link'),
    kind: 'link',
    projection_ref: values.projection_ref ?? null,
    source_ref: values.source_ref,
    target_ref: values.target_ref,
    link_type: values.link_type ?? 'relation',
    label: values.label ?? '',
  };
  document.links.push(link);
  return link;
}

function attachChild(document, parentRef, childRef) {
  if (!parentRef) return;
  const parent = index(document).get(parentRef)?.record;
  if (!parent || !Array.isArray(parent.children)) return;
  if (!parent.children.includes(childRef)) parent.children.push(childRef);
}

function descendants(document, rootRef) {
  const map = index(document);
  const result = [];
  const visit = ref => {
    const record = map.get(ref)?.record;
    if (!record || !Array.isArray(record.children)) return;
    for (const childRef of record.children) {
      result.push(childRef);
      visit(childRef);
    }
  };
  visit(rootRef);
  return result;
}

function remove(document, ref) {
  const map = index(document);
  const found = map.get(ref);
  if (!found) return false;
  const refs = new Set([ref, ...descendants(document, ref)]);

  for (const kind of ['frame', 'group', 'item']) {
    document[`${kind}s`] = document[`${kind}s`].filter(record => !refs.has(record.id));
    for (const record of document[`${kind}s`]) {
      if (Array.isArray(record.children)) record.children = record.children.filter(childRef => !refs.has(childRef));
    }
  }
  document.links = document.links.filter(link => !refs.has(link.source_ref) && !refs.has(link.target_ref) && !refs.has(link.id));
  return true;
}

function duplicateItemTree(document, rootRef, offset = [28, 28]) {
  const map = index(document);
  const root = map.get(rootRef);
  if (root?.kind !== 'item') throw new Error('duplicate root must be ITEM');

  const refMap = new Map();
  const copyOne = (ref, newParentRef = null) => {
    const source = index(document).get(ref);
    if (source?.kind !== 'item') return null;
    const item = source.record;
    const copyItem = addItem(document, {
      ...clone(item),
      id: undefined,
      parent_ref: newParentRef,
      children: [],
      x: item.x + offset[0],
      y: item.y + offset[1],
    });
    refMap.set(ref, copyItem.id);
    for (const childRef of item.children ?? []) copyOne(childRef, copyItem.id);
    return copyItem;
  };
  return { root: copyOne(rootRef, null), refMap };
}

function translateTree(document, ref, dx, dy) {
  const map = index(document);
  const root = map.get(ref);
  if (!root || root.kind === 'link') throw new Error('move root must be FRAME, GROUP or ITEM');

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

export const SsvgModel = Object.freeze({
  createDocument,
  index,
  addFrame,
  addGroup,
  addItem,
  addLink,
  descendants,
  remove,
  duplicateItemTree,
  translateTree,
  moveItem,
});
