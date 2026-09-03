// Read-only renderer for repository and codebase projections mounted into a Workspace.
import { Drawing } from './drawing.js';
import { state } from './structure_runtime.js';

const DEFAULT_HIERARCHY_LEVEL_COUNT = 4;
const DEFAULT_SELECTION_DEPTH = 5;
const FALLBACK_HIERARCHY_ID = 'repository_structure';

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

function declaredHierarchyDefinitions(model) {
  const declared = Array.isArray(model?.available_hierarchies) && model.available_hierarchies.length
    ? model.available_hierarchies
    : model?.hierarchies;
  return Array.isArray(declared)
    ? declared.filter(item => item && typeof item.hierarchy_id === 'string' && item.hierarchy_id)
    : [];
}

function hasFallbackStructure(model) {
  if (!Array.isArray(model?.nodes) || !model.nodes.length) return false;
  return (model.links || []).some(link =>
    link && ['contains', 'owns_property', 'hierarchy', 'containment'].includes(link.link_kind)
  ) || model.nodes.some(node => Number.isInteger(Number(node?.layout_slot?.depth)));
}

function hierarchyDefinitions(model) {
  const declared = declaredHierarchyDefinitions(model);
  if (declared.length) {
    return declared.map(item => ({
      hierarchy_id: item.hierarchy_id,
      label: item.label || item.hierarchy_id,
      kind: item.kind || null,
      default: Boolean(item.default),
      virtual: false,
    }));
  }
  if (!hasFallbackStructure(model)) return [];
  return [{
    hierarchy_id: FALLBACK_HIERARCHY_ID,
    label: 'Repository Structure',
    kind: 'structural',
    default: true,
    virtual: true,
  }];
}

function activeHierarchy(model) {
  const hierarchies = Array.isArray(model?.hierarchies) ? model.hierarchies : [];
  if (!hierarchies.length) return null;
  const requested = model?.active_hierarchy_id;
  if (requested) {
    const match = hierarchies.find(item => item?.hierarchy_id === requested);
    if (match) return match;
  }
  return hierarchies.find(item => item?.default) || hierarchies[0] || null;
}

function explicitNodeMemberRef(node) {
  if (typeof node?.canonical_ref === 'string' && node.canonical_ref) return node.canonical_ref;
  if (typeof node?.structural_ref === 'string' && node.structural_ref) return node.structural_ref;
  return null;
}

function finalizeHierarchyIndex({ hierarchy, membershipByRef, nodeByRef, refByProjectionId, childrenByParent }) {
  const depthByRef = new Map();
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

  return { hierarchy, membershipByRef, nodeByRef, refByProjectionId, childrenByParent, depthByRef };
}

function explicitHierarchyIndex(model, hierarchy) {
  if (!hierarchy || !Array.isArray(hierarchy.memberships)) return null;
  const membershipByRef = new Map();
  const nodeByRef = new Map();
  const refByProjectionId = new Map();
  const childrenByParent = new Map();

  for (const node of model.nodes || []) {
    const ref = explicitNodeMemberRef(node);
    if (!ref) continue;
    nodeByRef.set(ref, node);
    refByProjectionId.set(node.projection_id, ref);
  }
  for (const membership of hierarchy.memberships) {
    if (!membership || typeof membership.member_ref !== 'string' || !membership.member_ref) continue;
    membershipByRef.set(membership.member_ref, membership);
    if (typeof membership.parent_ref === 'string' && membership.parent_ref) {
      if (!childrenByParent.has(membership.parent_ref)) childrenByParent.set(membership.parent_ref, []);
      childrenByParent.get(membership.parent_ref).push(membership);
    }
  }
  return finalizeHierarchyIndex({ hierarchy, membershipByRef, nodeByRef, refByProjectionId, childrenByParent });
}

