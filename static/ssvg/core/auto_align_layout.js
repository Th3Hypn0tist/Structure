// Projection-level auto alignment for hierarchical and flow graph views.
// output_anchor is projection state only. It chooses the visual output group.
// parent_ref / semantic LINKs remain the structural authority.

import { AutoAlignGraph } from './auto_align_graph.js';

const { SIDES, normalizeOutputAnchor } = AutoAlignGraph;

function itemRect(item, x, y) {
  return { x, y, w: Number(item.w ?? 150), h: Number(item.h ?? 48) };
}

function centeredLinearSlots(children, axis, gap) {
  if (!children.length) return [];
  const sizes = children.map(item => Number(axis === 'x' ? item.w ?? 150 : item.h ?? 48));
  const total = sizes.reduce((sum, size) => sum + size, 0) + gap * Math.max(0, children.length - 1);
  let cursor = -total / 2;
  return children.map((item, index) => {
    const size = sizes[index];
    const offset = cursor + size / 2;
    cursor += size + gap;
    return { item, x: axis === 'x' ? offset : 0, y: axis === 'y' ? offset : 0 };
  });
}

function gridSlots(children, mode, arrayWidth, gap) {
  if (!children.length) return [];
  const width = Math.max(1, Math.floor(Number(arrayWidth ?? 4) || 4));
  // array_width always means maximum nodes per visible row.
  const columnCount = Math.min(width, children.length);
  const rowCount = Math.ceil(children.length / columnCount);

  const cells = children.map((item, index) => {
    if (mode === 'top_down_array') {
      // Fill down a column first, then continue to the next column.
      return {
        item,
        row: index % rowCount,
        col: Math.floor(index / rowCount),
      };
    }
    // Fill a row left-to-right first, then continue to the next row.
    return {
      item,
      row: Math.floor(index / columnCount),
      col: index % columnCount,
    };
  });

  const columnWidths = Array.from({ length: columnCount }, () => 0);
  const rowHeights = Array.from({ length: rowCount }, () => 0);
  for (const cell of cells) {
    columnWidths[cell.col] = Math.max(columnWidths[cell.col], Number(cell.item.w ?? 150));
    rowHeights[cell.row] = Math.max(rowHeights[cell.row], Number(cell.item.h ?? 48));
  }

  const xCenters = [];
  const totalWidth = columnWidths.reduce((sum, value) => sum + value, 0) + gap * Math.max(0, columnCount - 1);
  let x = -totalWidth / 2;
  for (const value of columnWidths) {
    xCenters.push(x + value / 2);
    x += value + gap;
  }

  const yCenters = [];
  const totalHeight = rowHeights.reduce((sum, value) => sum + value, 0) + gap * Math.max(0, rowCount - 1);
  let y = -totalHeight / 2;
  for (const value of rowHeights) {
    yCenters.push(y + value / 2);
    y += value + gap;
  }

  return cells.map(cell => ({
    item: cell.item,
    x: xCenters[cell.col],
    y: yCenters[cell.row],
  }));
}

function sideSlots(children, side, settings, options) {
  if (!children.length) return [];

  const siblingGap = Number(options.siblingGap ?? 10);
  const horizontalGap = Number(options.horizontalGap ?? 190);
  const verticalGap = Number(options.verticalGap ?? 120);
  const base = {
    x: side === 'left' ? -horizontalGap : side === 'right' ? horizontalGap : 0,
    y: side === 'top' ? -verticalGap : side === 'bottom' ? verticalGap : 0,
  };

  let slots;
  if (settings.layout_mode === 'top_down_horizontal') {
    slots = centeredLinearSlots(children, 'x', siblingGap);
  } else if (settings.layout_mode === 'left_right_vertical') {
    slots = centeredLinearSlots(children, 'y', siblingGap);
  } else {
    slots = gridSlots(children, settings.layout_mode, settings.array_width, siblingGap);
  }

  return slots.map(slot => ({
    item: slot.item,
    dx: base.x + slot.x,
    dy: base.y + slot.y,
  }));
}

function layoutProjection(document, projection, grammar, options = {}) {
  const items = AutoAlignGraph.projectionItems(document, projection);
  const parentByChild = AutoAlignGraph.parentMap(document, projection, grammar, items);
  const children = AutoAlignGraph.childrenByParent(items, parentByChild);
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
      groups[normalizeOutputAnchor(child.output_anchor)].push(child);
    }

    for (const side of SIDES) {
      const [groupDx, groupDy] = AutoAlignGraph.childGroupPosition(projection, parent.id, side);
      const groupSettings = AutoAlignGraph.childGroupSettings(projection, parent.id, side);
      for (const slot of sideSlots(groups[side], side, groupSettings, options)) {
        const rect = itemRect(
          slot.item,
          parentRect.x + slot.dx + groupDx,
          parentRect.y + slot.dy + groupDy,
        );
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
  normalizeOutputAnchor,
  layoutProjection,
});
