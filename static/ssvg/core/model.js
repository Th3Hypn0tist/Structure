// SSVG structural model.
// Geometry is projection state. Explicit structure lives in FRAME/GROUP/ITEM/LINK records.
// Containment has one source of truth: parent_ref on FRAME/GROUP/ITEM.
// Child/member sets are always derived from structure, never stored separately.

const KINDS = Object.freeze(['frame', 'group', 'item', 'link']);
const CONTAINMENT_KINDS = Object.freeze(['frame', 'group', 'item']);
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
    throw new Error(`parent_ref must resolve to FRAME, GROUP or ITEM: ${parentRef}`);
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
    x: Number(values.x ?? 0),
    y: Number(values.y ?? 0),
    w: Number(values.w ?? 0),
    h: Number(values.h ?? 0),
  };
  document.groups.push(group);
  return group;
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
    x: Number(values.x ?? 0),
    y: Number(values.y ?? 0),
    w: Number(values.w ?? 150),
    h: Number(values.h ?? 48),
    data: values.data && typeof values.data === 'object' ? clone(values.data) : {},
  };
  document.items.push(item);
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
    document[`${kind}s`] = document[`${kind}s`].filter(record => !refs.has(record.id));
  }
  document.links = document.links.filter(link => !refs.has(link.source_ref) && !refs.has(link.target_ref) && !refs.has(link.id));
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

function reorderItem(document, ref, targetIndex) {
  const map = index(document);
  const found = map.get(ref);
  if (found?.kind !== 'item') throw new Error('reorder target must be ITEM');
  if (!found.record.parent_ref) throw new Error('reorder target must have parent_ref');

  const siblings = childrenOf(document, found.record.parent_ref)
    .filter(siblingRef => map.get(siblingRef)?.kind === 'item' && siblingRef !== ref);
  const indexValue = Math.max(0, Math.min(Number(targetIndex), siblings.length));
  siblings.splice(indexValue, 0, ref);

  siblings.forEach((siblingRef, order) => {
    map.get(siblingRef).record.order = order;
  });
  return found.record;
}

export const SsvgModel = Object.freeze({
  createDocument,
  index,
  containmentIndex,
  childrenOf,
  addFrame,
  addGroup,
  addItem,
  addLink,
  descendants,
  remove,
  duplicateItemTree,
  translateTree,
  moveItem,
  reorderItem,
});
