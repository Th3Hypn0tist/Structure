// Shared drag semantics for side-aware auto-aligned projections.
//
// Used by both Mindmap (parent_ref topology) and Flowchart (flow-link topology).
// Dragging a child changes projection state only:
//   - inside the current output_anchor group => reorder
//   - across the parent => change output_anchor and insert into that group
// Ctrl/Meta+drag of the whole projection is handled by the editor.
//
// Geometry participates only in this explicit projection-edit gesture. It never
// changes semantic containment or Link topology.

import { AutoAlignGraph } from './auto_align_graph.js';

const { SIDES, normalizeOutputAnchor } = AutoAlignGraph;

function sideForPoint(parentRect, point) {
  const dx = Number(point.x) - Number(parentRect.x);
  const dy = Number(point.y) - Number(parentRect.y);
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'top' : 'bottom';
}

function insertionIndex(siblings, side, point, geometry) {
  const axis = side === 'left' || side === 'right' ? 'y' : 'x';
  const value = Number(point[axis]);
  for (let index = 0; index < siblings.length; index += 1) {
    const rect = geometry.get(siblings[index].id);
    if (!rect) continue;
    if (value < Number(rect[axis])) return index;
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

function update(document, projection, grammar, childRef, point, geometry) {
  const context = dragContext(document, projection, grammar, childRef);
  if (!context) return null;

  const parentRect = geometry.get(context.parent_ref);
  if (!parentRect) return null;

  const targetAnchor = sideForPoint(parentRect, point);
  const siblings = (context.children_by_parent.get(context.parent_ref) ?? [])
    .filter(item => item.id !== childRef && normalizeOutputAnchor(item.output_anchor) === targetAnchor);

  const targetIndex = insertionIndex(siblings, targetAnchor, point, geometry);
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
  insertionIndex,
  dragContext,
  update,
});