function fallbackHierarchyIndex(model) {
  if (!hasFallbackStructure(model)) return null;
  const hierarchy = {
    hierarchy_id: FALLBACK_HIERARCHY_ID,
    label: 'Repository Structure',
    kind: 'structural',
    default: true,
    virtual: true,
  };
  const membershipByRef = new Map();
  const nodeByRef = new Map();
  const refByProjectionId = new Map();
  const childrenByParent = new Map();
  const parentByChild = new Map();

  for (const link of model.links || []) {
    if (!link || !['contains', 'owns_property', 'hierarchy', 'containment'].includes(link.link_kind)) continue;
    if (link.link_kind === 'hierarchy' && model.active_hierarchy_id && link.hierarchy_id && link.hierarchy_id !== model.active_hierarchy_id) continue;
    if (!parentByChild.has(link.target_projection_id)) parentByChild.set(link.target_projection_id, link.source_projection_id);
  }

  for (const [index, node] of (model.nodes || []).entries()) {
    if (!node?.projection_id) continue;
    const ref = node.projection_id;
    const parentProjectionId = parentByChild.get(node.projection_id) || null;
    const order = Number.isInteger(Number(node?.layout_slot?.order))
      ? Number(node.layout_slot.order)
      : index;
    const membership = {
      membership_id: `${FALLBACK_HIERARCHY_ID}::${ref}`,
      member_ref: ref,
      member_kind: node.semantic_node ? 'entity' : 'projection',
      parent_ref: parentProjectionId,
      order,
    };
    membershipByRef.set(ref, membership);
    nodeByRef.set(ref, node);
    refByProjectionId.set(node.projection_id, ref);
    if (parentProjectionId) {
      if (!childrenByParent.has(parentProjectionId)) childrenByParent.set(parentProjectionId, []);
      childrenByParent.get(parentProjectionId).push(membership);
    }
  }
  return finalizeHierarchyIndex({ hierarchy, membershipByRef, nodeByRef, refByProjectionId, childrenByParent });
}

function hierarchyIndex(model) {
  const explicit = explicitHierarchyIndex(model, activeHierarchy(model));
  return explicit || fallbackHierarchyIndex(model);
}

function projectionRef(index, projectionId) {
  return index?.refByProjectionId.get(projectionId) || null;
}

function dependencyGraph(model) {
  const up = new Map();
  const down = new Map();
  const add = (map, source, target) => {
    if (!source || !target) return;
    if (!map.has(source)) map.set(source, []);
    map.get(source).push(target);
  };
  for (const link of model.links || []) {
    if (!link || link.link_kind !== 'dependency') continue;
    let dependent = link.source_projection_id;
    let dependency = link.target_projection_id;
    if (model.adapter !== 'pure-codebase' && link.semantic_status === 'canonical') {
      dependency = link.source_projection_id;
      dependent = link.target_projection_id;
    }
    add(up, dependent, dependency);
    add(down, dependency, dependent);
  }
  return { up, down };
}

function dependencyReach(model, projectionId) {
  const graph = dependencyGraph(model);
  const seen = new Set();
  const stack = [...(graph.up.get(projectionId) || [])];
  while (stack.length) {
    const next = stack.pop();
    if (!next || seen.has(next)) continue;
    seen.add(next);
    stack.push(...(graph.up.get(next) || []));
  }
  return seen.size;
}

function defaultHierarchyAnchor(model, index = hierarchyIndex(model)) {
  if (!index) return null;
  const candidates = [];
  for (const [ref, membership] of index.membershipByRef.entries()) {
    if (index.depthByRef.get(ref) !== 0) continue;
    const node = index.nodeByRef.get(ref);
    if (!node) continue;
    const isCodeFile = node.source_kind === 'code_file';
    const isFile = node.structural_kind === 'file' || isCodeFile;
    candidates.push({
      projection_id: node.projection_id,
      code_priority: isCodeFile ? 2 : (isFile ? 1 : 0),
      reach: dependencyReach(model, node.projection_id),
      order: Number(membership.order || 0),
      label: String(node.label || ref),
    });
  }
  candidates.sort((a, b) =>
    b.code_priority - a.code_priority
    || b.reach - a.reach
    || a.order - b.order
    || a.label.localeCompare(b.label)
  );
  return candidates[0]?.projection_id || (model.nodes || [])[0]?.projection_id || null;
}

