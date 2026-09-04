// StructureTree projection layout/navigation. A Projection Abstraction chooses
// one hierarchy, one root member and a depth. View/dimensionality never select topology.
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
  const declared = Array.isArray(model?.available_hierarchies) && model.available_hierarchies.length ? model.available_hierarchies : model?.hierarchies;
  return Array.isArray(declared) ? declared.filter(item => item && typeof item.hierarchy_id === 'string' && item.hierarchy_id) : [];
}
function hierarchyDefinitions(model) {
  return declaredHierarchyDefinitions(model).map(item => ({
    hierarchy_id: item.hierarchy_id,
    label: item.label || item.hierarchy_id,
    kind: item.kind || null,
    relation_type_ref: item.relation_type_ref || null,
    authority: item.authority || null,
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
function explicitNodeMemberRefs(node) {
  const refs = [];
  const append = value => {
    if (typeof value === 'string' && value && !refs.includes(value)) refs.push(value);
  };
  for (const field of ['structural_ref', 'identity_ref', 'canonical_binding_ref', 'canonical_ref', 'observed_entity_ref', 'entity_id']) append(node?.[field]);
  if (Array.isArray(node?.identity_aliases)) for (const value of node.identity_aliases) append(value);
  return refs;
}
function explicitNodeMemberRef(node) { return explicitNodeMemberRefs(node)[0] || null; }
function edgeChildRef(item) { return item?.member_ref || item?.child_ref || item?.target_ref || null; }
function edgeParentRef(item) { return item?.parent_ref || item?.source_ref || null; }
function edgeOrder(item) { return Number(item?.order || 0); }
function sortedEdges(values) {
  return [...values].sort((a, b) => edgeOrder(a) - edgeOrder(b)
    || String(edgeChildRef(a) || '').localeCompare(String(edgeChildRef(b) || ''))
    || String(edgeParentRef(a) || '').localeCompare(String(edgeParentRef(b) || '')));
}
function hierarchyIndexFor(model, hierarchy) {
  if (!hierarchy) return null;
  const sourceEdges = Array.isArray(hierarchy.edges) ? hierarchy.edges : Array.isArray(hierarchy.memberships) ? hierarchy.memberships : [];
  const referencedRefs = new Set();
  for (const item of sourceEdges) {
    const childRef = edgeChildRef(item);
    const parentRef = edgeParentRef(item);
    if (typeof childRef === 'string' && childRef) referencedRefs.add(childRef);
    if (typeof parentRef === 'string' && parentRef) referencedRefs.add(parentRef);
  }
  if (Array.isArray(hierarchy.memberships)) for (const membership of hierarchy.memberships) {
    if (typeof membership?.member_ref === 'string' && membership.member_ref) referencedRefs.add(membership.member_ref);
    if (typeof membership?.parent_ref === 'string' && membership.parent_ref) referencedRefs.add(membership.parent_ref);
  }

  const nodeByRef = new Map();
  const aliasesByProjectionId = new Map();
  const refByProjectionId = new Map();
  for (const node of model.nodes || []) {
    const refs = explicitNodeMemberRefs(node);
    if (!refs.length) continue;
    aliasesByProjectionId.set(node.projection_id, refs);
    for (const ref of refs) nodeByRef.set(ref, node);
  }
  for (const [projectionId, refs] of aliasesByProjectionId) {
    refByProjectionId.set(projectionId, refs.find(ref => referencedRefs.has(ref)) || refs[0]);
  }

  const childrenByParent = new Map();
  const parentsByChild = new Map();
  const memberOrder = new Map();
  const memberRefs = new Set();
  for (const item of sourceEdges) {
    const childRef = edgeChildRef(item);
    const parentRef = edgeParentRef(item);
    if (typeof childRef !== 'string' || !childRef || !nodeByRef.has(childRef)) continue;
    memberRefs.add(childRef);
    if (!memberOrder.has(childRef) || edgeOrder(item) < memberOrder.get(childRef)) memberOrder.set(childRef, edgeOrder(item));
    if (typeof parentRef !== 'string' || !parentRef || !nodeByRef.has(parentRef)) continue;
    memberRefs.add(parentRef);
    if (!memberOrder.has(parentRef)) memberOrder.set(parentRef, edgeOrder(item));
    if (!childrenByParent.has(parentRef)) childrenByParent.set(parentRef, []);
    if (!parentsByChild.has(childRef)) parentsByChild.set(childRef, []);
    childrenByParent.get(parentRef).push(item);
    parentsByChild.get(childRef).push(item);
  }
  if (Array.isArray(hierarchy.memberships)) for (const membership of hierarchy.memberships) {
    if (!membership || typeof membership.member_ref !== 'string' || !nodeByRef.has(membership.member_ref)) continue;
    memberRefs.add(membership.member_ref);
    if (!memberOrder.has(membership.member_ref)) memberOrder.set(membership.member_ref, edgeOrder(membership));
  }
  for (const [parentRef, values] of childrenByParent) childrenByParent.set(parentRef, sortedEdges(values));
  for (const [childRef, values] of parentsByChild) parentsByChild.set(childRef, sortedEdges(values));
  return { hierarchy, graph: Array.isArray(hierarchy.edges), nodeByRef, aliasesByProjectionId, refByProjectionId, childrenByParent, parentsByChild, memberRefs, memberOrder };
}
function hierarchyIndex(model) { return hierarchyIndexFor(model, activeHierarchy(model)); }
function projectionRef(index, projectionId) { return index?.refByProjectionId.get(projectionId) || null; }
function orderedRefs(index, refs) {
  return [...refs].sort((a, b) => Number(index.memberOrder.get(a) || 0) - Number(index.memberOrder.get(b) || 0) || String(a).localeCompare(String(b)));
}
function defaultHierarchyAnchor(model, index = hierarchyIndex(model)) {
  if (!index) return null;
  const roots = orderedRefs(index, [...index.memberRefs].filter(ref => !(index.parentsByChild.get(ref) || []).length));
  const candidates = roots.length ? roots : orderedRefs(index, index.memberRefs);
  for (const ref of candidates) {
    const node = index.nodeByRef.get(ref);
    if (node?.projection_id) return node.projection_id;
  }
  return (model.nodes || [])[0]?.projection_id || null;
}
function hierarchyView(model) {
  const defs = hierarchyDefinitions(model);
  const hierarchyId = model?.active_hierarchy_id || defs.find(item => item.default)?.hierarchy_id || defs[0]?.hierarchy_id || null;
  const current = model?.hierarchy_view;
  if (!current || current.hierarchy_id !== hierarchyId) {
    model.hierarchy_view = { hierarchy_id: hierarchyId, hierarchy_depth: DEFAULT_HIERARCHY_LEVEL_COUNT, level_count: DEFAULT_HIERARCHY_LEVEL_COUNT, anchor_projection_id: defaultHierarchyAnchor(model), last_child_by_parent: {}, last_parent_by_child: {} };
  } else {
    if (!Object.hasOwn(current, 'hierarchy_depth')) current.hierarchy_depth = current.level_count ?? DEFAULT_HIERARCHY_LEVEL_COUNT;
    if (!Object.hasOwn(current, 'level_count')) current.level_count = current.hierarchy_depth;
    if (!Object.hasOwn(current, 'anchor_projection_id')) current.anchor_projection_id = defaultHierarchyAnchor(model);
    if (!current.last_child_by_parent || typeof current.last_child_by_parent !== 'object') current.last_child_by_parent = {};
    if (!current.last_parent_by_child || typeof current.last_parent_by_child !== 'object') current.last_parent_by_child = {};
    delete current.selection_depth;
    delete current.start_level;
  }
  return model.hierarchy_view;
}
function traversalDepths(index, projectionId, hierarchyDepth) {
  const result = new Map();
  const ref = projectionRef(index, projectionId);
  if (!ref || !index.memberRefs.has(ref)) return result;
  const maxDepth = hierarchyDepth === null ? Infinity : Math.max(0, Number(hierarchyDepth));
  const queue = [{ ref, depth: 0 }];
  while (queue.length) {
    const current = queue.shift();
    if (!current) continue;
    const previous = result.get(current.ref);
    if (Number.isInteger(previous) && previous <= current.depth) continue;
    result.set(current.ref, current.depth);
    if (current.depth >= maxDepth) continue;
    for (const edge of index.childrenByParent.get(current.ref) || []) {
      const childRef = edgeChildRef(edge);
      if (childRef) queue.push({ ref: childRef, depth: current.depth + 1 });
    }
  }
  return result;
}
function hierarchyDepthForProjection(model, projectionId) {
  const index = hierarchyIndex(model);
  const root = hierarchyView(model).anchor_projection_id || defaultHierarchyAnchor(model, index);
  if (!index || !root) return null;
  const ref = projectionRef(index, projectionId);
  return ref ? traversalDepths(index, root, null).get(ref) ?? null : null;
}
function setHierarchyLevelCount(model, levelCount) {
  const view = hierarchyView(model);
  if (levelCount === null || levelCount === 'all' || Number(levelCount) === 0) { view.hierarchy_depth = null; view.level_count = null; return view; }
  const next = Number(levelCount);
  if (!Number.isInteger(next) || next < 1 || next > 32) throw new Error('hierarchy depth must be an integer from 1 to 32, or all');
  view.hierarchy_depth = next;
  view.level_count = next;
  return view;
}
function setProjectionRoot(model, projectionId) {
  const index = hierarchyIndex(model);
  const ref = projectionRef(index, projectionId);
  if (!index || !ref || !index.memberRefs.has(ref)) throw new Error(`projection root is not a member of active hierarchy: ${projectionId}`);
  hierarchyView(model).anchor_projection_id = projectionId;
  return projectionId;
}
function visibleProjectionIds(model) {
  const index = hierarchyIndex(model);
  if (!index) return new Set((model.nodes || []).map(node => node.projection_id));
  const view = hierarchyView(model);
  const root = view.anchor_projection_id || defaultHierarchyAnchor(model, index);
  if (!root) return new Set();
  const depths = traversalDepths(index, root, view.hierarchy_depth);
  return new Set([...depths.keys()].map(ref => index.nodeByRef.get(ref)?.projection_id).filter(Boolean));
}
function siblingRefs(index, ref) {
  const parentEdges = index.parentsByChild.get(ref) || [];
  if (!parentEdges.length) return orderedRefs(index, [...index.memberRefs].filter(candidate => !(index.parentsByChild.get(candidate) || []).length));
  const parentRef = edgeParentRef(parentEdges[0]);
  return orderedRefs(index, (index.childrenByParent.get(parentRef) || []).map(edgeChildRef).filter(Boolean));
}
function hierarchyNavigationTarget(model, projectionId, direction, options = {}) {
  if (!['up', 'down', 'left', 'right'].includes(direction)) throw new Error(`unsupported hierarchy navigation direction: ${direction}`);
  const preview = Boolean(options.preview);
  const index = hierarchyIndex(model);
  if (!index) return null;
  const ref = projectionRef(index, projectionId);
  if (!ref || !index.memberRefs.has(ref)) return null;
  const view = hierarchyView(model);
  let targetRef = null;
  if (direction === 'down') {
    const parents = index.parentsByChild.get(ref) || [];
    const remembered = view.last_parent_by_child[ref];
    targetRef = edgeParentRef(parents.find(edge => edgeParentRef(edge) === remembered) || parents[0]);
    if (targetRef && !preview) view.last_child_by_parent[targetRef] = ref;
  } else if (direction === 'up') {
    const children = index.childrenByParent.get(ref) || [];
    const remembered = view.last_child_by_parent[ref];
    targetRef = edgeChildRef(children.find(edge => edgeChildRef(edge) === remembered) || children[0]);
    if (targetRef && !preview) view.last_parent_by_child[targetRef] = ref;
  } else {
    const siblings = siblingRefs(index, ref);
    const currentIndex = siblings.indexOf(ref);
    const nextIndex = currentIndex + (direction === 'left' ? -1 : 1);
    targetRef = currentIndex >= 0 && nextIndex >= 0 && nextIndex < siblings.length ? siblings[nextIndex] : null;
  }
  return targetRef ? index.nodeByRef.get(targetRef)?.projection_id || null : null;
}
function centeredGridPositions(count, xSpacing = 2.7, zSpacing = 2.2) {
  if (count <= 0) return [];
  const columns = Math.ceil(Math.sqrt(count));
  return Array.from({ length: count }, (_, index) => { const row = Math.floor(index / columns); const column = index % columns; return [(column - (columns - 1) / 2) * xSpacing, row * zSpacing]; });
}
function hierarchyPositionMap(model, groupOffset = 0) {
  const index = hierarchyIndex(model);
  if (!index) return null;
  const view = hierarchyView(model);
  const root = view.anchor_projection_id || defaultHierarchyAnchor(model, index);
  if (!root) return new Map();
  const depths = traversalDepths(index, root, view.hierarchy_depth);
  const levels = new Map();
  for (const [ref, depth] of depths) {
    const node = index.nodeByRef.get(ref);
    if (!node) continue;
    if (!levels.has(depth)) levels.set(depth, []);
    levels.get(depth).push(node);
  }
  const positions = new Map();
  const groupX = groupOffset * 4.0;
  for (const [depth, nodes] of [...levels.entries()].sort((a, b) => a[0] - b[0])) {
    nodes.sort((a, b) => { const ra = projectionRef(index, a.projection_id); const rb = projectionRef(index, b.projection_id); return Number(index.memberOrder.get(ra) || 0) - Number(index.memberOrder.get(rb) || 0) || String(a.label || '').localeCompare(String(b.label || '')); });
    const grid = centeredGridPositions(nodes.length);
    nodes.forEach((node, indexPosition) => { const [x, z] = grid[indexPosition]; positions.set(node.projection_id, [groupX + x, 2.2 + depth * 3.0, z]); });
  }
  return positions;
}
function hierarchySlot(node, model) {
  const hierarchyId = model?.active_hierarchy_id;
  const slots = node?.hierarchy_layout_slots;
  if (hierarchyId && slots && typeof slots === 'object' && slots[hierarchyId]) return slots[hierarchyId];
  return node.layout_slot;
}
function projectionPosition(node, groupOffset = 0, model = null, hierarchyPositions = null) { return hierarchyPositions?.get(node.projection_id) || slotPosition(hierarchySlot(node, model), groupOffset); }
function relationHierarchyLinks(model, index, visibleProjectionIds) {
  if (!index?.graph) return [];
  const result = [];
  for (const edge of index.hierarchy.edges || []) {
    const sourceRef = edgeParentRef(edge); const targetRef = edgeChildRef(edge);
    const source = sourceRef ? index.nodeByRef.get(sourceRef) : null; const target = targetRef ? index.nodeByRef.get(targetRef) : null;
    if (!source || !target || !visibleProjectionIds.has(source.projection_id) || !visibleProjectionIds.has(target.projection_id)) continue;
    const relationType = edge.relation_type_ref || index.hierarchy.relation_type_ref || 'relation';
    result.push({ projection_id: edge.edge_id || `${index.hierarchy.hierarchy_id}:${source.projection_id}:${target.projection_id}`, source_id: model.source_id, source_projection_id: source.projection_id, target_projection_id: target.projection_id, link_kind: relationType, ruleset_ref: edge.ruleset_ref || null, semantic_status: edge.authority === 'canonical' ? 'canonical' : 'evidence', implementation_evidence: edge.evidence_kind === 'implementation_import', evidence_kind: edge.evidence_kind || null, canonical_dependency_status: edge.canonical_dependency_status || null, hierarchy_id: index.hierarchy.hierarchy_id });
  }
  return result;
}
function linkVisibleInActiveHierarchy(link, model) {
  if (link.link_kind !== 'hierarchy') return true;
  if (!model.active_hierarchy_id) return true;
  return link.hierarchy_id === model.active_hierarchy_id;
}
function buildScene(model, groupOffset = 0) {
  if (!model || model.kind !== 'repository_projection_model') throw new Error('repository scene requires repository_projection_model');
  const index = hierarchyIndex(model);
  const visible = visibleProjectionIds(model);
  const hierarchyPositions = hierarchyPositionMap(model, groupOffset);
  const sharedHalfSize = ProjectionLanguage.nodeHalfScale();
  const nodes = model.nodes.filter(node => visible.has(node.projection_id)).map(node => ({ ...node, render_id: node.projection_id, position: projectionPosition(node, groupOffset, model, hierarchyPositions), half_size: [...sharedHalfSize] }));
  const byId = new Map(nodes.map(node => [node.projection_id, node]));
  const links = index?.graph ? relationHierarchyLinks(model, index, visible) : model.links.filter(link => linkVisibleInActiveHierarchy(link, model)).filter(link => byId.has(link.source_projection_id) && byId.has(link.target_projection_id));
  return { kind: 'repository_renderer_scene', source_id: model.source_id, active_hierarchy_id: model.active_hierarchy_id || hierarchyView(model).hierarchy_id || null, hierarchy_kind: index?.hierarchy?.kind || null, hierarchy_relation_type_ref: index?.hierarchy?.relation_type_ref || null, hierarchy_view: model.hierarchy_view || null, nodes, links, summary: model.summary };
}

export const RepositoryProjectionScene = Object.freeze({ buildScene, slotPosition, projectionPosition, linkVisibleInActiveHierarchy, hierarchyDefinitions, hierarchyIndex, hierarchyView, hierarchyDepthForProjection, setHierarchyLevelCount, setProjectionRoot, visibleProjectionIds, hierarchyNavigationTarget, defaultHierarchyAnchor, hierarchyPositionMap, traversalDepths, DEFAULT_HIERARCHY_LEVEL_COUNT });