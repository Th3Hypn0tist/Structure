// Renderer-neutral visual policy for CW projections.
// Visuals are derived presentation only and never semantic authority.
import { linkSettings, nodeMasterSize, nodeHalfSize, state } from './structure_runtime.js';
import { propertyRuntimeKey } from './cw_runtime_keys.js';

const COLORS = Object.freeze({
  node: Object.freeze({
    normal: Object.freeze([.22, .27, .35]), hover: Object.freeze([.31, .39, .50]),
    selected: Object.freeze([.12, .46, .78]), unresolved: Object.freeze([.95, .45, .08]),
    outline: Object.freeze([.70, .90, 1.00]), activeOutline: Object.freeze([.95, .98, 1.00]),
  }),
  label: Object.freeze({ normal: Object.freeze([.94, .97, 1.00]), selected: Object.freeze([.62, .82, 1.00]) }),
  event: Object.freeze({
    normal: Object.freeze([.42, .25, .09]), unresolved: Object.freeze([.95, .45, .08]),
    partial: Object.freeze([.95, .72, .18]), outline: Object.freeze([.50, .58, .70]), text: Object.freeze([.98, .92, .82]),
  }),
  property: Object.freeze({
    frame: Object.freeze([.36, .42, .52]), outline: Object.freeze([.50, .58, .70]),
    effect: Object.freeze([.48, .16, .13]), data: Object.freeze([.08, .29, .43]),
    function: Object.freeze([.30, .20, .42]), type: Object.freeze([.28, .32, .38]),
    mount: Object.freeze([.16, .34, .24]), generic: Object.freeze([.24, .28, .34]), text: Object.freeze([.92, .95, .99]),
  }),
  function: Object.freeze({
    frame: Object.freeze([.30, .20, .42]), touched: Object.freeze([.62, .34, .82]),
    outline: Object.freeze([.58, .48, .72]), text: Object.freeze([.95, .91, 1.00]),
  }),
  structural: Object.freeze([.34, .38, .45]),
  link: Object.freeze({ base: Object.freeze([.34, .38, .45]), flow: Object.freeze([.62, .72, .86]) }),
});