function hierarchyView(model) {
  const defs = hierarchyDefinitions(model);
  const hierarchyId = model?.active_hierarchy_id || defs.find(item => item.default)?.hierarchy_id || defs[0]?.hierarchy_id || null;
  const current = model?.hierarchy_view;
  if (!current || current.hierarchy_id !== hierarchyId) {
    model.hierarchy_view = {
      hierarchy_id: hierarchyId,
      start_level: 0,
      hierarchy_depth: DEFAULT_HIERARCHY_LEVEL_COUNT,
      level_count: DEFAULT_HIERARCHY_LEVEL_COUNT,
      selection_depth: DEFAULT_SELECTION_DEPTH,
      anchor_projection_id: defaultHierarchyAnchor(model),
      last_child_by_parent: {},
    };
  } else {
    if (!Object.hasOwn(current, 'hierarchy_depth')) current.hierarchy_depth = current.level_count ?? DEFAULT_HIERARCHY_LEVEL_COUNT;
    if (!Object.hasOwn(current, 'level_count')) current.level_count = current.hierarchy_depth;
    if (!Object.hasOwn(current, 'selection_depth')) current.selection_depth = DEFAULT_SELECTION_DEPTH;
  }
  return model.hierarchy_view;
}

function hierarchyDepthForProjection(model, projectionId) {
  const index = hierarchyIndex(model);
  const ref = projectionRef(index, projectionId);
  return ref && index?.depthByRef.has(ref) ? index.depthByRef.get(ref) : null;
}

function setHierarchyLevelCount(model, levelCount) {
  const view = hierarchyView(model);
  if (levelCount === null || levelCount === 'all' || Number(levelCount) === 0) {
    view.hierarchy_depth = null;
    view.level_count = null;
    view.start_level = 0;
    return view;
  }
  const next = Number(levelCount);
  if (!Number.isInteger(next) || next < 1 || next > 32) throw new Error('hierarchy depth must be an integer from 1 to 32, or all');
  view.hierarchy_depth = next;
  view.level_count = next;
  return view;
}

function setSelectionDepth(model, selectionDepth) {
  const view = hierarchyView(model);
  if (selectionDepth === null || selectionDepth === 'all' || Number(selectionDepth) === 0) {
    view.selection_depth = null;
    return view;
  }
  const next = Number(selectionDepth);
  if (!Number.isInteger(next) || next < 1 || next > 64) throw new Error('selection depth must be an integer from 1 to 64, or all');
  view.selection_depth = next;
  return view;
}

function ensureProjectionVisible(model, projectionId) {
  const depth = hierarchyDepthForProjection(model, projectionId);
  const view = hierarchyView(model);
  if (depth === null || state.activeProjectionId === projectionId) return view;
  if (view.hierarchy_depth === null) {
    view.start_level = 0;
    return view;
  }
  if (depth < view.start_level) view.start_level = depth;
  else if (depth >= view.start_level + view.hierarchy_depth) view.start_level = depth - view.hierarchy_depth + 1;
  return view;
}

function selectedProjectionForModel(model) {
  const id = state.activeProjectionId;
  return id && (model.nodes || []).some(node => node?.projection_id === id) ? id : null;
}

function hierarchyAncestorIds(index, projectionId) {
  const result = new Set();
  let ref = projectionRef(index, projectionId);
  const seen = new Set();
  while (ref && !seen.has(ref)) {
    seen.add(ref);
    const node = index.nodeByRef.get(ref);
    if (node?.projection_id) result.add(node.projection_id);
    const parentRef = index.membershipByRef.get(ref)?.parent_ref;
    ref = typeof parentRef === 'string' && parentRef ? parentRef : null;
  }
  return result;
}

function hierarchyDescendantIds(index, projectionId, hierarchyDepth) {
  const result = new Set();
  const ref = projectionRef(index, projectionId);
  if (!ref) return result;
  const maxDepth = hierarchyDepth === null ? Infinity : Math.max(0, Number(hierarchyDepth) - 1);
  const queue = [{ ref, depth: 0 }];
  const seen = new Set();
  while (queue.length) {
    const current = queue.shift();
    if (!current || seen.has(current.ref)) continue;
    seen.add(current.ref);
    const node = index.nodeByRef.get(current.ref);
    if (node?.projection_id) result.add(node.projection_id);
    if (current.depth >= maxDepth) continue;
    for (const child of index.childrenByParent.get(current.ref) || []) {
      queue.push({ ref: child.member_ref, depth: current.depth + 1 });
    }
  }
  return result;
}

