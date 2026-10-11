// Projection-level auto alignment for hierarchical and flow graph views.
// layout_side is projection state, never semantic containment.
// parent_ref / semantic LINKs remain the structural authority.

const SIDES = Object.freeze(['left', 'right', 'top', 'bottom']);

function normalizeSide(value) {
  return SIDES.includes(value) ? value : 'right';
}

function itemRect(item, x, y) {
  return { x, y, w: Number(item.w ?? 150), h: Number(item.h ?? 48) };
}

function buildParentMap(document, projection, grammar, items) {
  const byId = new Map(items.map(item => [item.id, item]));
  const parentByChild = new Map();

  if (grammar.auto_align?.parent_source === 'parent_ref') {
    for (const item of items) {
      if (byId.has(item.parent_ref)) parentByChild.set(item.id, item.parent_ref);
    }
    return parentByChild;
  }

  if (grammar.auto_align?.parent_source === 'flow_link') {
    const links = document.links
      .filter(link => link.projection_ref === projection.id && link.link_type === 'flow')
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));

    for (const link of links) {
      if (!byId.has(link.source_ref) || !byId.has(link.target_ref)) continue;
      if (!parentByChild.has(link.target_ref)) parentByChild.set(link.target_ref, link.source_ref);
    }
  }

  return parentByChild;
}

function childrenByParent(items, parentByChild) {
  const result = new Map();
  for (const item of items) {
    const parentRef = parentByChild.get(item.id);
    if (!parentRef) continue;
    if (!result.has(parentRef)) result.set(parentRef, []);
    result.get(parentRef).push(item);
  }
  for (const list of result.values()) {
    list.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id)));
  }
  return result;
}

function sideSlots(children, side, options) {
  const count = children.length;
  if (!count) return [];

  const siblingGap = Number(options.siblingGap ?? 10);
  const horizontalGap = Number(options.horizontalGap ?? 190);
  const verticalGap = Number(options.verticalGap ?? 120);

  if (side === 'left' || side === 'right') {
    const heights = children.map(item => Number(item.h ?? 48));
    const total = heights.reduce((sum, height) => sum + height, 0) + siblingGap * Math.max(0, count - 1);
    let cursor = -total / 2;
    return children.map((item, index) => {
      const height = heights[index];
      const y = cursor + height / 2;
      cursor += height + siblingGap;
      return {
        item,
        dx: side === 'left' ? -horizontalGap : horizontalGap,
        dy: y,
      };
    });
  }

  const widths = children.map(item => Number(item.w ?? 150));
  const total = widths.reduce((sum, width) => sum + width, 0) + siblingGap * Math.max(0, count - 1);
  let cursor = -total / 2;
  return children.map((item, index) => {
    const width = widths[index];
    const x = cursor + width / 2;
    cursor += width + siblingGap;
    return {
      item,
      dx: x,
      dy: side === 'top' ? -verticalGap : verticalGap,
    };
  });
}

function layoutProjection(document, projection, grammar, options = {}) {
  const items = document.items.filter(item => item.projection_ref === projection.id);
  const byId = new Map(items.map(item => [item.id, item]));
  const parentByChild = buildParentMap(document, projection, grammar, items);
  const children = childrenByParent(items, parentByChild);
  const roots = items
    .filter(item => !parentByChild.has(item.id))
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id)));

  const geometry = new Map();
  const origin = Array.isArray(projection.origin) ? projection.origin : [0, 0];
  const visited = new Set();

  const placeChildren = (parent, parentRect) => {
    if (visited.has(parent.id)) return;
    visited.add(parent.id);

    const groups = { left: [], right: [], top: [], bottom: [] };
    for (const child of children.get(parent.id) ?? []) {
      groups[normalizeSide(child.layout_side)].push(child);
    }

    for (const side of SIDES) {
      for (const slot of sideSlots(groups[side], side, options)) {
        const rect = itemRect(slot.item, parentRect.x + slot.dx, parentRect.y + slot.dy);
        geometry.set(slot.item.id, rect);
        placeChildren(slot.item, rect);
      }
    }
  };

  roots.forEach((root, index) => {
    const rootX = origin[0] + index * Number(options.rootGap ?? 260);
    const rootY = origin[1];
    const rect = itemRect(root, rootX, rootY);
    geometry.set(root.id, rect);
    placeChildren(root, rect);
  });

  // Cycles or disconnected graph fragments keep their stored projection geometry.
  for (const item of items) {
    if (!geometry.has(item.id)) geometry.set(item.id, itemRect(item, Number(item.x ?? 0), Number(item.y ?? 0)));
  }

  return geometry;
}

export const AutoAlignLayout = Object.freeze({
  SIDES,
  normalizeSide,
  layoutProjection,
});
