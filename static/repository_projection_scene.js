// Read-only renderer for repository and codebase projections mounted into a Workspace.
import { Drawing } from './drawing.js';
import { state } from './structure_runtime.js';

const DEFAULT_HIERARCHY_LEVEL_COUNT = 4;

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

function hierarchyDefinitions(model) {
  const declared = Array.isArray(model?.available_hierarchies) && model.available_hierarchies.length
    ? model.available_hierarchies
    : model?.hierarchies;
  return Array.isArray(declared) ? declared : [];
}

function activeHierarchy(model) {
  if (!model?.active_hierarchy_id) return null;
  return hierarchyDefinitions(model).find(item => item?.hierarchy_id === model.active_hierarchy_id) || null;
}

function nodeMemberRef(node) {
  if (typeof node?.canonical_ref === 'string' && node.canonical_ref) return node.canonical_ref;
  if (typeof node?.structural_ref === 'string' && node.structural_ref) return node.structural_ref;
  return null;
}

function hierarchyIndex(model) {
  const hierarchy = activeHierarchy(model);
  if (!hierarchy || !Array.isArray(hierarchy.memberships)) return null;

  const membershipByRef = new Map();
  const nodeByRef = new Map();
  const childrenByParent = new Map();
  const depthByRef = new Map();

  for (const node of model.nodes || []) {
    const ref = nodeMemberRef(node);
    if (ref) nodeByRef.set(ref, node);
  }
  for (const membership of hierarchy.memberships) {
    if (!membership || typeof membership.member_ref !== 'string' || !membership.member_ref) continue;
    membershipByRef.set(membership.member_ref, membership);
    if (typeof membership.parent_ref === 'string' && membership.parent_ref) {
      if (!childrenByParent.has(membership.parent_ref)) childrenByParent.set(membership.parent_ref, []);
      childrenByParent.get(membership.parent_ref).push(membership);
    }
  }
  for (const children of childrenByParent.values()) {
    children.sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.member_ref).localeCompare(String(b.member_ref)));
  }

  function depthOf(ref, activePath = new Set()) {
    if (depthByRef.has(ref)) return depthByRef.get(ref);
    if (activePath.has(ref)) throw new Error(`hierarchy membership cycle detected: ${ref}`);
    activePath.add(ref);
    const membership = membershipByRef.get(ref);
    const parentRef = membership?.parent_ref;
    const depth = typeof parentRef === 'string' && parentRef && membershipByRef.has(parentRef)
      ? depthOf(parentRef, activePath) + 1
      : 0;
    activePath.delete(ref);
    depthByRef.set(ref, depth);
    return depth;
  }
  for (const ref of membershipByRef.keys()) depthOf(ref);

  return { hierarchy, membershipByRef, nodeByRef, childrenByParent, depthByRef };
}

function dependencyReach(model, projectionId) {
  const adjacency = new Map();
  for (const link of model.links || []) {
    if (link?.link_kind !== 'dependency') continue;
    if (!adjacency.has(link.source_projection_id)) adjacency.set(link.source_projection_id, []);
    adjacency.get(link.source_projection_id).push(link.target_projection_id);
  }
  const seen = new Set();
  const stack = [...(adjacency.get(projectionId) || [])];
  while (stack.length) {
    const next = stack.pop();
    if (!next || seen.has(next)) continue;
    seen.add(next);
    stack.push(...(adjacency.get(next) || []));
  }
  return seen.size;
}

function defaultHierarchyAnchor(model, index = hierarchyIndex(model)) {
  if (!index) return null;
  const candidates = [];
  for (const [ref, membership] of index.membershipByRef.entries()) {
    if (index.depthByRef.get(ref) !== 0) continue;
    const node = index.nodeByRef.get(ref);
    if (!node || node.source_kind !== 'code_file') continue;
    candidates.push({
      projection_id: node.projection_id,
      reach: dependencyReach(model, node.projection_id),
      order: Number(membership.order || 0),
      label: String(node.label || ref),
    });
  }
  candidates.sort((a, b) => b.reach - a.reach || a.order - b.order || a.label.localeCompare(b.label));
  return candidates[0]?.projection_id || null;
}

