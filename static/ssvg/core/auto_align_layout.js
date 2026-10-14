// Projection-level auto alignment for side-aware FloatingGraph views.
//
// Layout is a projection concern. Canonical Links define topology; this module
// builds a visual spanning forest and lays it out with a three-step model:
//
//   1. measure each child subtree,
//   2. pack measured subtrees inside each parent-local ChildGroup,
//   3. place the complete ChildGroup outside the requested parent side.
//
// child_group_position is applied only after default group placement, so dragging
// a group is a pure projection transform over an otherwise deterministic layout.

import { AutoAlignGraph } from './auto_align_graph.js';

const { SIDES, normalizeOutputAnchor } = AutoAlignGraph;

function itemRect(item, x = 0, y = 0) {
  return { x, y, w: Number(item.w ?? 150), h: Number(item.h ?? 48) };
}

function rectBounds(rect) {
  return {
    left: rect.x - rect.w / 2,
    right: rect.x + rect.w / 2,
    top: rect.y - rect.h / 2,
    bottom: rect.y + rect.h / 2,
  };
}

function emptyBounds() {
  return { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
}

function includeBounds(target, source, dx = 0, dy = 0) {
  target.left = Math.min(target.left, source.left + dx);
  target.right = Math.max(target.right, source.right + dx);
  target.top = Math.min(target.top, source.top + dy);
  target.bottom = Math.max(target.bottom, source.bottom + dy);
  return target;
}

function normalizedBounds(bounds) {
  if (!Number.isFinite(bounds.left)) return { left: 0, right: 0, top: 0, bottom: 0 };
  return bounds;
}

function shiftTreeInto(targetPositions, tree, dx, dy) {
  for (const [ref, rect] of tree.positions) {
    targetPositions.set(ref, {
      x: rect.x + dx,
      y: rect.y + dy,
      w: rect.w,
      h: rect.h,
    });
  }
}

function packLinear(entries, axis, gap) {
  if (!entries.length) return { placements: [], bounds: normalizedBounds(emptyBounds()) };

  const placements = [];
  let previousEnd = null;

  for (const entry of entries) {
    const bounds = entry.tree.bounds;
    let x = 0;
    let y = 0;

    if (axis === 'y') {
      const start = bounds.top;
      y = previousEnd == null ? -start : previousEnd + gap - start;
      previousEnd = bounds.bottom + y;
    } else {
      const start = bounds.left;
      x = previousEnd == null ? -start : previousEnd + gap - start;
      previousEnd = bounds.right + x;
    }
    placements.push({ ...entry, x, y });
  }

  // Keep the immediate child roots on one orthogonal axis while centering the
  // complete packed run along its stacking axis.
  const run = emptyBounds();
  for (const placement of placements) {
    includeBounds(run, placement.tree.bounds, placement.x, placement.y);
  }
  const center = axis === 'y'
    ? (run.top + run.bottom) / 2
    : (run.left + run.right) / 2;

  for (const placement of placements) {
    if (axis === 'y') placement.y -= center;
    else placement.x -= center;
  }

  const bounds = emptyBounds();
  for (const placement of placements) {
    includeBounds(bounds, placement.tree.bounds, placement.x, placement.y);
  }
  return { placements, bounds: normalizedBounds(bounds) };
}

function packArray(entries, mode, arrayWidth, gap) {
  if (!entries.length) return { placements: [], bounds: normalizedBounds(emptyBounds()) };

  const width = Math.max(1, Math.floor(Number(arrayWidth ?? 4) || 4));
  const columnCount = Math.min(width, entries.length);
  const rowCount = Math.ceil(entries.length / columnCount);

  const cells = entries.map((entry, index) => {
    if (mode === 'top_down_array') {
      // Fill down first, then continue in the next column.
      return {
        entry,
        row: index % rowCount,
        col: Math.floor(index / rowCount),
      };
    }
    // Fill left-to-right first, then continue in the next row.
    return {
      entry,
      row: Math.floor(index / columnCount),
      col: index % columnCount,
    };
  });

  const columnWidths = Array.from({ length: columnCount }, () => 0);
  const rowHeights = Array.from({ length: rowCount }, () => 0);
  for (const cell of cells) {
    const bounds = cell.entry.tree.bounds;
    columnWidths[cell.col] = Math.max(columnWidths[cell.col], bounds.right - bounds.left);
    rowHeights[cell.row] = Math.max(rowHeights[cell.row], bounds.bottom - bounds.top);
  }

  const xCenters = [];
  const totalWidth = columnWidths.reduce((sum, value) => sum + value, 0)
    + gap * Math.max(0, columnCount - 1);
  let xCursor = -totalWidth / 2;
  for (const value of columnWidths) {
    xCenters.push(xCursor + value / 2);
    xCursor += value + gap;
  }

  const yCenters = [];
  const totalHeight = rowHeights.reduce((sum, value) => sum + value, 0)
    + gap * Math.max(0, rowCount - 1);
  let yCursor = -totalHeight / 2;
  for (const value of rowHeights) {
    yCenters.push(yCursor + value / 2);
    yCursor += value + gap;
  }

  const placements = cells.map(cell => {
    const bounds = cell.entry.tree.bounds;
    const boundsCenterX = (bounds.left + bounds.right) / 2;
    const boundsCenterY = (bounds.top + bounds.bottom) / 2;
    return {
      ...cell.entry,
      x: xCenters[cell.col] - boundsCenterX,
      y: yCenters[cell.row] - boundsCenterY,
    };
  });

  const bounds = emptyBounds();
  for (const placement of placements) {
    includeBounds(bounds, placement.tree.bounds, placement.x, placement.y);
  }
  return { placements, bounds: normalizedBounds(bounds) };
}

function packChildGroup(entries, settings, options = {}) {
  const siblingGap = Number(options.siblingGap ?? 18);
  if (settings.layout_mode === 'top_down_horizontal') {
    // "Horizontal" names the visible sibling row orientation from the original
    // Structure UI: children progress top-to-bottom.
    return packLinear(entries, 'y', siblingGap);
  }
  if (settings.layout_mode === 'left_right_vertical') {
    // "Vertical" names the visible sibling column orientation: left-to-right.
    return packLinear(entries, 'x', siblingGap);
  }
  return packArray(entries, settings.layout_mode, settings.array_width, siblingGap);
}

function placeGroupOutsideParent(parent, side, packedBounds, options = {}) {
  const horizontalGap = Number(options.horizontalGap ?? 40);
  const verticalGap = Number(options.verticalGap ?? 72);
  const parentBounds = rectBounds(parent);

  if (side === 'left') {
    return { x: parentBounds.left - horizontalGap - packedBounds.right, y: 0 };
  }
  if (side === 'right') {
    return { x: parentBounds.right + horizontalGap - packedBounds.left, y: 0 };
  }
  if (side === 'top') {
    return { x: 0, y: parentBounds.top - verticalGap - packedBounds.bottom };
  }
  return { x: 0, y: parentBounds.bottom + verticalGap - packedBounds.top };
}

function measureTree(item, childrenByParent, projection, options, stack = new Set()) {
  if (stack.has(item.id)) {
    // parentMap normally guarantees an acyclic visual forest. Keep this guard so
    // malformed projection state cannot recurse forever.
    const rect = itemRect(item, 0, 0);
    return {
      positions: new Map([[item.id, rect]]),
      bounds: rectBounds(rect),
    };
  }

  const nextStack = new Set(stack);
  nextStack.add(item.id);

  const rootRect = itemRect(item, 0, 0);
  const positions = new Map([[item.id, rootRect]]);
  const bounds = rectBounds(rootRect);

  const grouped = Object.fromEntries(SIDES.map(side => [side, []]));
  for (const child of childrenByParent.get(item.id) ?? []) {
    grouped[normalizeOutputAnchor(child.output_anchor)].push(child);
  }

  for (const side of SIDES) {
    const children = grouped[side];
    if (!children.length) continue;

    const entries = children.map(child => ({
      item: child,
      tree: measureTree(child, childrenByParent, projection, options, nextStack),
    }));
    const settings = AutoAlignGraph.childGroupSettings(projection, item.id, side);
    const packed = packChildGroup(entries, settings, options);
    const defaultOffset = placeGroupOutsideParent(rootRect, side, packed.bounds, options);
    const [manualX, manualY] = AutoAlignGraph.childGroupPosition(projection, item.id, side);
    const groupX = defaultOffset.x + manualX;
    const groupY = defaultOffset.y + manualY;

    for (const placement of packed.placements) {
      const child = placement.item;
      const authored = Array.isArray(child.auto_align_position)
        && child.auto_align_position.length >= 2
        ? [Number(child.auto_align_position[0]), Number(child.auto_align_position[1])]
        : null;
      const hasChildren = (childrenByParent.get(child.id) ?? []).length > 0;

      let dx = groupX + placement.x;
      let dy = groupY + placement.y;

      if (authored) {
        if (hasChildren) {
          // A branch node anchors a whole subtree. Auto Align owns only sibling
          // order; both positional axes remain authored so branches can be
          // pulled apart without snapping back together.
          dx = authored[0] + manualX;
          dy = authored[1] + manualY;
        } else if (side === 'left' || side === 'right') {
          // Leaf nodes stay aligned on the radial X axis while retaining their
          // authored Y position inside the ordered sibling group.
          dy = authored[1] + manualY;
        } else {
          // Top/bottom groups mirror the policy: radial Y stays aligned and the
          // authored X position remains free.
          dx = authored[0] + manualX;
        }
      }

      shiftTreeInto(positions, placement.tree, dx, dy);
      includeBounds(bounds, placement.tree.bounds, dx, dy);
    }
  }

  return { positions, bounds: normalizedBounds(bounds) };
}

function placeRootTrees(rootTrees, projection) {
  const geometry = new Map();
  if (!rootTrees.length) return geometry;

  const origin = Array.isArray(projection?.origin) ? projection.origin : [0, 0];

  for (const { item, tree } of rootTrees) {
    // Auto-align may arrange descendants of a root, but it must not invent a
    // relationship between disconnected roots. The projection master follows
    // projection.origin; every other disconnected root keeps its authored
    // projection position.
    const isMaster = item.id === projection?.root_ref;
    const rootX = isMaster ? Number(origin[0] ?? 0) : Number(item.x ?? 0);
    const rootY = isMaster ? Number(origin[1] ?? 0) : Number(item.y ?? 0);
    shiftTreeInto(geometry, tree, rootX, rootY);
  }

  return geometry;
}

function layoutProjection(document, projection, grammar, options = {}) {
  const items = AutoAlignGraph.projectionItems(document, projection);
  const parentByChild = AutoAlignGraph.parentMap(document, projection, grammar, items);
  const childrenByParent = AutoAlignGraph.childrenByParent(items, parentByChild);
  const roots = items
    .filter(item => !parentByChild.has(item.id))
    .sort(AutoAlignGraph.compareItems);

  const rootTrees = roots.map(item => ({
    item,
    tree: measureTree(item, childrenByParent, projection, options),
  }));
  const geometry = placeRootTrees(rootTrees, projection);

  for (const item of items) {
    if (!geometry.has(item.id)) {
      throw new Error(`Auto Align spanning forest did not place item: ${item.id}`);
    }
  }

  return geometry;
}

export const AutoAlignLayout = Object.freeze({
  SIDES,
  normalizeOutputAnchor,
  rectBounds,
  packChildGroup,
  placeGroupOutsideParent,
  layoutProjection,
});
