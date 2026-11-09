// Shared side-aware FloatingGraph topology helpers.
//
// Mindmap and Flowchart intentionally use the same graph mechanics.
// Semantic topology is always explicit LINK data selected by
// grammar.graph.topology_link_type. parent_ref remains projection containment only.
// output_anchor is projection-only state and never changes semantic topology.

const SIDES = Object.freeze(['left', 'right', 'top', 'bottom']);
const GROUP_LAYOUT_MODES = Object.freeze([
  'top_down_horizontal',
  'left_right_vertical',
  'top_down_array',
  'left_right_array',
]);
const CONNECTOR_TYPES = Object.freeze(['curved', 'angular']);

function normalizeOutputAnchor(value) {
  if (!SIDES.includes(value)) {
    throw new Error(`invalid output_anchor: ${String(value)}`);
  }
  return value;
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

function defaultChildGroupLayoutMode(side) {
  // Side describes where the group lives; layout_mode describes how siblings
  // progress inside that group. Left/right groups naturally list top-to-bottom,
  // while top/bottom groups naturally list left-to-right.
  return side === 'left' || side === 'right'
    ? 'top_down_horizontal'
    : 'left_right_vertical';
}

function childGroupSettings(projection, parentRef, side) {
  if (!SIDES.includes(side)) throw new Error(`invalid child-group side: ${side}`);
  const raw = projection?.child_group_settings?.[parentRef]?.[side] ?? {};
  const layoutMode = GROUP_LAYOUT_MODES.includes(raw.layout_mode)
    ? raw.layout_mode
    : defaultChildGroupLayoutMode(side);
  const arrayWidth = Math.max(1, Math.floor(Number(raw.array_width ?? 4) || 4));
  const connectorType = CONNECTOR_TYPES.includes(raw.connector_type)
    ? raw.connector_type
    : 'curved';
  return {
    layout_mode: layoutMode,
    array_width: arrayWidth,
    connector_type: connectorType,
  };
}

function setChildGroupSettings(projection, parentRef, side, values = {}) {
  if (!SIDES.includes(side)) throw new Error(`invalid child-group side: ${side}`);
  if (!projection.child_group_settings || typeof projection.child_group_settings !== 'object') {
    projection.child_group_settings = {};
  }
  if (!projection.child_group_settings[parentRef]) projection.child_group_settings[parentRef] = {};

  const current = childGroupSettings(projection, parentRef, side);
  const layoutMode = values.layout_mode ?? current.layout_mode;
  if (!GROUP_LAYOUT_MODES.includes(layoutMode)) {
    throw new Error(`invalid child-group layout mode: ${layoutMode}`);
  }
  const arrayWidth = Math.max(
    1,
    Math.floor(Number(values.array_width ?? current.array_width) || current.array_width),
  );
  const connectorType = values.connector_type ?? current.connector_type;
  if (!CONNECTOR_TYPES.includes(connectorType)) {
    throw new Error(`invalid child-group connector type: ${connectorType}`);
  }
  projection.child_group_settings[parentRef][side] = {
    layout_mode: layoutMode,
    array_width: arrayWidth,
    connector_type: connectorType,
  };
  return projection.child_group_settings[parentRef][side];
}

function topologyLinkType(grammar, projection = null) {
  const explicit = projection?.primary_link_type_ref;
  if (typeof explicit === 'string' && explicit) return explicit;
  return grammar?.graph?.topology_link_type ?? grammar?.graph?.link_type ?? null;
}

function topologyLinkTypes(grammar, projection = null) {
  const explicit = projection?.primary_link_type_ref;
  if (typeof explicit === 'string' && explicit) return [explicit];

  const types = new Set();
  const primary = topologyLinkType(grammar, projection);
  if (primary) types.add(primary);

  for (const group of grammar?.node_groups ?? []) {
    for (const route of group?.creation?.routes ?? []) {
      if (route?.layout_topology === true && route.relation) {
        types.add(route.relation);
      }
    }
  }
  return [...types];
}

function topologyLinks(document, projection, grammar) {
  const fallbackTypes = new Set(topologyLinkTypes(grammar, projection));
  const byId = new Map(projectionItems(document, projection).map(item => [item.id, item]));

  return document.links
    .filter(link => {
      if (projection.id !== link.projection_ref) return false;
      const source = byId.get(link.source_ref);
      const explicit = source?.primary_link_type_ref;
      if (typeof explicit === 'string' && explicit) return link.link_type === explicit;
      return fallbackTypes.has(link.link_type);
    })
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

function compareItems(a, b) {
  return Number(a?.order ?? 0) - Number(b?.order ?? 0)
    || String(a?.id ?? '').localeCompare(String(b?.id ?? ''));
}

function parentMap(document, projection, grammar, items = projectionItems(document, projection)) {
  const orderedItems = [...items].sort(compareItems);
  const byId = new Map(orderedItems.map(item => [item.id, item]));
  const outgoing = new Map();
  const incomingCount = new Map(orderedItems.map(item => [item.id, 0]));

  // CW MEMBERS is already an explicit canonical relation, but NOT a Link
  // Property. A focused CW view supplies rebuildable, presentation-only pairs.
  // Layout may use them; canonical Link traversal must never use them.
  const layoutPairs = projection?.layout_topology?.source === 'cw-members'
    ? (projection.layout_topology.pairs ?? [])
    : topologyLinks(document, projection, grammar);
  for (const link of layoutPairs) {
    const source = byId.get(link.source_ref);
    const target = byId.get(link.target_ref);
    if (!source || !target) continue;
    if (!outgoing.has(source.id)) outgoing.set(source.id, []);
    outgoing.get(source.id).push(link);
    incomingCount.set(target.id, Number(incomingCount.get(target.id) ?? 0) + 1);
  }

  for (const links of outgoing.values()) {
    links.sort((a, b) =>
      compareItems(byId.get(a.target_ref), byId.get(b.target_ref))
      || String(a.id).localeCompare(String(b.id))
    );
  }

  // Layout needs an acyclic visual spanning forest, while CW keeps the complete
  // graph. Start from true graph roots where possible. Components without a
  // root (cycles) choose the first stable item as a visual root and deliberately
  // drop only the back-edge from layout parentage. Multi-input nodes similarly
  // receive the first stable discovered visual parent; every semantic Link still
  // renders and remains available to runtime/navigation.
  const result = new Map();
  const seen = new Set();

  const walk = start => {
    if (!start || seen.has(start.id)) return;
    seen.add(start.id);
    const queue = [start.id];

    while (queue.length) {
      const sourceRef = queue.shift();
      for (const link of outgoing.get(sourceRef) ?? []) {
        const target = byId.get(link.target_ref);
        if (!target || seen.has(target.id)) continue;
        result.set(target.id, sourceRef);
        seen.add(target.id);
        queue.push(target.id);
      }
    }
  };

  for (const root of orderedItems.filter(item => Number(incomingCount.get(item.id) ?? 0) === 0)) {
    walk(root);
  }
  for (const item of orderedItems) walk(item);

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
  GROUP_LAYOUT_MODES,
  CONNECTOR_TYPES,
  normalizeOutputAnchor,
  projectionItems,
  childGroupPosition,
  setChildGroupPosition,
  defaultChildGroupLayoutMode,
  childGroupSettings,
  setChildGroupSettings,
  topologyLinkType,
  topologyLinkTypes,
  topologyLinks,
  compareItems,
  parentMap,
  childrenByParent,
});