function dependencyFocus(model, projectionId, selectionDepth = hierarchyView(model).selection_depth) {
  const graph = dependencyGraph(model);
  const maxUp = selectionDepth === null ? Infinity : Number(selectionDepth);
  const upDepthById = new Map([[projectionId, 0]]);
  const downDepthById = new Map([[projectionId, 0]]);

  const upQueue = [projectionId];
  while (upQueue.length) {
    const current = upQueue.shift();
    const depth = upDepthById.get(current) || 0;
    if (depth >= maxUp) continue;
    for (const next of graph.up.get(current) || []) {
      if (upDepthById.has(next)) continue;
      upDepthById.set(next, depth + 1);
      upQueue.push(next);
    }
  }

  const downQueue = [projectionId];
  while (downQueue.length) {
    const current = downQueue.shift();
    const depth = downDepthById.get(current) || 0;
    for (const next of graph.down.get(current) || []) {
      if (downDepthById.has(next)) continue;
      downDepthById.set(next, depth + 1);
      downQueue.push(next);
    }
  }

  const ids = new Set([...upDepthById.keys(), ...downDepthById.keys()]);
  return { ids, upDepthById, downDepthById };
}

function visibleProjectionIds(model) {
  const index = hierarchyIndex(model);
  if (!index) return new Set((model.nodes || []).map(node => node.projection_id));
  const view = hierarchyView(model);
  const selected = selectedProjectionForModel(model);

  if (!selected) {
    const start = Math.max(0, Number(view.start_level) || 0);
    const end = view.hierarchy_depth === null ? Infinity : start + view.hierarchy_depth;
    const visible = new Set();
    for (const node of model.nodes || []) {
      const ref = projectionRef(index, node.projection_id);
      if (!ref || !index.depthByRef.has(ref)) continue;
      const depth = index.depthByRef.get(ref);
      if (depth >= start && depth < end) visible.add(node.projection_id);
    }
    return visible;
  }

  const visible = hierarchyAncestorIds(index, selected);
  for (const id of hierarchyDescendantIds(index, selected, view.hierarchy_depth)) visible.add(id);

  const dependency = dependencyFocus(model, selected, view.selection_depth);
  for (const id of dependency.ids) {
    visible.add(id);
    for (const ancestorId of hierarchyAncestorIds(index, id)) visible.add(ancestorId);
  }
  return visible;
}

function sameLevelRefs(index, ref) {
  const depth = index.depthByRef.get(ref);
  if (!Number.isInteger(depth)) return [];
  return [...index.membershipByRef.values()]
    .filter(membership => index.depthByRef.get(membership.member_ref) === depth)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.member_ref).localeCompare(String(b.member_ref)))
    .map(membership => membership.member_ref);
}

