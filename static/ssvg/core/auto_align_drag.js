// Shared drag semantics for side-aware auto-aligned FloatingGraphs.
//
// Mindmap and Flowchart use the same explicit-LINK graph mechanics.
// Dragging a child changes projection state only:
//   - inside the current output_anchor group => reorder
//   - across the parent => change output_anchor and insert into that group
// Dragging a child-group handle changes only that parent-local group offset.
// Projection-origin dragging is handled exclusively by the projection label.
//
// Geometry participates only in explicit projection-edit gestures. It never
// changes semantic containment or Link topology, and child/group movement never
// moves the parent or projection origin.

import { AutoAlignGraph } from './auto_align_graph.js';
import { AutoAlignLayout } from './auto_align_layout.js';

const { SIDES, normalizeOutputAnchor } = AutoAlignGraph;

function sideForPoint(parentRect, point) {
  const dx = Number(point.x) - Number(parentRect.x);
  const dy = Number(point.y) - Number(parentRect.y);
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'top' : 'bottom';
}

function sideForDraggedRect(parentRect, childRect, currentSide) {
  const parent = AutoAlignLayout.rectBounds(parentRect);
  const child = AutoAlignLayout.rectBounds(childRect);
  const crossed = [];

  if (child.right < parent.left) {
    crossed.push({ side: 'left', distance: parent.left - child.right });
  }
  if (child.left > parent.right) {
    crossed.push({ side: 'right', distance: child.left - parent.right });
  }
  if (child.bottom < parent.top) {
    crossed.push({ side: 'top', distance: parent.top - child.bottom });
  }
  if (child.top > parent.bottom) {
    crossed.push({ side: 'bottom', distance: child.top - parent.bottom });
  }

  if (!crossed.length) return normalizeOutputAnchor(currentSide);
  crossed.sort((a, b) => b.distance - a.distance || SIDES.indexOf(a.side) - SIDES.indexOf(b.side));
  return crossed[0].side;
}

function comparePointToRect(point, rect, side) {
  if (side === 'top' || side === 'bottom') {
    return Number(point.x) - Number(rect.x);
  }
  return Number(point.y) - Number(rect.y);
}

function insertionIndex(siblings, point, geometry, side) {
  for (let index = 0; index < siblings.length; index += 1) {
    const rect = geometry.get(siblings[index].id);
    if (!rect) continue;
    if (comparePointToRect(point, rect, side) < 0) return index;
  }
  return siblings.length;
}

function dragContext(document, projection, grammar, childRef) {
  const items = AutoAlignGraph.projectionItems(document, projection);
  const byId = new Map(items.map(item => [item.id, item]));
  const child = byId.get(childRef);
  if (!child) return null;

  const parentByChild = AutoAlignGraph.parentMap(document, projection, grammar, items);
  const parentRef = parentByChild.get(child.id);
  if (!parentRef || !byId.has(parentRef)) return null;

  return {
    child,
    parent_ref: parentRef,
    parent_by_child: parentByChild,
    children_by_parent: AutoAlignGraph.childrenByParent(items, parentByChild),
  };
}

function childGroupDragContext(projection, parentRef, side) {
  if (!SIDES.includes(side)) return null;
  const start = AutoAlignGraph.childGroupPosition(projection, parentRef, side);
  return {
    parent_ref: parentRef,
    side,
    start_position: [...start],
  };
}

function updateChildGroup(projection, context, delta) {
  if (!context || !SIDES.includes(context.side)) return null;
  const next = [
    Number(context.start_position?.[0] ?? 0) + Number(delta?.x ?? 0),
    Number(context.start_position?.[1] ?? 0) + Number(delta?.y ?? 0),
  ];
  AutoAlignGraph.setChildGroupPosition(
    projection,
    context.parent_ref,
    context.side,
    next,
  );
  return {
    parent_ref: context.parent_ref,
    side: context.side,
    position: next,
  };
}

function update(document, projection, grammar, childRef, point, geometry) {
  const context = dragContext(document, projection, grammar, childRef);
  if (!context) return null;

  const parentRect = geometry.get(context.parent_ref);
  if (!parentRect) return null;

  const childRect = {
    x: Number(point.x),
    y: Number(point.y),
    w: Number(context.child.w ?? geometry.get(childRef)?.w ?? 150),
    h: Number(context.child.h ?? geometry.get(childRef)?.h ?? 48),
  };
  const targetAnchor = sideForDraggedRect(
    parentRect,
    childRect,
    context.child.output_anchor,
  );
  const siblings = (context.children_by_parent.get(context.parent_ref) ?? [])
    .filter(item => item.id !== childRef && normalizeOutputAnchor(item.output_anchor) === targetAnchor);

  const targetIndex = insertionIndex(siblings, point, geometry, targetAnchor);
  siblings.splice(targetIndex, 0, context.child);

  const allChildren = context.children_by_parent.get(context.parent_ref) ?? [];
  const before = {
    output_anchor: context.child.output_anchor,
    auto_align_position: Array.isArray(context.child.auto_align_position)
      ? [...context.child.auto_align_position]
      : null,
    orders: new Map(allChildren.map(item => [item.id, item.order])),
  };
  const grouped = Object.fromEntries(SIDES.map(anchor => [
    anchor,
    allChildren
      .filter(item => item.id !== childRef && normalizeOutputAnchor(item.output_anchor) === anchor)
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id))),
  ]));
  grouped[targetAnchor] = siblings;

  // Projection-only selector. This never changes semantic parent/link structure.
  context.child.output_anchor = targetAnchor;

  // Persist the authored local position independently of node-local Auto Align.
  // OFF uses it as a fixed sibling-axis anchor. ON still uses its orthogonal
  // coordinate and may later be toggled OFF without a geometry jump.
  const [groupX, groupY] = AutoAlignGraph.childGroupPosition(
    projection,
    context.parent_ref,
    targetAnchor,
  );
  context.child.auto_align_position = [
    Number(point.x) - Number(parentRect.x) - groupX,
    Number(point.y) - Number(parentRect.y) - groupY,
  ];

  let order = 0;
  for (const anchor of SIDES) {
    for (const item of grouped[anchor]) {
      item.order = order;
      order += 1;
    }
  }

  try {
    AutoAlignLayout.layoutProjection(
      document,
      projection,
      grammar,
      { transientFreeRef: childRef },
    );
  } catch {
    context.child.output_anchor = before.output_anchor;
    context.child.auto_align_position = before.auto_align_position;
    for (const item of allChildren) {
      if (before.orders.has(item.id)) item.order = before.orders.get(item.id);
    }
    return null;
  }

  return {
    child_ref: childRef,
    parent_ref: context.parent_ref,
    output_anchor: targetAnchor,
    index: targetIndex,
  };
}

export const AutoAlignDrag = Object.freeze({
  SIDES,
  normalizeOutputAnchor,
  sideForPoint,
  sideForDraggedRect,
  comparePointToRect,
  insertionIndex,
  dragContext,
  childGroupDragContext,
  updateChildGroup,
  update,
});