function hierarchyView(model) {
  const hierarchyId = model?.active_hierarchy_id || null;
  const current = model?.hierarchy_view;
  if (!current || current.hierarchy_id !== hierarchyId) {
    model.hierarchy_view = {
      hierarchy_id: hierarchyId,
      start_level: 0,
      level_count: DEFAULT_HIERARCHY_LEVEL_COUNT,
      anchor_projection_id: defaultHierarchyAnchor(model),
      last_child_by_parent: {},
    };
  }
  return model.hierarchy_view;
}

function hierarchyDepthForProjection(model, projectionId) {
  const index = hierarchyIndex(model);
  if (!index) return null;
  const node = (model.nodes || []).find(item => item?.projection_id === projectionId);
  const ref = nodeMemberRef(node);
  return ref && index.depthByRef.has(ref) ? index.depthByRef.get(ref) : null;
}

function setHierarchyLevelCount(model, levelCount) {
  const view = hierarchyView(model);
  if (levelCount === null || levelCount === 'all' || Number(levelCount) === 0) {
    view.level_count = null;
    view.start_level = 0;
    return view;
  }
  const next = Number(levelCount);
  if (!Number.isInteger(next) || next < 1 || next > 32) throw new Error('hierarchy level count must be an integer from 1 to 32, or all');
  view.level_count = next;
  return view;
}

function ensureProjectionVisible(model, projectionId) {
  const depth = hierarchyDepthForProjection(model, projectionId);
  if (depth === null) return hierarchyView(model);
  const view = hierarchyView(model);
  if (view.level_count === null) {
    view.start_level = 0;
    return view;
  }
  if (depth < view.start_level) view.start_level = depth;
  else if (depth >= view.start_level + view.level_count) view.start_level = depth - view.level_count + 1;
  return view;
}

function visibleProjectionIds(model) {
  const index = hierarchyIndex(model);
  if (!index) return new Set((model.nodes || []).map(node => node.projection_id));
  const view = hierarchyView(model);
  const start = Math.max(0, Number(view.start_level) || 0);
  const end = view.level_count === null ? Infinity : start + view.level_count;
  const visible = new Set();
  for (const node of model.nodes || []) {
    const ref = nodeMemberRef(node);
    if (!ref || !index.depthByRef.has(ref)) continue;
    const depth = index.depthByRef.get(ref);
    if (depth >= start && depth < end) visible.add(node.projection_id);
  }
  return visible;
}

function hierarchyNavigationTarget(model, projectionId, direction) {
  if (!['up', 'down'].includes(direction)) throw new Error(`unsupported hierarchy navigation direction: ${direction}`);
  const index = hierarchyIndex(model);
  if (!index) return null;
  const node = (model.nodes || []).find(item => item?.projection_id === projectionId);
  const ref = nodeMemberRef(node);
  if (!ref) return null;
  const membership = index.membershipByRef.get(ref);
  if (!membership) return null;
  const view = hierarchyView(model);

  let targetRef = null;
  if (direction === 'down') {
    targetRef = typeof membership.parent_ref === 'string' && membership.parent_ref ? membership.parent_ref : null;
    if (targetRef) view.last_child_by_parent[targetRef] = ref;
  } else {
    const children = index.childrenByParent.get(ref) || [];
    const remembered = view.last_child_by_parent[ref];
    targetRef = children.some(item => item.member_ref === remembered) ? remembered : children[0]?.member_ref || null;
  }
  const target = targetRef ? index.nodeByRef.get(targetRef) : null;
  if (!target?.projection_id) return null;
  ensureProjectionVisible(model, target.projection_id);
  return target.projection_id;
}

function centeredGridPositions(count, xSpacing = 2.7, zSpacing = 2.2) {
  if (count <= 0) return [];
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const positions = [];
  for (let index = 0; index < count; index++) {
    const row = Math.floor(index / columns);
    const column = index % columns;
    positions.push([
      (column - (columns - 1) / 2) * xSpacing,
      (row - (rows - 1) / 2) * zSpacing,
    ]);
  }
  return positions;
}

