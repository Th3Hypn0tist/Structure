// Explicit StructureTree layout/navigation.
// StructureTree is one tree. No relation hierarchy or semantic projection is
// synthesized here; canonical Links remain overlays over the same visible Nodes.
import { ProjectionLanguage } from './projection_language.js';

const DEFAULT_HIERARCHY_LEVEL_COUNT = 8;

function slotPosition(slot, groupOffset = 0) {
  if (!slot || typeof slot !== 'object') throw new Error('repository projection node requires layout_slot');
  const group = Number(slot.group);
  const depth = Number(slot.depth);
  const order = Number(slot.order);
  if (![group, depth, order].every(Number.isInteger)) throw new Error('repository layout slot values must be integers');
  return [(group + groupOffset) * 12, 2.2 - depth * 2.8, order * 2.6];
}

function hierarchyDefinitions(model) {
  const values = Array.isArray(model?.hierarchies) ? model.hierarchies : [];
  return values.map(item => ({
    hierarchy_id: item.hierarchy_id,
    label: item.label || item.hierarchy_id,
    kind: item.kind || null,
    relation_type_ref: null,
    authority: item.authority || null,
    default: Boolean(item.default),
    virtual: false,
  }));
}

function activeHierarchy(model) {
  const hierarchies = Array.isArray(model?.hierarchies) ? model.hierarchies : [];
  if (!hierarchies.length) return null;
  return hierarchies.find(item => item?.hierarchy_id === 'structure_tree') || hierarchies[0];
}

function explicitNodeMemberRefs(node) {
  const refs = [];
  const append = value => {
    if (typeof value === 'string' && value && !refs.includes(value)) refs.push(value);
  };
  for (const field of ['structural_ref', 'canonical_ref', 'identity_ref', 'canonical_binding_ref', 'entity_id']) append(node?.[field]);
  return refs;
}

function edgeChildRef(item) { return item?.member_ref || null; }
function edgeParentRef(item) { return item?.parent_ref || null; }
function edgeOrder(item) { return Number(item?.order || 0); }

function hierarchyIndexFor(model, hierarchy) {
  if (!hierarchy) return null;
  const memberships = Array.isArray(hierarchy.memberships) ? hierarchy.memberships : [];
  const nodeByRef = new Map();
  const refByProjectionId = new Map();
  const aliasesByProjectionId = new Map();

  for (const node of model.nodes || []) {
    const refs = explicitNodeMemberRefs(node);
    if (!refs.length) continue;
    aliasesByProjectionId.set(node.projection_id, refs);
    for (const ref of refs) nodeByRef.set(ref, node);
  }

  const referenced = new Set();
  for (const membership of memberships) {
    if (typeof membership?.member_ref === 'string') referenced.add(membership.member_ref);
    if (typeof membership?.parent_ref === 'string') referenced.add(membership.parent_ref);
  }
  for (const [projectionId, refs] of aliasesByProjectionId) {
    refByProjectionId.set(projectionId, refs.find(ref => referenced.has(ref)) || refs[0]);
  }

  const childrenByParent = new Map();
  const parentsByChild = new Map();
  const memberOrder = new Map();
  const memberRefs = new Set();
  for (const membership of memberships) {
    const childRef = edgeChildRef(membership);
    const parentRef = edgeParentRef(membership);
    if (typeof childRef !== 'string' || !nodeByRef.has(childRef)) continue;
    memberRefs.add(childRef);
    memberOrder.set(childRef, edgeOrder(membership));
    if (typeof parentRef !== 'string' || !nodeByRef.has(parentRef)) continue;
    memberRefs.add(parentRef);
    if (!childrenByParent.has(parentRef)) childrenByParent.set(parentRef, []);
    if (!parentsByChild.has(childRef)) parentsByChild.set(childRef, []);
    childrenByParent.get(parentRef).push(membership);
    parentsByChild.get(childRef).push(membership);
  }
  const compare = (a, b) => edgeOrder(a) - edgeOrder(b) || String(edgeChildRef(a)).localeCompare(String(edgeChildRef(b)));
  for (const values of childrenByParent.values()) values.sort(compare);
  for (const values of parentsByChild.values()) values.sort(compare);

  return {
    hierarchy,
    graph: false,
    nodeByRef,
    aliasesByProjectionId,
    refByProjectionId,
    childrenByParent,
    parentsByChild,
    memberRefs,
    memberOrder,
  };
}

function hierarchyIndex(model) { return hierarchyIndexFor(model, activeHierarchy(model)); }
function projectionRef(index, projectionId) { return index?.refByProjectionId.get(projectionId) || null; }

