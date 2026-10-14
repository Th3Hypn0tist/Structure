// Node-local Auto Align for side-aware FloatingGraph views.
//
// Canonical Links define topology. Layout owns only projection geometry:
//   - output_anchor selects one parent-side child group,
//   - child_group_position is the layout-handle translation,
//   - auto_align_enabled is node-local sibling-axis participation,
//   - auto_align_position is authored local position.
//
// Auto Align may solve only the sibling axis:
//   top/bottom => X
//   left/right => Y
// The orthogonal axis is always authored. OFF siblings remain fixed anchors in
// the same sequence; ON siblings interpolate between every adjacent OFF pair.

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

function siblingAxis(side) {
  return side === 'top' || side === 'bottom' ? 'x' : 'y';
}

function axisSize(item, axis) {
  return axis === 'x' ? Number(item.w ?? 150) : Number(item.h ?? 48);
}

function defaultSiblingCoordinates(children, side, gap = 18) {
  const axis = siblingAxis(side);
  if (!children.length) return [];

  const coords = [];
  let cursor = 0;
  for (let index = 0; index < children.length; index += 1) {
    const size = axisSize(children[index], axis);
    if (index === 0) {
      coords.push(size / 2);
      cursor = size;
      continue;
    }
    const previousSize = axisSize(children[index - 1], axis);
    const next = coords[index - 1] + previousSize / 2 + Number(gap) + size / 2;
    coords.push(next);
    cursor = next + size / 2;
  }

  const firstEdge = coords[0] - axisSize(children[0], axis) / 2;
  const last = children.length - 1;
  const lastEdge = coords[last] + axisSize(children[last], axis) / 2;
  const center = (firstEdge + lastEdge) / 2;
  return coords.map(value => value - center);
}

function authoredLocal(child, fallback) {
  const value = child.auto_align_position;
  if (Array.isArray(value) && value.length >= 2) {
    return [Number(value[0]), Number(value[1])];
  }
  return [Number(fallback[0]), Number(fallback[1])];
}

function interpolateAlignedAxis(children, authored, defaultAxis, side) {
  const axis = siblingAxis(side);
  const axisIndex = axis === 'x' ? 0 : 1;
  const fixed = [];

  children.forEach((child, index) => {
    if (child.auto_align_enabled !== true) {
      fixed.push({ index, value: authored[index][axisIndex] });
    }
  });

  if (fixed.length === 0) return [...defaultAxis];

  if (fixed.length === 1) {
    const anchor = fixed[0];
    const delta = anchor.value - defaultAxis[anchor.index];
    return defaultAxis.map(value => value + delta);
  }

  const result = new Array(children.length);
  for (const anchor of fixed) result[anchor.index] = anchor.value;

  const solveSegment = (left, right) => {
    const indexSpan = right.index - left.index;
    const slope = (right.value - left.value) / indexSpan;
    for (let index = left.index + 1; index < right.index; index += 1) {
      result[index] = left.value + slope * (index - left.index);
    }
    return slope;
  };

  const segmentSlopes = [];
  for (let index = 0; index < fixed.length - 1; index += 1) {
    segmentSlopes.push(solveSegment(fixed[index], fixed[index + 1]));
  }

  const first = fixed[0];
  const firstSlope = segmentSlopes[0];
  for (let index = first.index - 1; index >= 0; index -= 1) {
    result[index] = first.value - firstSlope * (first.index - index);
  }

  const last = fixed[fixed.length - 1];
  const lastSlope = segmentSlopes[segmentSlopes.length - 1];
  for (let index = last.index + 1; index < children.length; index += 1) {
    result[index] = last.value + lastSlope * (index - last.index);
  }

  return result;
}

function rectanglesOverlap(a, b) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2
    && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
}

function assertNoOverlap(children, positions, transientFreeRef = null) {
  for (let a = 0; a < children.length; a += 1) {
    for (let b = a + 1; b < children.length; b += 1) {
      if (
        transientFreeRef
        && (children[a].id === transientFreeRef || children[b].id === transientFreeRef)
      ) {
        continue;
      }
      const ra = itemRect(children[a], positions[a][0], positions[a][1]);
      const rb = itemRect(children[b], positions[b][0], positions[b][1]);
      if (rectanglesOverlap(ra, rb)) {
        throw new Error(
          `Auto Align node overlap: ${children[a].id} / ${children[b].id}`,
        );
      }
    }
  }
}

function placeGroupOutsideParent(parent, side, children, options = {}) {
  const horizontalGap = Number(options.horizontalGap ?? 40);
  const verticalGap = Number(options.verticalGap ?? 72);
  const maxWidth = Math.max(...children.map(child => Number(child.w ?? 150)));
  const maxHeight = Math.max(...children.map(child => Number(child.h ?? 48)));

  if (side === 'left') return { x: -(parent.w + maxWidth) / 2 - horizontalGap, y: 0 };
  if (side === 'right') return { x: (parent.w + maxWidth) / 2 + horizontalGap, y: 0 };
  if (side === 'top') return { x: 0, y: -(parent.h + maxHeight) / 2 - verticalGap };
  return { x: 0, y: (parent.h + maxHeight) / 2 + verticalGap };
}