function hierarchyPositionMap(model, groupOffset = 0) {
  if (model?.adapter !== 'pure-codebase') return null;
  const index = hierarchyIndex(model);
  if (!index) return null;
  const visible = visibleProjectionIds(model);
  const view = hierarchyView(model);
  const levels = new Map();
  for (const node of model.nodes || []) {
    if (!visible.has(node.projection_id)) continue;
    const ref = nodeMemberRef(node);
    const depth = ref ? index.depthByRef.get(ref) : null;
    if (!Number.isInteger(depth)) continue;
    if (!levels.has(depth)) levels.set(depth, []);
    levels.get(depth).push(node);
  }

  const positions = new Map();
  const groupX = groupOffset * 0.45;
  for (const [depth, nodes] of [...levels.entries()].sort((a, b) => a[0] - b[0])) {
    nodes.sort((a, b) => {
      const ma = index.membershipByRef.get(nodeMemberRef(a));
      const mb = index.membershipByRef.get(nodeMemberRef(b));
      return Number(ma?.order || 0) - Number(mb?.order || 0) || String(a.label || '').localeCompare(String(b.label || ''));
    });
    const grid = centeredGridPositions(nodes.length);
    if (depth === 0 && view.anchor_projection_id) {
      const anchorIndex = nodes.findIndex(node => node.projection_id === view.anchor_projection_id);
      if (anchorIndex >= 0 && grid.length) {
        let centerIndex = 0;
        let centerDistance = Infinity;
        grid.forEach(([x, z], indexPosition) => {
          const distance = x * x + z * z;
          if (distance < centerDistance) {
            centerDistance = distance;
            centerIndex = indexPosition;
          }
        });
        [nodes[anchorIndex], nodes[centerIndex]] = [nodes[centerIndex], nodes[anchorIndex]];
      }
    }
    nodes.forEach((node, indexPosition) => {
      const [x, z] = grid[indexPosition];
      positions.set(node.projection_id, [groupX + x, 2.2 + (depth - view.start_level) * 3.0, z]);
    });
  }
  return positions;
}

function hierarchySlot(node, model) {
  const hierarchyId = model?.active_hierarchy_id;
  const slots = node?.hierarchy_layout_slots;
  if (hierarchyId && slots && typeof slots === 'object' && slots[hierarchyId]) return slots[hierarchyId];
  return node.layout_slot;
}

function projectionPosition(node, groupOffset = 0, model = null, hierarchyPositions = null) {
  const base = hierarchyPositions?.get(node.projection_id) || slotPosition(hierarchySlot(node, model), groupOffset);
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
  const visible = visibleProjectionIds(model);
  const hierarchyPositions = hierarchyPositionMap(model, groupOffset);
  const nodes = model.nodes.filter(node => visible.has(node.projection_id)).map(node => {
    const position = projectionPosition(node, groupOffset, model, hierarchyPositions);
    state.selectedProjectionPositions?.set(node.projection_id, position);
    return {
      ...node,
      render_id: node.projection_id,
      position,
      half_size: node.structural_kind === 'file' ? [.95, .42, .18] : [.72, .34, .16],
    };
  });
  const byId = new Map(nodes.map(node => [node.projection_id, node]));
  const links = model.links.filter(link => linkVisibleInActiveHierarchy(link, model)).filter(link =>
    byId.has(link.source_projection_id) && byId.has(link.target_projection_id)
  ).map(link => ({
    ...link,
    source: byId.get(link.source_projection_id),
    target: byId.get(link.target_projection_id),
  }));
  return {
    kind: 'repository_renderer_scene',
    source_id: model.source_id,
    active_hierarchy_id: model.active_hierarchy_id || null,
    hierarchy_view: model.hierarchy_view || null,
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
  hierarchyIndex,
  hierarchyView,
  hierarchyDepthForProjection,
  setHierarchyLevelCount,
  ensureProjectionVisible,
  visibleProjectionIds,
  hierarchyNavigationTarget,
  defaultHierarchyAnchor,
  hierarchyPositionMap,
  DEFAULT_HIERARCHY_LEVEL_COUNT,
});