function defaultHierarchyAnchor(model, index = hierarchyIndex(model)) {
  const rootProjectionId = model?.structure_tree?.root_projection_id;
  if (typeof rootProjectionId === 'string' && rootProjectionId) return rootProjectionId;
  if (!index) return (model.nodes || [])[0]?.projection_id || null;
  const rootRef = [...index.memberRefs].find(ref => !(index.parentsByChild.get(ref) || []).length);
  return rootRef ? index.nodeByRef.get(rootRef)?.projection_id || null : null;
}

function hierarchyView(model) {
  const current = model?.hierarchy_view;
  if (!current || current.hierarchy_id !== 'structure_tree') {
    model.hierarchy_view = {
      hierarchy_id: 'structure_tree',
      hierarchy_depth: DEFAULT_HIERARCHY_LEVEL_COUNT,
      level_count: DEFAULT_HIERARCHY_LEVEL_COUNT,
      anchor_projection_id: defaultHierarchyAnchor(model),
      last_child_by_parent: {},
      last_parent_by_child: {},
    };
  }
  return model.hierarchy_view;
}

function traversalDepths(index, projectionId, hierarchyDepth) {
  const result = new Map();
  const startRef = projectionRef(index, projectionId);
  if (!startRef || !index?.memberRefs.has(startRef)) return result;
  const maxDepth = hierarchyDepth === null ? Infinity : Math.max(0, Number(hierarchyDepth));
  const queue = [{ ref: startRef, depth: 0 }];
  while (queue.length) {
    const current = queue.shift();
    if (!current || result.has(current.ref)) continue;
    result.set(current.ref, current.depth);
    if (current.depth >= maxDepth) continue;
    for (const membership of index.childrenByParent.get(current.ref) || []) {
      const childRef = edgeChildRef(membership);
      if (childRef) queue.push({ ref: childRef, depth: current.depth + 1 });
    }
  }
  return result;
}

function hierarchyDepthForProjection(model, projectionId) {
  const index = hierarchyIndex(model);
  const root = hierarchyView(model).anchor_projection_id || defaultHierarchyAnchor(model, index);
  const ref = projectionRef(index, projectionId);
  if (!index || !root || !ref) return null;
  return traversalDepths(index, root, null).get(ref) ?? null;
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
  const ref = projectionRef(index, projectionId);
  if (!index || !ref || !index.memberRefs.has(ref)) throw new Error(`projection root is not a StructureTree member: ${projectionId}`);
  hierarchyView(model).anchor_projection_id = projectionId;
  return projectionId;
}

function visibleProjectionIds(model) {
  const index = hierarchyIndex(model);
  if (!index) return new Set();
  const view = hierarchyView(model);
  const root = view.anchor_projection_id || defaultHierarchyAnchor(model, index);
  if (!root) return new Set();
  return new Set([...traversalDepths(index, root, view.hierarchy_depth).keys()]
    .map(ref => index.nodeByRef.get(ref)?.projection_id)
    .filter(Boolean));
}

function hierarchyNavigationTarget(model, projectionId, direction) {
  if (!['up', 'down', 'left', 'right'].includes(direction)) throw new Error(`unsupported hierarchy navigation direction: ${direction}`);
  const index = hierarchyIndex(model);
  const ref = projectionRef(index, projectionId);
  if (!index || !ref) return null;
  if (direction === 'down') {
    const parent = edgeParentRef((index.parentsByChild.get(ref) || [])[0]);
    return parent ? index.nodeByRef.get(parent)?.projection_id || null : null;
  }
  if (direction === 'up') {
    const child = edgeChildRef((index.childrenByParent.get(ref) || [])[0]);
    return child ? index.nodeByRef.get(child)?.projection_id || null : null;
  }
  const parent = edgeParentRef((index.parentsByChild.get(ref) || [])[0]);
  const siblings = parent
    ? (index.childrenByParent.get(parent) || []).map(edgeChildRef)
    : [...index.memberRefs].filter(candidate => !(index.parentsByChild.get(candidate) || []).length);
  const current = siblings.indexOf(ref);
  const target = siblings[current + (direction === 'left' ? -1 : 1)];
  return target ? index.nodeByRef.get(target)?.projection_id || null : null;
}