function solveChildGroup(children, side, parentRect, projection, parentRef, options = {}) {
  const axis = siblingAxis(side);
  const axisIndex = axis === 'x' ? 0 : 1;
  const otherIndex = axis === 'x' ? 1 : 0;
  const defaultAxis = defaultSiblingCoordinates(
    children,
    side,
    Number(options.siblingGap ?? 18),
  );
  const radial = placeGroupOutsideParent(parentRect, side, children, options);

  const fallback = children.map((child, index) => {
    const point = [radial.x, radial.y];
    point[axisIndex] = defaultAxis[index];
    return point;
  });
  const authored = children.map((child, index) => authoredLocal(child, fallback[index]));
  const alignmentChildren = options.transientFreeRef
    ? children.map(child => child.id === options.transientFreeRef
      ? { ...child, auto_align_enabled: false }
      : child)
    : children;
  const solvedAxis = interpolateAlignedAxis(alignmentChildren, authored, defaultAxis, side);
  const [groupX, groupY] = AutoAlignGraph.childGroupPosition(projection, parentRef, side);

  const positions = children.map((child, index) => {
    const local = [authored[index][0], authored[index][1]];
    const transientFree = child.id === options.transientFreeRef;
    if (child.auto_align_enabled === true && !transientFree) local[axisIndex] = solvedAxis[index];
    // OFF nodes keep authored sibling-axis coordinate. Both ON and OFF nodes
    // keep the authored orthogonal coordinate.
    const worldLocal = [
      local[0] + groupX,
      local[1] + groupY,
    ];
    return worldLocal;
  });

  assertNoOverlap(children, positions, options.transientFreeRef ?? null);
  return positions;
}

function packAutoAlignedSubtrees(children, childTrees, side, positions, gap = 18, transientFreeRef = null) {
  if (
    children.length < 2
    || children.some(child => child.id === transientFreeRef)
    || !children.every(child => child.auto_align_enabled === true)
  ) {
    return positions;
  }

  const axis = siblingAxis(side);
  const minKey = axis === 'x' ? 'left' : 'top';
  const maxKey = axis === 'x' ? 'right' : 'bottom';
  const axisIndex = axis === 'x' ? 0 : 1;

  let cursor = 0;
  const packed = positions.map(point => [...point]);
  let firstEdge = null;
  let lastEdge = null;

  for (let index = 0; index < children.length; index += 1) {
    const bounds = childTrees[index].bounds;
    const localMin = Number(bounds[minKey]);
    const localMax = Number(bounds[maxKey]);
    const axisPosition = cursor - localMin;
    packed[index][axisIndex] = axisPosition;

    const edgeMin = axisPosition + localMin;
    const edgeMax = axisPosition + localMax;
    if (firstEdge == null) firstEdge = edgeMin;
    lastEdge = edgeMax;
    cursor = edgeMax + Number(gap);
  }

  const center = (Number(firstEdge ?? 0) + Number(lastEdge ?? 0)) / 2;
  for (const point of packed) point[axisIndex] -= center;
  return packed;
}

function measureTree(item, childrenByParent, projection, options, stack = new Set()) {
  if (stack.has(item.id)) {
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

    // Measure descendants first. When the whole sibling group participates in
    // Auto Align, sibling spacing is then solved from complete subtree
    // envelopes instead of only the immediate child node rectangles.
    const childTrees = children.map(child =>
      measureTree(child, childrenByParent, projection, options, nextStack)
    );
    const nodePositions = solveChildGroup(
      children,
      side,
      rootRect,
      projection,
      item.id,
      options,
    );
    const siblingGap = Number(options.siblingGap ?? 18);
    const childGroupGap = Number(options.childGroupGap ?? siblingGap * 2);
    const localPositions = packAutoAlignedSubtrees(
      children,
      childTrees,
      side,
      nodePositions,
      childGroupGap,
      options.transientFreeRef ?? null,
    );

    children.forEach((child, index) => {
      const tree = childTrees[index];
      const [dx, dy] = localPositions[index];
      shiftTreeInto(positions, tree, dx, dy);
      includeBounds(bounds, tree.bounds, dx, dy);
    });
  }

  return { positions, bounds: normalizedBounds(bounds) };
}

function placeRootTrees(rootTrees, projection) {
  const geometry = new Map();
  if (!rootTrees.length) return geometry;

  const origin = Array.isArray(projection?.origin) ? projection.origin : [0, 0];

  for (const { item, tree } of rootTrees) {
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
  siblingAxis,
  defaultSiblingCoordinates,
  interpolateAlignedAxis,
  packAutoAlignedSubtrees,
  solveChildGroup,
  placeGroupOutsideParent,
  layoutProjection,
});
