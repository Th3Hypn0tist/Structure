// Hierarchy layout for semantic parent_ref trees (Mindmap).
// The hierarchy is authoritative. Geometry is regenerated from it.

function layoutProjection(document, projection, options = {}) {
  const horizontalGap = Number(options.horizontalGap ?? 220);
  const verticalGap = Number(options.verticalGap ?? 86);
  const itemType = options.itemType ?? 'node';
  const items = document.items.filter(item => item.projection_ref === projection.id && item.item_type === itemType);
  const byId = new Map(items.map(item => [item.id, item]));
  const children = new Map();

  for (const item of items) {
    if (!children.has(item.parent_ref)) children.set(item.parent_ref, []);
    children.get(item.parent_ref).push(item);
  }
  for (const list of children.values()) {
    list.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id)));
  }

  const roots = (children.get(projection.group_ref) ?? []).filter(item => byId.has(item.id));
  const weight = new Map();
  const measure = item => {
    const descendants = children.get(item.id) ?? [];
    const value = descendants.length ? descendants.reduce((sum, child) => sum + measure(child), 0) : 1;
    weight.set(item.id, value);
    return value;
  };
  roots.forEach(measure);

  const geometry = new Map();
  const origin = Array.isArray(projection.origin) ? projection.origin : [0, 0];
  const totalUnits = Math.max(1, roots.reduce((sum, root) => sum + (weight.get(root.id) ?? 1), 0));

  const place = (item, depth, topUnit) => {
    const units = weight.get(item.id) ?? 1;
    const y = origin[1] + (topUnit + units / 2 - totalUnits / 2) * verticalGap;
    const x = origin[0] + depth * horizontalGap;
    geometry.set(item.id, { x, y, w: item.w, h: item.h });

    let cursor = topUnit;
    for (const child of children.get(item.id) ?? []) {
      place(child, depth + 1, cursor);
      cursor += weight.get(child.id) ?? 1;
    }
  };

  let cursor = 0;
  for (const root of roots) {
    place(root, 0, cursor);
    cursor += weight.get(root.id) ?? 1;
  }

  return geometry;
}

export const HierarchyLayout = Object.freeze({ layoutProjection });