function uniqueLinkRuleset(linkType, rulesetRef = null) {
  if (typeof linkType !== 'string' || !linkType) throw new Error('Link type must be non-empty');
  return { id: rulesetRef || null, link_type_ref: linkType };
}
function linkTypeRgb(linkType, variant = 'flow', rulesetRef = null) {
  uniqueLinkRuleset(linkType, rulesetRef);
  return [...(variant === 'base' ? COLORS.link.base : COLORS.link.flow)];
}
function propertyLinkRgb(property, variant = 'flow') {
  if (!property || property.property_type_ref !== 'link' || !property.value) throw new Error('propertyLinkRgb requires a Link Property');
  return linkTypeRgb(property.value.link_type_ref, variant, property.ruleset_ref);
}
function nodeHalfScale() { const half = nodeHalfSize(); return [half, half, half]; }
function nodeColor({ selected = false, hovered = false, unresolved = false } = {}) {
  if (selected) return [...COLORS.node.selected];
  if (unresolved) return [...COLORS.node.unresolved];
  if (hovered) return [...COLORS.node.hover];
  return [...COLORS.node.normal];
}
function nodeLabelColor(selected = false) { return [...(selected ? COLORS.label.selected : COLORS.label.normal)]; }
function eventColor(surface = {}) {
  if (surface.coverage === 'UNRESOLVED' || surface.semantic_status === 'unresolved') return [...COLORS.event.unresolved];
  if (surface.coverage === 'PARTIAL') return [...COLORS.event.partial];
  return [...COLORS.event.normal];
}
function propertyColor(propertyType) { return [...(COLORS.property[propertyType] || COLORS.property.generic)]; }
function sideItemMetrics(scale = 1) {
  const master = nodeMasterSize();
  return {
    master, gap: .20 * master,
    eventWidth: 1.52 * master * scale, eventRowHeight: .28 * master * scale, eventRowGap: .07 * master * scale, eventDepth: .085 * master * scale,
    propertyWidth: 1.62 * master * scale, propertyRowHeight: .25 * master * scale, propertyRowGap: .055 * master * scale, propertyPadding: .10 * master * scale, propertyDepth: .075 * master * scale,
    functionWidth: 1.72 * master * scale, functionRowHeight: .25 * master * scale, functionRowGap: .055 * master * scale, functionDepth: .075 * master * scale,
  };
}
function eventSideItemLayout(node, surfaces) {
  const metrics = sideItemMetrics(); const rows = Array.isArray(surfaces) ? surfaces : [];
  const totalHeight = rows.length ? rows.length * metrics.eventRowHeight + Math.max(0, rows.length - 1) * metrics.eventRowGap : 0;
  const top = node.position[1] + totalHeight / 2; const rightEdge = node.position[0] - node.half_size[0] - metrics.gap;
  return rows.map((surface, index) => ({ surface, center: [rightEdge - metrics.eventWidth / 2, top - metrics.eventRowHeight / 2 - index * (metrics.eventRowHeight + metrics.eventRowGap), node.position[2]], halfScale: [metrics.eventWidth / 2, metrics.eventRowHeight / 2, metrics.eventDepth], width: metrics.eventWidth, height: metrics.eventRowHeight }));
}
function propertySideItemLayout(node, surfaces, scale = 1) {
  const rows = Array.isArray(surfaces) ? surfaces : []; if (!rows.length) return [];
  const metrics = sideItemMetrics(scale); const leftEdge = node.position[0] + node.half_size[0] + metrics.gap;
  const totalHeight = rows.length * metrics.propertyRowHeight + Math.max(0, rows.length - 1) * metrics.propertyRowGap; const top = node.position[1] + totalHeight / 2;
  return rows.map((surface, index) => ({ surface, center: [leftEdge + metrics.propertyWidth / 2, top - metrics.propertyRowHeight / 2 - index * (metrics.propertyRowHeight + metrics.propertyRowGap), node.position[2]], halfScale: [metrics.propertyWidth * .47, metrics.propertyRowHeight * .42, metrics.propertyDepth * 1.35], width: metrics.propertyWidth * .94, height: metrics.propertyRowHeight * .84 }));
}
// VALUE is a noncanonical simulation target, distinct from the Schema
// Property. The tag is a view-only affordance, never an extra CW Property.
function valueRowLayout(node, surfaces, scale = 1) {
  const rows=propertySideItemLayout(node,surfaces,scale);
  const master=nodeMasterSize()*scale;
  const gap=.09*master;
  const width=.49*master;
  return rows.map(row=>({
    surface:row.surface,
    center:[row.center[0]+row.halfScale[0]+gap+width/2,
      row.center[1],row.center[2]],
    halfScale:[width/2,row.halfScale[1],row.halfScale[2]],
    width,height:row.height,
  }));
}
function propertyPanelLayout(node, surfaces, { scale = 1, collapsed = false } = {}) {
  const items = Array.isArray(surfaces) ? surfaces : [];
  if (!items.length) return null;
  const metrics = sideItemMetrics(scale);
  const expandedRows = propertySideItemLayout(node, items, scale);
  const width = metrics.propertyWidth;
  const rowsHeight = items.length * metrics.propertyRowHeight + Math.max(0, items.length - 1) * metrics.propertyRowGap;
  const expandedHeight = rowsHeight + metrics.propertyPadding * 2;
  const leftEdge = node.position[0] + node.half_size[0] + metrics.gap;
  const expandedCenter = [leftEdge + width / 2, node.position[1], node.position[2]];
  if (collapsed) {
    const compact = .24 * metrics.master * scale;
    return { collapsed: true, center: [leftEdge + compact / 2, node.position[1], node.position[2]], frameScale: [compact / 2, compact / 2, metrics.propertyDepth], rows: [], width: compact, height: compact };
  }
  return { collapsed: false, center: expandedCenter, frameScale: [width / 2, expandedHeight / 2, metrics.propertyDepth], rows: expandedRows, width, height: expandedHeight };
}
function compactDataId(id) {
  if (typeof id !== 'string' || !id) return null;
  return id.replace(/^DATA_/, '').split('_').filter(Boolean).map(part => part.toLowerCase()).join(' ');
}
function functionValue(surface) {
  if (surface?.item?.object?.value && typeof surface.item.object.value === 'object') return surface.item.object.value;
  if (surface?.value && typeof surface.value === 'object') return surface.value;
  return surface || {};
}
function functionDataRows(surface, touched) {
  if (!touched) return [];
  const value = functionValue(surface);
  const inputs = Array.isArray(surface?.input_ids) ? surface.input_ids : Array.isArray(value.input_refs) ? value.input_refs : [];
  const outputs = Array.isArray(surface?.output_ids) ? surface.output_ids : Array.isArray(value.output_refs) ? value.output_refs : [];
  return [
    ...inputs.map(id => ({ kind: 'input', id, label: compactDataId(id) ? `IN · ${compactDataId(id)}` : null })),
    ...outputs.map(id => ({ kind: 'output', id, label: compactDataId(id) ? `OUT · ${compactDataId(id)}` : null })),
  ].filter(row => row.label);
}
function functionFoldLayout(node, surfaces, touchedKeys = new Set(), scale = 1) {
  const ownerRef = node?.canonical_ref;
  const functions = Array.isArray(surfaces)
    ? surfaces.filter(surface => surface && typeof surface.function_property_id === 'string')
    : [];
  if (!functions.length || typeof ownerRef !== 'string' || !ownerRef) return null;
  const metrics = sideItemMetrics(scale); const width = metrics.functionWidth; const rowHeight = metrics.functionRowHeight; const flattened = [];
  for (const surface of functions) {
    const functionKey = propertyRuntimeKey(ownerRef, surface.function_property_id);
    const touched = touchedKeys.has(functionKey);
    flattened.push({ surface: { ...surface, function_runtime_key: functionKey }, touched, variable: false });
    for (const dataRow of functionDataRows(surface, touched)) {
      flattened.push({
        surface: {
          label: dataRow.label,
          function_property_id: surface.function_property_id,
          function_runtime_key: functionKey,
          data_id: dataRow.id,
          data_direction: dataRow.kind,
        },
        touched,
        variable: true,
      });
    }
  }
  const height = flattened.length * rowHeight + Math.max(0, flattened.length - 1) * metrics.functionRowGap;
  const bottomEdge = node.position[1] + node.half_size[1] + .62 * metrics.master;
  const center = [node.position[0], bottomEdge + height / 2, node.position[2]];
  const rows = flattened.map((entry, index) => ({ ...entry, center: [center[0], bottomEdge + height - rowHeight / 2 - index * (rowHeight + metrics.functionRowGap), center[2]], halfScale: [width * (entry.variable ? .40 : .47), rowHeight * (entry.variable ? .34 : .42), metrics.functionDepth * (entry.variable ? 1.05 : 1.35)], width: width * (entry.variable ? .80 : .94), height: rowHeight * (entry.variable ? .68 : .84) }));
  return {
    expanded: true,
    touched_count: functions.filter(surface => touchedKeys.has(propertyRuntimeKey(ownerRef, surface.function_property_id))).length,
    function_count: functions.length,
    center,
    frameScale: [width / 2, height / 2, metrics.functionDepth],
    width,
    height,
    rows,
  };
}
function eventSocketRowLayout(node, hasEvents = true) {
  if (!hasEvents) return null;
  const master = nodeMasterSize(); const gap = Number(linkSettings().anchor_offset) * master;
  if (!(gap > 0)) throw new Error('Link anchor offset must be positive');
  const radius = .055 * master * 1.22;
  return { inCenter: [node.position[0], node.position[1] + node.half_size[1] + gap, node.position[2]], outCenter: [node.position[0], node.position[1] - node.half_size[1] - gap, node.position[2]], halfScale: [radius, radius, radius], ordering_priority: 0 };
}
function typedSocketRows(nodes, links, linkDirection) {
  const spacing = Number(linkSettings().anchor_spacing) * nodeMasterSize(); const gap = Number(linkSettings().anchor_offset) * nodeMasterSize();
  if (!(spacing > 0) || !(gap > 0)) throw new Error('Link anchor spacing and offset must be positive');
  const byId = new Map(nodes.map(node => [node.projection_id || node.id, node])); const groups = new Map();
  const group = id => { if (!groups.has(id)) groups.set(id, { top: new Set(), bottom: new Set() }); return groups.get(id); };
  for (const link of links) {
    const direction = linkDirection(link); if (!direction) continue;
    if (!byId.has(direction.sourceId) || !byId.has(direction.targetId)) continue;
    group(direction.sourceId).top.add(`out\u0000${direction.linkType}`); group(direction.targetId).bottom.add(`in\u0000${direction.linkType}`);
  }
  const ports = new Map();
  const place = (node, entries, side) => {
    const ordered = [...entries].sort((a, b) => a.localeCompare(b));
    const firstX = node.position[0] - (ordered.length - 1) * spacing / 2;
    const y = side === 'top' ? node.position[1] + node.half_size[1] + gap : node.position[1] - node.half_size[1] - gap;
    ordered.forEach((entry, index) => { const [direction, linkType] = entry.split('\u0000'); ports.set(`${node.projection_id || node.id}\u0000${direction}\u0000${linkType}`, [firstX + index * spacing, y, node.position[2]]); });
  };
  for (const [id, node] of byId) { const typed = groups.get(id); if (!typed) continue; place(node, typed.top, 'top'); place(node, typed.bottom, 'bottom'); }
  return ports;
}
function structuralFlowRadius() {
  const width = Number(linkSettings().flow_width);
  if (!Number.isFinite(width) || width <= 0) throw new Error('settings.link_visualization.flow_width must be positive');
  return Math.max(.006, width * .032) * nodeMasterSize();
}
function selectionStateForProjection(projectionId) { return state.selectedProjectionIds.has(projectionId); }

export const ProjectionLanguage = Object.freeze({
  colors: COLORS,
  uniqueLinkRuleset,
  linkTypeRgb,
  propertyLinkRgb,
  nodeHalfScale,
  nodeColor,
  nodeLabelColor,
  eventColor,
  propertyColor,
  eventSideItemLayout,
  propertySideItemLayout,
  valueRowLayout,
  propertyPanelLayout,
  functionFoldLayout,
  eventSocketRowLayout,
  typedSocketRows,
  structuralFlowRadius,
  selectionStateForProjection,
});
