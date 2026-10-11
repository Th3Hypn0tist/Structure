// Shared side-aware FloatingGraph topology helpers.
//
// Mindmap and Flowchart intentionally use the same graph mechanics.
// Semantic topology is always explicit LINK data selected by
// grammar.graph.topology_link_type. parent_ref remains SSVG containment only.
// output_anchor is projection-only state and never changes semantic topology.

const SIDES = Object.freeze(['left', 'right', 'top', 'bottom']);

function normalizeOutputAnchor(value) {
  return SIDES.includes(value) ? value : 'right';
}

function projectionItems(document, projection) {
  return document.items.filter(item => item.projection_ref === projection.id);
}

function childGroupPosition(projection, parentRef, side) {
  const value = projection?.child_group_positions?.[parentRef]?.[side];
  return Array.isArray(value) && value.length >= 2
    ? [Number(value[0] ?? 0), Number(value[1] ?? 0)]
    : [0, 0];
}

function setChildGroupPosition(projection, parentRef, side, position) {
  if (!SIDES.includes(side)) throw new Error(`invalid child-group side: ${side}`);
  if (!projection.child_group_positions || typeof projection.child_group_positions !== 'object') {
    projection.child_group_positions = {};
  }
  if (!projection.child_group_positions[parentRef]) projection.child_group_positions[parentRef] = {};
  projection.child_group_positions[parentRef][side] = [
    Number(position?.[0] ?? 0),
    Number(position?.[1] ?? 0),
  ];
  return projection.child_group_positions[parentRef][side];
}

function topologyLinkType(grammar) {
  return grammar?.graph?.topology_link_type ?? grammar?.graph?.link_type ?? null;
}

function topologyLinks(document, projection, grammar) {
  const linkType = topologyLinkType(grammar);
  if (!linkType) return [];
  return document.links
    .filter(link => link.projection_ref === projection.id && link.link_type === linkType)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

function parentMap(document, projection, grammar, items = projectionItems(document, projection)) {
  const byId = new Map(items.map(item => [item.id, item]));
  const result = new Map();

  // Auto-align needs one visual parent for placement. For graph nodes with
  // several incoming topology Links, the first stable Link id is the layout
  // parent only; all Links remain semantic and are still rendered/traversable.
  for (const link of topologyLinks(document, projection, grammar)) {
    if (!byId.has(link.source_ref) || !byId.has(link.target_ref)) continue;
    if (!result.has(link.target_ref)) result.set(link.target_ref, link.source_ref);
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

export const AutoAlignGraph = Object.freeze({
  SIDES,
  normalizeOutputAnchor,
  projectionItems,
  childGroupPosition,
  setChildGroupPosition,
  topologyLinkType,
  topologyLinks,
  parentMap,
  childrenByParent,
});
