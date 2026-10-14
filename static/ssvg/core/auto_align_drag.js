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

const { SIDES, normalizeOutputAnchor } = AutoAlignGraph;

function sideForPoint(parentRect, point) {
  const dx = Number(point.x) - Number(parentRect.x);
  const dy = Number(point.y) - Number(parentRect.y);
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'top' : 'bottom';
}

function comparePointToRect(point, rect, settings) {
  const x = Number(point.x);
  const y = Number(point.y);
  const rx = Number(rect.x);
  const ry = Number(rect.y);

  if (settings.layout_mode === 'top_down_horizontal') {
    return y - ry;
  }
  if (settings.layout_mode === 'left_right_vertical') {
    return x - rx;
  }
  if (settings.layout_mode === 'top_down_array') {
    // Column-major: left-to-right columns, top-to-bottom inside each column.
    const dx = x - rx;
    if (Math.abs(dx) > Number(rect.w ?? 0) / 2) return dx;
    return y - ry;
  }
  // Row-major: top-to-bottom rows, left-to-right inside each row.
  const dy = y - ry;
  if (Math.abs(dy) > Number(rect.h ?? 0) / 2) return dy;
  return x - rx;
}

function insertionIndex(siblings, point, geometry, settings) {
  for (let index = 0; index < siblings.length; index += 1) {
    const rect = geometry.get(siblings[index].id);
    if (!rect) continue;
    if (comparePointToRect(point, rect, settings) < 0) return index;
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

  const targetAnchor = sideForPoint(parentRect, point);
  const siblings = (context.children_by_parent.get(context.parent_ref) ?? [])
    .filter(item => item.id !== childRef && normalizeOutputAnchor(item.output_anchor) === targetAnchor);

  const settings = AutoAlignGraph.childGroupSettings(
    projection,
    context.parent_ref,
    targetAnchor,
  );
  const targetIndex = insertionIndex(siblings, point, geometry, settings);
  siblings.splice(targetIndex, 0, context.child);

  const allChildren = context.children_by_parent.get(context.parent_ref) ?? [];
  const grouped = Object.fromEntries(SIDES.map(anchor => [
    anchor,
    allChildren
      .filter(item => item.id !== childRef && normalizeOutputAnchor(item.output_anchor) === anchor)
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id))),
  ]));
  grouped[targetAnchor] = siblings;

  // Projection-only selector. This never changes semantic parent/link structure.
  context.child.output_anchor = targetAnchor;

  // Auto Align owns grouping/order, not the complete node position. Persist the
  // authored position relative to the topology parent while excluding the
  // parent-local group offset. Layout decides which axes remain aligned.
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
  comparePointToRect,
  insertionIndex,
  dragContext,
  childGroupDragContext,
  updateChildGroup,
  update,
});
