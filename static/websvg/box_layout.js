// Deterministic WebSVG box layout.
// Phase 1: MEASURE bottom-up.
// Phase 2: ARRANGE top-down.
// BOX identity and relationships are semantic; x/y/w/h are projection geometry.

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function paddingOf(layout = {}) {
  const value = layout.padding ?? 0;
  if (typeof value === 'number') {
    return { top: value, right: value, bottom: value, left: value };
  }
  return {
    top: asNumber(value?.top),
    right: asNumber(value?.right),
    bottom: asNumber(value?.bottom),
    left: asNumber(value?.left),
  };
}

function isReferenceBox(record) {
  return record?.kind === 'box' && record.layout?.reference === true;
}

function intrinsicSize(record) {
  if (record.kind === 'item') {
    return { w: Math.max(1, asNumber(record.w, 150)), h: Math.max(1, asNumber(record.h, 48)) };
  }
  const layout = record.layout ?? {};
  const width = typeof layout.width === 'number' ? layout.width : layout.min_width;
  const height = typeof layout.height === 'number' ? layout.height : layout.min_height;
  return {
    w: Math.max(1, asNumber(width, 1)),
    h: Math.max(1, asNumber(height, 1)),
  };
}

function flowChildren(document, box, map) {
  return document.boxes
    .filter(child => child.parent_ref === box.id && !isReferenceBox(child))
    .concat(document.items.filter(child => child.parent_ref === box.id))
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id)));
}

function measureRecord(document, record, map, measurements, visiting) {
  if (measurements.has(record.id)) return measurements.get(record.id);
  if (visiting.has(record.id)) throw new Error(`BOX layout cycle at ${record.id}`);
  visiting.add(record.id);

  if (record.kind === 'item') {
    const size = intrinsicSize(record);
    measurements.set(record.id, size);
    visiting.delete(record.id);
    return size;
  }

  const layout = record.layout ?? {};
  const children = flowChildren(document, record, map);
  const childSizes = children.map(child => measureRecord(document, child, map, measurements, visiting));
  const padding = paddingOf(layout);
  const gap = Math.max(0, asNumber(layout.gap));
  const direction = layout.direction ?? 'column';

  let contentW = 0;
  let contentH = 0;
  if (children.length) {
    if (direction === 'row') {
      contentW = childSizes.reduce((sum, size) => sum + size.w, 0) + gap * Math.max(0, childSizes.length - 1);
      contentH = Math.max(...childSizes.map(size => size.h));
    } else if (direction === 'column') {
      contentW = Math.max(...childSizes.map(size => size.w));
      contentH = childSizes.reduce((sum, size) => sum + size.h, 0) + gap * Math.max(0, childSizes.length - 1);
    } else {
      contentW = Math.max(...childSizes.map(size => size.w));
      contentH = Math.max(...childSizes.map(size => size.h));
    }
  }

  const intrinsic = intrinsicSize(record);
  const measured = {
    w: typeof layout.width === 'number'
      ? Math.max(1, layout.width)
      : Math.max(intrinsic.w, contentW + padding.left + padding.right),
    h: typeof layout.height === 'number'
      ? Math.max(1, layout.height)
      : Math.max(intrinsic.h, contentH + padding.top + padding.bottom),
  };

  measurements.set(record.id, measured);
  visiting.delete(record.id);
  return measured;
}

function arrangeRecord(document, record, rect, map, measurements, geometry) {
  geometry.set(record.id, { ...rect });
  if (record.kind !== 'box') return;

  const layout = record.layout ?? {};
  const children = flowChildren(document, record, map);
  if (!children.length) return;

  const padding = paddingOf(layout);
  const gap = Math.max(0, asNumber(layout.gap));
  const direction = layout.direction ?? 'column';
  const inner = {
    x: rect.x,
    y: rect.y,
    w: Math.max(0, rect.w - padding.left - padding.right),
    h: Math.max(0, rect.h - padding.top - padding.bottom),
  };

  if (direction === 'row') {
    const total = children.reduce((sum, child) => sum + measurements.get(child.id).w, 0) + gap * Math.max(0, children.length - 1);
    let cursor = rect.x - rect.w / 2 + padding.left + Math.max(0, (inner.w - total) / 2);
    for (const child of children) {
      const size = measurements.get(child.id);
      const childRect = { x: cursor + size.w / 2, y: rect.y, w: size.w, h: size.h };
      arrangeRecord(document, child, childRect, map, measurements, geometry);
      cursor += size.w + gap;
    }
    return;
  }

  if (direction === 'column') {
    const total = children.reduce((sum, child) => sum + measurements.get(child.id).h, 0) + gap * Math.max(0, children.length - 1);
    let cursor = rect.y - rect.h / 2 + padding.top + Math.max(0, (inner.h - total) / 2);
    for (const child of children) {
      const size = measurements.get(child.id);
      const childRect = { x: rect.x, y: cursor + size.h / 2, w: size.w, h: size.h };
      arrangeRecord(document, child, childRect, map, measurements, geometry);
      cursor += size.h + gap;
    }
    return;
  }

  for (const child of children) {
    const size = measurements.get(child.id);
    arrangeRecord(document, child, { x: rect.x, y: rect.y, w: size.w, h: size.h }, map, measurements, geometry);
  }
}

function unionRects(rects) {
  if (!rects.length) return null;
  const left = Math.min(...rects.map(rect => rect.x - rect.w / 2));
  const right = Math.max(...rects.map(rect => rect.x + rect.w / 2));
  const top = Math.min(...rects.map(rect => rect.y - rect.h / 2));
  const bottom = Math.max(...rects.map(rect => rect.y + rect.h / 2));
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top };
}

function layoutProjection(document, projection) {
  const map = new Map([
    ...document.boxes.map(record => [record.id, record]),
    ...document.items.map(record => [record.id, record]),
  ]);
  const measurements = new Map();
  const geometry = new Map();

  const roots = document.boxes
    .filter(box => box.projection_ref === projection.id && box.parent_ref === projection.group_ref && !isReferenceBox(box))
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));

  for (const root of roots) {
    const size = measureRecord(document, root, map, measurements, new Set());
    const origin = Array.isArray(projection.origin) ? projection.origin : [0, 0];
    arrangeRecord(document, root, { x: asNumber(origin[0]), y: asNumber(origin[1]), w: size.w, h: size.h }, map, measurements, geometry);
  }

  // Reference BOXes are structural selectors (for example MATRIX:c1). They do not
  // participate in containment layout; their geometry is the union of member BOXes.
  for (const box of document.boxes.filter(candidate => candidate.projection_ref === projection.id && isReferenceBox(candidate))) {
    const members = box.member_refs.map(ref => geometry.get(ref)).filter(Boolean);
    const rect = unionRects(members);
    if (rect) geometry.set(box.id, rect);
  }

  return geometry;
}

export const BoxLayout = Object.freeze({
  paddingOf,
  intrinsicSize,
  layoutProjection,
  unionRects,
});