function hierarchyNavigationTarget(model, projectionId, direction, options = {}) {
  if (!['up', 'down', 'left', 'right'].includes(direction)) throw new Error(`unsupported hierarchy navigation direction: ${direction}`);
  const preview = Boolean(options.preview);
  const index = hierarchyIndex(model);
  if (!index) return null;
  const ref = projectionRef(index, projectionId);
  if (!ref) return null;
  const membership = index.membershipByRef.get(ref);
  if (!membership) return null;
  const view = hierarchyView(model);

  let targetRef = null;
  if (direction === 'down') {
    targetRef = typeof membership.parent_ref === 'string' && membership.parent_ref ? membership.parent_ref : null;
    if (targetRef && !preview) view.last_child_by_parent[targetRef] = ref;
  } else if (direction === 'up') {
    const children = index.childrenByParent.get(ref) || [];
    const remembered = view.last_child_by_parent[ref];
    targetRef = children.some(item => item.member_ref === remembered) ? remembered : children[0]?.member_ref || null;
  } else {
    const level = sameLevelRefs(index, ref);
    const currentIndex = level.indexOf(ref);
    const delta = direction === 'left' ? -1 : 1;
    const nextIndex = currentIndex + delta;
    targetRef = currentIndex >= 0 && nextIndex >= 0 && nextIndex < level.length ? level[nextIndex] : null;
  }

  const target = targetRef ? index.nodeByRef.get(targetRef) : null;
  if (!target?.projection_id) return null;
  if (!preview) ensureProjectionVisible(model, target.projection_id);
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
  const index = hierarchyIndex(model);
  if (!index) return null;
  const visible = visibleProjectionIds(model);
  const view = hierarchyView(model);
  const levels = new Map();
  const visibleDepths = [];
  for (const node of model.nodes || []) {
    if (!visible.has(node.projection_id)) continue;
    const ref = projectionRef(index, node.projection_id);
    const depth = ref ? index.depthByRef.get(ref) : null;
    if (!Number.isInteger(depth)) continue;
    visibleDepths.push(depth);
    if (!levels.has(depth)) levels.set(depth, []);
    levels.get(depth).push(node);
  }

  const positions = new Map();
  const groupX = groupOffset * 4.0;
  const minDepth = visibleDepths.length ? Math.min(...visibleDepths) : 0;
  for (const [depth, nodes] of [...levels.entries()].sort((a, b) => a[0] - b[0])) {
    nodes.sort((a, b) => {
      const ra = projectionRef(index, a.projection_id);
      const rb = projectionRef(index, b.projection_id);
      const ma = ra ? index.membershipByRef.get(ra) : null;
      const mb = rb ? index.membershipByRef.get(rb) : null;
      return Number(ma?.order || 0) - Number(mb?.order || 0) || String(a.label || '').localeCompare(String(b.label || ''));
    });
    const grid = centeredGridPositions(nodes.length);
    nodes.forEach((node, indexPosition) => {
      const [x, z] = grid[indexPosition];
      positions.set(node.projection_id, [groupX + x, 2.2 + (depth - minDepth) * 3.0, z]);
    });
  }

  const selected = selectedProjectionForModel(model);
  if (!selected) return positions;

  const dependency = dependencyFocus(model, selected, view.selection_depth);
  const maxDown = Math.max(0, ...dependency.downDepthById.values());
  const selectedY = 2.2 + maxDown * 3.2;
  const layers = new Map();
  const layerById = new Map([[selected, 0]]);
  for (const [id, depth] of dependency.downDepthById.entries()) {
    if (id !== selected) layerById.set(id, -depth);
  }
  for (const [id, depth] of dependency.upDepthById.entries()) {
    if (id !== selected && !layerById.has(id)) layerById.set(id, depth);
  }
  for (const [id, layer] of layerById.entries()) {
    if (!visible.has(id)) continue;
    if (!layers.has(layer)) layers.set(layer, []);
    const node = (model.nodes || []).find(item => item?.projection_id === id);
    if (node) layers.get(layer).push(node);
  }
  for (const [layer, nodes] of [...layers.entries()].sort((a, b) => a[0] - b[0])) {
    nodes.sort((a, b) => String(a.label || a.projection_id).localeCompare(String(b.label || b.projection_id)));
    const grid = centeredGridPositions(nodes.length, 3.0, 2.5);
    nodes.forEach((node, indexPosition) => {
      const [x, z] = grid[indexPosition];
      positions.set(node.projection_id, [groupX + x, selectedY + layer * 3.2, z]);
    });
  }

  for (const [id, position] of positions.entries()) {
    if (layerById.has(id)) continue;
    positions.set(id, [position[0] - 7.5, position[1], position[2]]);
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
  if (['hierarchy', 'containment', 'contains', 'owns_property'].includes(link.link_kind)) return [.34, .38, .45];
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
    active_hierarchy_id: model.active_hierarchy_id || hierarchyView(model).hierarchy_id || null,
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
  hierarchyDefinitions,
  hierarchyIndex,
  hierarchyView,
  hierarchyDepthForProjection,
  setHierarchyLevelCount,
  setSelectionDepth,
  ensureProjectionVisible,
  visibleProjectionIds,
  hierarchyNavigationTarget,
  defaultHierarchyAnchor,
  hierarchyPositionMap,
  dependencyFocus,
  dependencyGraph,
  DEFAULT_HIERARCHY_LEVEL_COUNT,
  DEFAULT_SELECTION_DEPTH,
});
