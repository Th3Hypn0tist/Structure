// StructureTree projection layout/navigation. A Projection Abstraction chooses
// one hierarchy, one root member and a depth. Selection is not visibility state.
import { state } from './structure_runtime.js';
import { ProjectionLanguage } from './projection_language.js';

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

function declaredHierarchyDefinitions(model) {
  const declared = Array.isArray(model?.available_hierarchies) && model.available_hierarchies.length
    ? model.available_hierarchies
    : model?.hierarchies;
  return Array.isArray(declared)
    ? declared.filter(item => item && typeof item.hierarchy_id === 'string' && item.hierarchy_id)
    : [];
}

function hierarchyDefinitions(model) {
  return declaredHierarchyDefinitions(model).map(item => ({
    hierarchy_id: item.hierarchy_id,
    label: item.label || item.hierarchy_id,
    kind: item.kind || null,
    default: Boolean(item.default),
    virtual: false,
  }));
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
  if (typeof node?.observed_entity_ref === 'string' && node.observed_entity_ref) return node.observed_entity_ref;
  if (typeof node?.entity_id === 'string' && node.entity_id) return node.entity_id;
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
    const parentRef = membershipByRef.get(ref)?.parent_ref;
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

function hierarchyIndex(model) { return explicitHierarchyIndex(model, activeHierarchy(model)); }
function projectionRef(index, projectionId) { return index?.refByProjectionId.get(projectionId) || null; }

function defaultHierarchyAnchor(model, index = hierarchyIndex(model)) {
  if (!index) return null;
  const roots = [...index.membershipByRef.values()]
    .filter(item => !(typeof item.parent_ref === 'string' && item.parent_ref && index.membershipByRef.has(item.parent_ref)))
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.member_ref).localeCompare(String(b.member_ref)));
  for (const membership of roots) {
    const node = index.nodeByRef.get(membership.member_ref);
    if (node?.projection_id) return node.projection_id;
  }
  return (model.nodes || [])[0]?.projection_id || null;
}

function hierarchyView(model) {
  const defs = hierarchyDefinitions(model);
  const hierarchyId = model?.active_hierarchy_id || defs.find(item => item.default)?.hierarchy_id || defs[0]?.hierarchy_id || null;
  const current = model?.hierarchy_view;
  if (!current || current.hierarchy_id !== hierarchyId) {
    model.hierarchy_view = {
      hierarchy_id: hierarchyId,
      hierarchy_depth: DEFAULT_HIERARCHY_LEVEL_COUNT,
      level_count: DEFAULT_HIERARCHY_LEVEL_COUNT,
      anchor_projection_id: defaultHierarchyAnchor(model),
      last_child_by_parent: {},
    };
  } else {
    if (!Object.hasOwn(current, 'hierarchy_depth')) current.hierarchy_depth = current.level_count ?? DEFAULT_HIERARCHY_LEVEL_COUNT;
    if (!Object.hasOwn(current, 'level_count')) current.level_count = current.hierarchy_depth;
    if (!Object.hasOwn(current, 'anchor_projection_id')) current.anchor_projection_id = defaultHierarchyAnchor(model);
    if (!current.last_child_by_parent || typeof current.last_child_by_parent !== 'object') current.last_child_by_parent = {};
    delete current.selection_depth;
    delete current.start_level;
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
    return view;
  }
  const next = Number(levelCount);
  if (!Number.isInteger(next) || next < 1 || next > 32) throw new Error('hierarchy depth must be an integer from 1 to 32, or all');
  view.hierarchy_depth = next;
  view.level_count = next;
  return view;
}

function setProjectionRoot(model, projectionId) {
  const index = hierarchyIndex(model);
  if (!index || !projectionRef(index, projectionId)) throw new Error(`projection root is not a member of active hierarchy: ${projectionId}`);
  hierarchyView(model).anchor_projection_id = projectionId;
  return projectionId;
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
    for (const child of index.childrenByParent.get(current.ref) || []) queue.push({ ref: child.member_ref, depth: current.depth + 1 });
  }
  return result;
}

function visibleProjectionIds(model) {
  const index = hierarchyIndex(model);
  if (!index) return new Set((model.nodes || []).map(node => node.projection_id));
  const view = hierarchyView(model);
  const root = view.anchor_projection_id || defaultHierarchyAnchor(model, index);
  if (!root) return new Set();
  return hierarchyDescendantIds(index, root, view.hierarchy_depth);
}

