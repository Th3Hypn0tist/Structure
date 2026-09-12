// Shared renderer-neutral Structure visual policy.
// Authored canonical objects and imported StructureTree observations resolve
// appearance through this module instead of source-specific visual semantics.
import {
  assertWorkspace, colorSpaceMap, linkSettings, nodeMasterSize, nodeHalfSize, state,
} from './structure_runtime.js';

const COLORS = Object.freeze({
  node: Object.freeze({
    normal: Object.freeze([.22, .27, .35]), hover: Object.freeze([.31, .39, .50]),
    selected: Object.freeze([.12, .46, .78]), linkSource: Object.freeze([.78, .42, .08]),
    linkTarget: Object.freeze([.58, .25, .78]), unresolved: Object.freeze([.95, .45, .08]),
    outline: Object.freeze([.70, .90, 1.00]), activeOutline: Object.freeze([.95, .98, 1.00]),
  }),
  label: Object.freeze({ normal: Object.freeze([.94, .97, 1.00]), selected: Object.freeze([.62, .82, 1.00]) }),
  event: Object.freeze({
    normal: Object.freeze([.42, .25, .09]), unresolved: Object.freeze([.95, .45, .08]),
    partial: Object.freeze([.95, .72, .18]), outline: Object.freeze([.50, .58, .70]),
    text: Object.freeze([.98, .92, .82]),
  }),
  property: Object.freeze({
    frame: Object.freeze([.36, .42, .52]), outline: Object.freeze([.50, .58, .70]),
    effect: Object.freeze([.48, .16, .13]), data: Object.freeze([.08, .29, .43]),
    function: Object.freeze([.30, .20, .42]), type: Object.freeze([.28, .32, .38]),
    mount: Object.freeze([.16, .34, .24]), generic: Object.freeze([.24, .28, .34]),
    text: Object.freeze([.92, .95, .99]),
  }),
  function: Object.freeze({
    frame: Object.freeze([.30, .20, .42]), touched: Object.freeze([.62, .34, .82]),
    outline: Object.freeze([.58, .48, .72]), text: Object.freeze([.95, .91, 1.00]),
  }),
  structural: Object.freeze([.34, .38, .45]),
});

