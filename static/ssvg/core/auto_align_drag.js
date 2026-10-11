// Shared drag semantics for side-aware auto-aligned projections.
//
// Used by both Mindmap (parent_ref topology) and Flowchart (flow-link topology).
// Dragging a child changes projection state only:
//   - inside the current side group => reorder
//   - across the parent => change layout_side and insert into that side group
// Ctrl+drag of the whole projection is handled by the editor.
//
// No geometry is interpreted as semantic structure. Geometry is used only to
// decide projection-side and visual order during an explicit drag gesture.

const SIDES = Object.freeze(['left', 'right', 'top', 'bottom']);

function normalizeSide(value) {
  return SIDES.includes(value) ? value : 'right';
}

function projectionItems(document, projection) {
  return document.items.filter(item => item.projection_ref === projection.id);
}

function parentMap(document, projection, grammar, items = projectionItems(document, projection)) {
  const byId = new Map(items.map(item => [item.id, item]));
  const result = new Map();

  if (grammar.auto_align?.parent_source === 'parent_ref') {
    for (const item of items) {
      if (byId.has(item.parent_ref)) result.set(item.id, item.parent_ref);
    }
    return result;
  }

  if (grammar.auto_align?.parent_source === 'flow_link') {
    const links = document.links
      .filter(link => link.projection_ref === projection.id && link.link_type === 'flow')
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));

    for (const link of links) {
      if (!byId.has(link.source_ref) || !byId.has(link.target_ref)) continue;
      if (!result.has(link.target_ref)) result.set(link.target_ref, link.source_ref);
    }
  }

  return result;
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
  const items = projectionItems(document, projection);
  const byId = new Map(items.map(item => [item.id, item]));
  const child = byId.get(childRef);
  if (!child) return null;

  const parentByChild = parentMap(document, projection, grammar, items);
  const parentRef = parentByChild.get(child.id);
  if (!parentRef || !byId.has(parentRef)) return null;

  return {
    child,
    parent_ref: parentRef,
    parent_by_child: parentByChild,
    children_by_parent: childrenByParent(items, parentByChild),
  };
}

function update(document, projection, grammar, childRef, point, geometry) {
  const context = dragContext(document, projection, grammar, childRef);
  if (!context) return null;

  const parentRect = geometry.get(context.parent_ref);
  if (!parentRect) return null;

  const targetSide = sideForPoint(parentRect, point);
  const siblings = (context.children_by_parent.get(context.parent_ref) ?? [])
    .filter(item => item.id !== childRef && normalizeSide(item.layout_side) === targetSide);

  const targetIndex = insertionIndex(siblings, targetSide, point, geometry);
  siblings.splice(targetIndex, 0, context.child);

  const allChildren = context.children_by_parent.get(context.parent_ref) ?? [];
  const grouped = Object.fromEntries(SIDES.map(side => [
    side,
    allChildren
      .filter(item => item.id !== childRef && normalizeSide(item.layout_side) === side)
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id))),
  ]));
  grouped[targetSide] = siblings;

  context.child.layout_side = targetSide;

  let order = 0;
  for (const side of SIDES) {
    for (const item of grouped[side]) {
      item.order = order;
      order += 1;
    }
  }

  return {
    child_ref: childRef,
    parent_ref: context.parent_ref,
    side: targetSide,
    index: targetIndex,
  };
}

export const AutoAlignDrag = Object.freeze({
  SIDES,
  normalizeSide,
  parentMap,
  childrenByParent,
  sideForPoint,
  insertionIndex,
  dragContext,
  update,
});