function siblingRefs(index, ref) {
  const membership = index.membershipByRef.get(ref);
  if (!membership) return [];
  const parentRef = typeof membership.parent_ref === 'string' && membership.parent_ref ? membership.parent_ref : null;
  const siblings = parentRef
    ? (index.childrenByParent.get(parentRef) || [])
    : [...index.membershipByRef.values()].filter(item => !(typeof item.parent_ref === 'string' && item.parent_ref && index.membershipByRef.has(item.parent_ref)));
  return [...siblings]
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.member_ref).localeCompare(String(b.member_ref)))
    .map(item => item.member_ref);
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
    const siblings = siblingRefs(index, ref);
    const currentIndex = siblings.indexOf(ref);
    const nextIndex = currentIndex + (direction === 'left' ? -1 : 1);
    targetRef = currentIndex >= 0 && nextIndex >= 0 && nextIndex < siblings.length ? siblings[nextIndex] : null;
  }
  const target = targetRef ? index.nodeByRef.get(targetRef) : null;
  return target?.projection_id || null;
}

function centeredGridPositions(count, xSpacing = 2.7, zSpacing = 2.2) {
  if (count <= 0) return [];
  const columns = Math.ceil(Math.sqrt(count));
  const positions = [];
  for (let index = 0; index < count; index++) {
    const row = Math.floor(index / columns);
    const column = index % columns;
    positions.push([(column - (columns - 1) / 2) * xSpacing, row * zSpacing]);
  }
  return positions;
}

function hierarchyPositionMap(model, groupOffset = 0) {
  const index = hierarchyIndex(model);
  if (!index) return null;
  const visible = visibleProjectionIds(model);
  const view = hierarchyView(model);
  const rootRef = projectionRef(index, view.anchor_projection_id);
  const rootDepth = rootRef && index.depthByRef.has(rootRef) ? index.depthByRef.get(rootRef) : 0;
  const levels = new Map();
  for (const node of model.nodes || []) {
    if (!visible.has(node.projection_id)) continue;
    const ref = projectionRef(index, node.projection_id);
    const absoluteDepth = ref ? index.depthByRef.get(ref) : null;
    if (!Number.isInteger(absoluteDepth)) continue;
    const relativeDepth = absoluteDepth - rootDepth;
    if (!levels.has(relativeDepth)) levels.set(relativeDepth, []);
    levels.get(relativeDepth).push(node);
  }
  const positions = new Map();
  const groupX = groupOffset * 4.0;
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
      positions.set(node.projection_id, [groupX + x, 2.2 + depth * 3.0, z]);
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

function linkVisibleInActiveHierarchy(link, model) {
  if (link.link_kind !== 'hierarchy') return true;
  if (!model.active_hierarchy_id) return true;
  return link.hierarchy_id === model.active_hierarchy_id;
}

function buildScene(model, groupOffset = 0) {
  if (!model || model.kind !== 'repository_projection_model') throw new Error('repository scene requires repository_projection_model');
  const visible = visibleProjectionIds(model);
  const hierarchyPositions = hierarchyPositionMap(model, groupOffset);
  const sharedHalfSize = ProjectionLanguage.nodeHalfScale();
  const nodes = model.nodes.filter(node => visible.has(node.projection_id)).map(node => {
    const position = projectionPosition(node, groupOffset, model, hierarchyPositions);
    return { ...node, render_id: node.projection_id, position, half_size: [...sharedHalfSize] };
  });
  const byId = new Map(nodes.map(node => [node.projection_id, node]));
  const links = model.links.filter(link => linkVisibleInActiveHierarchy(link, model)).filter(link =>
    byId.has(link.source_projection_id) && byId.has(link.target_projection_id)
  );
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

export const RepositoryProjectionScene = Object.freeze({
  buildScene,
  slotPosition,
  projectionPosition,
  linkVisibleInActiveHierarchy,
  hierarchyDefinitions,
  hierarchyIndex,
  hierarchyView,
  hierarchyDepthForProjection,
  setHierarchyLevelCount,
  setProjectionRoot,
  visibleProjectionIds,
  hierarchyNavigationTarget,
  defaultHierarchyAnchor,
  hierarchyPositionMap,
  DEFAULT_HIERARCHY_LEVEL_COUNT,
});