function structureTreePositionMap(model, groupOffset = 0) {
  const index = hierarchyIndex(model);
  if (!index) return new Map();
  const view = hierarchyView(model);
  const rootProjectionId = view.anchor_projection_id || defaultHierarchyAnchor(model, index);
  const rootRef = projectionRef(index, rootProjectionId);
  if (!rootRef) return new Map();
  const visibleDepths = traversalDepths(index, rootProjectionId, view.hierarchy_depth);
  const visibleRefs = new Set(visibleDepths.keys());
  const positionsByRef = new Map();
  let leafCursor = 0;
  const xStep = 3.2;
  const yStep = 2.8;

  function place(ref, depth, active = new Set()) {
    if (active.has(ref)) throw new Error(`StructureTree cycle detected at ${ref}`);
    active.add(ref);
    const children = (index.childrenByParent.get(ref) || [])
      .map(edgeChildRef)
      .filter(childRef => visibleRefs.has(childRef));
    let x;
    if (!children.length) {
      x = leafCursor * xStep;
      leafCursor += 1;
    } else {
      const childXs = children.map(childRef => place(childRef, depth + 1, active));
      x = childXs.reduce((sum, value) => sum + value, 0) / childXs.length;
    }
    positionsByRef.set(ref, [x + groupOffset * 18, -depth * yStep, 0]);
    active.delete(ref);
    return x;
  }

  place(rootRef, 0);
  const xs = [...positionsByRef.values()].map(point => point[0]);
  const centerX = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0;
  const result = new Map();
  for (const [ref, point] of positionsByRef) {
    const node = index.nodeByRef.get(ref);
    if (node?.projection_id) result.set(node.projection_id, [point[0] - centerX + groupOffset * 18, point[1], point[2]]);
  }
  return result;
}

function hierarchyPositionMap(model, groupOffset = 0) { return structureTreePositionMap(model, groupOffset); }
function projectionPosition(node, groupOffset = 0, model = null, positions = null) {
  return positions?.get(node.projection_id) || slotPosition(node.layout_slot, groupOffset);
}
function linkVisibleInActiveHierarchy(link) { return link?.link_kind === 'structure_tree'; }

function canonicalRelationOverlayLinks(model, nodes) {
  const endpointOwner = new Map();
  for (const node of nodes) {
    const ownerRef = node.canonical_ref || node.identity_ref || node.canonical_binding_ref || null;
    if (!ownerRef) continue;
    endpointOwner.set(ownerRef, node.projection_id);
    for (const propertyRef of node.cw_property_refs || []) {
      if (typeof propertyRef === 'string' && propertyRef) endpointOwner.set(propertyRef, node.projection_id);
    }
  }
  const overlays = [];
  for (const record of model.canonical_relation_records || []) {
    const sourceProjectionId = endpointOwner.get(record.parent_ref);
    const targetProjectionId = endpointOwner.get(record.child_ref);
    if (!sourceProjectionId || !targetProjectionId) continue;
    overlays.push({
      projection_id: `canonical-link:${record.property_id}`,
      source_id: model.source_id,
      source_projection_id: sourceProjectionId,
      target_projection_id: targetProjectionId,
      link_kind: record.link_type_ref,
      ruleset_ref: record.ruleset_ref || null,
      canonical_property_ref: record.property_id,
      canonical_relation: true,
      semantic_status: record.semantic_status || 'canonical',
      authority: 'canonical',
    });
  }
  return overlays;
}

function buildScene(model, groupOffset = 0) {
  if (!model || model.kind !== 'repository_projection_model') throw new Error('repository scene requires repository_projection_model');
  if (model.active_hierarchy_id !== 'structure_tree') throw new Error('Structure currently renders only StructureTree');
  const visible = visibleProjectionIds(model);
  const positions = structureTreePositionMap(model, groupOffset);
  const halfSize = ProjectionLanguage.nodeHalfScale();
  const nodes = (model.nodes || [])
    .filter(node => visible.has(node.projection_id))
    .map(node => ({
      ...node,
      render_id: node.projection_id,
      position: projectionPosition(node, groupOffset, model, positions),
      half_size: [...halfSize],
    }));
  const byId = new Set(nodes.map(node => node.projection_id));
  const structuralLinks = (model.links || [])
    .filter(link => byId.has(link.source_projection_id) && byId.has(link.target_projection_id));
  const links = [...structuralLinks, ...canonicalRelationOverlayLinks(model, nodes)];
  return {
    kind: 'repository_renderer_scene',
    source_id: model.source_id,
    active_hierarchy_id: 'structure_tree',
    hierarchy_kind: 'structure_tree',
    hierarchy_relation_type_ref: null,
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
  canonicalRelationOverlayLinks,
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
  traversalDepths,
  DEFAULT_HIERARCHY_LEVEL_COUNT,
});