function rgb(value, context) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) throw new Error(`${context} must be [r,g,b]`);
  return value.map(Number);
}
function uniqueLinkRuleset(linkType, rulesetRef = null) {
  const matches = assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'link' && ruleset.link_type_ref === linkType && (!rulesetRef || ruleset.id === rulesetRef));
  if (matches.length !== 1) throw new Error(`Link type ${linkType} must resolve to exactly one Ruleset, found ${matches.length}`);
  return matches[0];
}
function linkTypeRgb(linkType, variant = 'flow', rulesetRef = null) {
  const ruleset = uniqueLinkRuleset(linkType, rulesetRef);
  const colorSpace = colorSpaceMap().get(ruleset.color_space_ref);
  if (!colorSpace) throw new Error(`ColorSpace unresolved: ${ruleset.color_space_ref}`);
  return rgb(colorSpace.colors?.[variant], `ColorSpace ${colorSpace.id}.${variant}`);
}
function propertyLinkRgb(property, variant = 'flow') {
  if (!property || property.property_type_ref !== 'link' || !property.value) throw new Error('propertyLinkRgb requires a canonical Link Property');
  return linkTypeRgb(property.value.link_type_ref, variant, property.ruleset_ref);
}
function nodeHalfScale() { const half = nodeHalfSize(); return [half, half, half]; }
function nodeColor({ selected = false, hovered = false, linkSource = false, linkTarget = false, unresolved = false } = {}) {
  if (selected) return [...COLORS.node.selected];
  if (linkSource) return [...COLORS.node.linkSource];
  if (linkTarget) return [...COLORS.node.linkTarget];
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
    functionWidth: 1.72 * master * scale, functionRowHeight: .25 * master * scale, functionRowGap: .055 * master * scale, functionDepth: .075 * master * scale, functionFoldHeight: .24 * master * scale,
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
    const center = [leftEdge + compact / 2, node.position[1], node.position[2]];
    return {
      collapsed: true, center, frameScale: [compact / 2, compact / 2, metrics.propertyDepth], rows: [], width: compact, height: compact,
      expandedCenter, expandedWidth: width, expandedHeight,
    };
  }
  return {
    collapsed: false, center: expandedCenter, frameScale: [width / 2, expandedHeight / 2, metrics.propertyDepth], rows: expandedRows,
    width, height: expandedHeight, expandedCenter, expandedWidth: width, expandedHeight,
  };
}
function compactDataRef(ref) {
  if (typeof ref !== 'string' || !ref) return null;
  return ref.replace(/^DATA_/, '').split('_').filter(Boolean).map(part => part.toLowerCase()).join(' ');
}
function functionSurfaceValue(surface) {
  if (surface?.item?.object?.value && typeof surface.item.object.value === 'object') return surface.item.object.value;
  if (surface?.value && typeof surface.value === 'object') return surface.value;
  return surface || {};
}
function functionDataRows(surface, touched) {
  if (!touched) return [];
  const value = functionSurfaceValue(surface);
  const inputs = Array.isArray(surface?.input_refs) ? surface.input_refs : Array.isArray(value.input_refs) ? value.input_refs : [];
  const outputs = Array.isArray(surface?.output_refs) ? surface.output_refs : Array.isArray(value.output_refs) ? value.output_refs : [];
  const rows = [];
  for (const ref of inputs) {
    const label = compactDataRef(ref);
    if (label) rows.push({ kind: 'input', ref, label: `IN · ${label}` });
  }
  for (const ref of outputs) {
    const label = compactDataRef(ref);
    if (label) rows.push({ kind: 'output', ref, label: `OUT · ${label}` });
  }
  return rows;
}
function functionFoldLayout(node, surfaces, touchedRefs = new Set(), scale = 1) {
  const functions = Array.isArray(surfaces) ? surfaces.filter(surface => surface && typeof surface.function_ref === 'string') : [];
  if (!functions.length) return null;
  const metrics = sideItemMetrics(scale);
  const width = metrics.functionWidth;
  const rowHeight = metrics.functionRowHeight;
  const flattened = [];
  for (const surface of functions) {
    const touched = touchedRefs.has(surface.function_ref);
    flattened.push({ surface, touched, variable: false });
    for (const dataRow of functionDataRows(surface, touched)) {
      flattened.push({
        surface: {
          label: dataRow.label,
          function_ref: surface.function_ref,
          data_ref: dataRow.ref,
          data_direction: dataRow.kind,
        },
        touched,
        variable: true,
      });
    }
  }
  const rowsHeight = flattened.length * rowHeight + Math.max(0, flattened.length - 1) * metrics.functionRowGap;
  const height = rowsHeight;
  const bottomEdge = node.position[1] + node.half_size[1] + .62 * metrics.master;
  const center = [node.position[0], bottomEdge + height / 2, node.position[2]];
  const rows = flattened.map((entry, index) => ({
    ...entry,
    center: [center[0], bottomEdge + height - rowHeight / 2 - index * (rowHeight + metrics.functionRowGap), center[2]],
    halfScale: [width * (entry.variable ? .40 : .47), rowHeight * (entry.variable ? .34 : .42), metrics.functionDepth * (entry.variable ? 1.05 : 1.35)],
    width: width * (entry.variable ? .80 : .94),
    height: rowHeight * (entry.variable ? .68 : .84),
  }));
  return {
    expanded: true,
    touched_count: functions.filter(surface => touchedRefs.has(surface.function_ref)).length,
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
  const master = nodeMasterSize();
  const gap = Number(linkSettings().anchor_offset) * master;
  if (!(gap > 0)) throw new Error('Link anchor offset must be positive');
  const ordinary = .055 * master;
  const radius = ordinary * 1.22;
  const topY = node.position[1] + node.half_size[1] + gap;
  const bottomY = node.position[1] - node.half_size[1] - gap;
  return {
    inCenter: [node.position[0], topY, node.position[2]],
    outCenter: [node.position[0], bottomY, node.position[2]],
    halfScale: [radius, radius, radius],
    ordering_priority: 0,
  };
}
function typedSocketRows(nodes, links, linkDirection) {
  const spacing = Number(linkSettings().anchor_spacing) * nodeMasterSize(); const gap = Number(linkSettings().anchor_offset) * nodeMasterSize();
  if (!(spacing > 0) || !(gap > 0)) throw new Error('Link anchor spacing and offset must be positive');
  const byId = new Map(nodes.map(node => [node.projection_id || node.id, node])); const groups = new Map();
  const group = id => { if (!groups.has(id)) groups.set(id, { top: new Set(), bottom: new Set() }); return groups.get(id); };
  for (const link of links) { const direction = linkDirection(link); if (!direction) continue; if (!byId.has(direction.sourceId) || !byId.has(direction.targetId)) continue; group(direction.sourceId).top.add(`out\u0000${direction.linkType}`); group(direction.targetId).bottom.add(`in\u0000${direction.linkType}`); }
  const order = new Map(); let orderIndex = 0;
  for (const ruleset of assertWorkspace().rulesets) { if (ruleset.property_type_ref !== 'link') continue; if (!order.has(ruleset.link_type_ref)) order.set(ruleset.link_type_ref, orderIndex++); }
  const ports = new Map();
  const place = (node, entries, side) => { const ordered = [...entries].sort((left, right) => { const [leftDir, leftType] = left.split('\u0000'); const [rightDir, rightType] = right.split('\u0000'); const leftOrder = order.has(leftType) ? order.get(leftType) : Number.MAX_SAFE_INTEGER; const rightOrder = order.has(rightType) ? order.get(rightType) : Number.MAX_SAFE_INTEGER; return leftOrder - rightOrder || leftType.localeCompare(rightType) || leftDir.localeCompare(rightDir); }); const firstX = node.position[0] - (ordered.length - 1) * spacing / 2; const y = side === 'top' ? node.position[1] + node.half_size[1] + gap : node.position[1] - node.half_size[1] - gap; ordered.forEach((entry, index) => { const [direction, linkType] = entry.split('\u0000'); ports.set(`${node.projection_id || node.id}\u0000${direction}\u0000${linkType}`, [firstX + index * spacing, y, node.position[2]]); }); };
  for (const [id, node] of byId) { const typed = groups.get(id); if (!typed) continue; place(node, typed.top, 'top'); place(node, typed.bottom, 'bottom'); }
  return ports;
}
function structuralFlowRadius() { const width = Number(linkSettings().flow_width); if (!Number.isFinite(width) || width <= 0) throw new Error('settings.link_visualization.flow_width must be positive'); return Math.max(.006, width * .032) * nodeMasterSize(); }

const ProjectionLanguage = Object.freeze({
  colors: COLORS, uniqueLinkRuleset, linkTypeRgb, propertyLinkRgb, nodeHalfScale, nodeColor, nodeLabelColor, eventColor, propertyColor,
  eventSideItemLayout, propertySideItemLayout, propertyPanelLayout, functionFoldLayout, eventSocketRowLayout, typedSocketRows, structuralFlowRadius,
  selectionStateForProjection(projectionId) { return Boolean(state.selectedProjectionIds?.has(projectionId)); },
});

export {
  ProjectionLanguage, COLORS, uniqueLinkRuleset, linkTypeRgb, propertyLinkRgb, nodeHalfScale, nodeColor, nodeLabelColor, eventColor, propertyColor,
  eventSideItemLayout, propertySideItemLayout, propertyPanelLayout, functionFoldLayout, eventSocketRowLayout, typedSocketRows, structuralFlowRadius,
};