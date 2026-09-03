// Read-only renderer for repository and codebase projections mounted into a Workspace.
import { Drawing } from './drawing.js';
import { state } from './structure_runtime.js';

function slotPosition(slot, groupOffset = 0) {
  if (!slot || typeof slot !== 'object') throw new Error('repository projection node requires layout_slot');
  const group = Number(slot.group);
  const depth = Number(slot.depth);
  const order = Number(slot.order);
  if (![group, depth, order].every(Number.isInteger)) throw new Error('repository layout slot values must be integers');
  if (!Number.isInteger(groupOffset) || groupOffset < 0) throw new Error('repository group offset must be a non-negative integer');
  const row = Math.floor(order / 9);
  const lane = order % 9;
  return [(group + groupOffset) * 12 + depth * 2.6, 2.2 + lane * 1.35, -row * 2.1];
}

function hierarchySlot(node, model) {
  const hierarchyId = model?.active_hierarchy_id;
  const slots = node?.hierarchy_layout_slots;
  if (hierarchyId && slots && typeof slots === 'object' && slots[hierarchyId]) return slots[hierarchyId];
  return node.layout_slot;
}

function projectionPosition(node, groupOffset = 0, model = null) {
  const base = slotPosition(hierarchySlot(node, model), groupOffset);
  const offset = state.projectionPositionOffsets?.get(node.projection_id) || [0, 0, 0];
  if (!Array.isArray(offset) || offset.length !== 3 || !offset.every(Number.isFinite)) throw new Error(`invalid projection position offset: ${node.projection_id}`);
  return [base[0] + offset[0], base[1] + offset[1], base[2] + offset[2]];
}

function nodeColor(node) {
  if (state.selectedProjectionIds?.has(node.projection_id)) return [.95, .82, .18];
  if (node.semantic_status === 'unresolved') return [.95, .45, .08];
  if (node.structural_kind === 'file') return [.28, .33, .42];
  if (node.semantic_status === 'canonical') return [.16, .42, .68];
  return [.34, .4, .5];
}

function linkColor(link) {
  if (link.link_kind === 'dependency') return [.30, .70, .95];
  if (link.link_kind === 'relation') return [.65, .48, .88];
  if (link.link_kind === 'hierarchy' || link.link_kind === 'containment') return [.34, .38, .45];
  return [.42, .46, .52];
}

function eventColor(surface) {
  if (surface.coverage === 'UNRESOLVED') return [.95, .45, .08];
  if (surface.coverage === 'PARTIAL') return [.95, .72, .18];
  return [.50, .82, .62];
}

function textWidth(text, height) {
  return Math.max(.7, Math.min(5.5, String(text ?? '').length * height * .58));
}

function linkVisibleInActiveHierarchy(link, model) {
  if (link.link_kind !== 'hierarchy') return true;
  if (!model.active_hierarchy_id) return true;
  return link.hierarchy_id === model.active_hierarchy_id;
}

function buildScene(model, groupOffset = 0) {
  if (!model || model.kind !== 'repository_projection_model') throw new Error('repository renderer requires repository_projection_model');
  const nodes = model.nodes.map(node => {
    const position = projectionPosition(node, groupOffset, model);
    state.selectedProjectionPositions?.set(node.projection_id, position);
    return {
      ...node,
      render_id: node.projection_id,
      position,
      half_size: node.structural_kind === 'file' ? [.95, .42, .18] : [.72, .34, .16],
    };
  });
  const byId = new Map(nodes.map(node => [node.projection_id, node]));
  const links = model.links.filter(link => linkVisibleInActiveHierarchy(link, model)).map(link => {
    const source = byId.get(link.source_projection_id);
    const target = byId.get(link.target_projection_id);
    if (!source || !target) throw new Error(`repository projection link endpoint unresolved: ${link.projection_id}`);
    return { ...link, source, target };
  });
  return {
    kind: 'repository_renderer_scene',
    source_id: model.source_id,
    active_hierarchy_id: model.active_hierarchy_id || null,
    nodes,
    links,
    summary: model.summary,
  };
}

function drawEventSurfaces(node) {
  const surfaces = Array.isArray(node.event_surfaces) ? node.event_surfaces : [];
  if (!surfaces.length && !node.event_coverage) return;
  const anchorX = node.position[0] - node.half_size[0] - .34;
  const baseY = node.position[1] + Math.max(0, surfaces.length - 1) * .16;

  if (!surfaces.length) {
    const label = `Events: ${node.event_coverage}`;
    Drawing.billboardText(label, [anchorX - .82, node.position[1], node.position[2]], textWidth(label, .12), .12, eventColor({ coverage: node.event_coverage }));
    return;
  }

  surfaces.slice(0, 8).forEach((surface, index) => {
    const y = baseY - index * .32;
    const marker = [anchorX, y, node.position[2]];
    Drawing.box(marker, [.075, .075, .075], eventColor(surface));
    const label = surface.materialized ? surface.label : `${surface.label} [${surface.coverage}]`;
    Drawing.billboardText(label, [anchorX - .92, y, node.position[2]], textWidth(label, .11), .11, eventColor(surface));
  });
  if (surfaces.length > 8) {
    const rest = `+${surfaces.length - 8} events`;
    Drawing.billboardText(rest, [anchorX - .72, baseY - 8 * .32, node.position[2]], textWidth(rest, .1), .1, [.72, .76, .82]);
  }
}

function drawScene(scene) {
  if (!scene || scene.kind !== 'repository_renderer_scene') throw new Error('repository renderer scene required');
  for (const link of scene.links) Drawing.line(link.source.position, link.target.position, linkColor(link));
  for (const node of scene.nodes) {
    Drawing.box(node.position, node.half_size, nodeColor(node));
    const label = node.preview ? `${node.label} · ${node.preview}` : node.label;
    const height = .16;
    Drawing.billboardText(label, [node.position[0], node.position[1] + node.half_size[1] + .16, node.position[2]], textWidth(label, height), height, [.92, .94, .98]);
    drawEventSurfaces(node);
  }
  return scene;
}

function drawProjectionModel(model, groupOffset = 0) {
  return drawScene(buildScene(model, groupOffset));
}

export const RepositoryProjectionScene = Object.freeze({
  buildScene,
  drawScene,
  drawProjectionModel,
  slotPosition,
  projectionPosition,
  linkVisibleInActiveHierarchy,
  textWidth,
  linkColor,
  eventColor,
});
