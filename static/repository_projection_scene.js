// Explicit hierarchy layout/navigation over one canonical CW model.
// StructureTree and members hierarchies are derived views; canonical Links remain overlays.
import { ProjectionLanguage } from './projection_language.js';
import { relationRuntimeKey } from './cw_runtime_keys.js';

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
    members_property_id: item.members_property_id || null,
    owner_entity_ref: item.owner_entity_ref || null,
    authority: item.authority || null,
    default: Boolean(item.default),
    virtual: false,
  }));
}

function activeHierarchy(model) {
  const hierarchies = Array.isArray(model?.hierarchies) ? model.hierarchies : [];
  if (!hierarchies.length) return null;
  const requested = model?.active_hierarchy_id;
  return hierarchies.find(item => item?.hierarchy_id === requested)
    || hierarchies.find(item => item?.default)
    || hierarchies[0];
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
  if (!index) return (model.nodes || [])[0]?.projection_id || null;
  const rootRefs = [...index.memberRefs].filter(ref => !(index.parentsByChild.get(ref) || []).length);
  const rootRef = rootRefs.sort((a, b) => Number(index.memberOrder.get(a) || 0) - Number(index.memberOrder.get(b) || 0) || a.localeCompare(b))[0];
  return rootRef ? index.nodeByRef.get(rootRef)?.projection_id || null : null;
}

function hierarchyView(model) {
  const hierarchy = activeHierarchy(model);
  if (!hierarchy) return null;
  const hierarchyId = hierarchy.hierarchy_id;
  const current = model?.hierarchy_view;
  if (!current || current.hierarchy_id !== hierarchyId) {
    model.hierarchy_view = {
      hierarchy_id: hierarchyId,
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
  const view = hierarchyView(model);
  const root = view?.anchor_projection_id || defaultHierarchyAnchor(model, index);
  const ref = projectionRef(index, projectionId);
  if (!index || !root || !ref) return null;
  return traversalDepths(index, root, null).get(ref) ?? null;
}

function setHierarchyLevelCount(model, levelCount) {
  const view = hierarchyView(model);
  if (!view) throw new Error('projection has no active hierarchy');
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
  if (!index || !ref || !index.memberRefs.has(ref)) throw new Error(`projection root is not an active hierarchy member: ${projectionId}`);
  hierarchyView(model).anchor_projection_id = projectionId;
  return projectionId;
}

function visibleProjectionIds(model) {
  const index = hierarchyIndex(model);
  if (!index) return new Set();
  const view = hierarchyView(model);
  const root = view?.anchor_projection_id || defaultHierarchyAnchor(model, index);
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

function hierarchyPositionMap(model, groupOffset = 0) {
  const index = hierarchyIndex(model);
  if (!index) return new Map();
  const view = hierarchyView(model);
  const rootProjectionId = view?.anchor_projection_id || defaultHierarchyAnchor(model, index);
  const rootRef = projectionRef(index, rootProjectionId);
  if (!rootRef) return new Map();
  const visibleDepths = traversalDepths(index, rootProjectionId, view.hierarchy_depth);
  const visibleRefs = new Set(visibleDepths.keys());
  const positionsByRef = new Map();
  let leafCursor = 0;
  const xStep = 3.2;
  const yStep = 2.8;

  function place(ref, depth, active = new Set()) {
    if (active.has(ref)) throw new Error(`hierarchy cycle detected at ${ref}`);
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

function projectionPosition(node, groupOffset = 0, model = null, positions = null) {
  return positions?.get(node.projection_id) || slotPosition(node.layout_slot, groupOffset);
}
function linkVisibleInActiveHierarchy(link) { return ['structure_tree', 'hierarchy'].includes(link?.link_kind); }

function activeHierarchyLinks(model, nodes) {
  const hierarchy = activeHierarchy(model);
  const index = hierarchyIndexFor(model, hierarchy);
  if (!hierarchy || !index) return [];
  const visible = new Set(nodes.map(node => node.projection_id));
  const kind = hierarchy.kind === 'structure_tree' ? 'structure_tree' : 'hierarchy';
  const result = [];
  for (const membership of hierarchy.memberships || []) {
    const parentRef = edgeParentRef(membership);
    const childRef = edgeChildRef(membership);
    if (!parentRef || !childRef) continue;
    const parent = index.nodeByRef.get(parentRef);
    const child = index.nodeByRef.get(childRef);
    if (!parent?.projection_id || !child?.projection_id) continue;
    if (!visible.has(parent.projection_id) || !visible.has(child.projection_id)) continue;
    result.push({
      projection_id: `hierarchy:${hierarchy.hierarchy_id}:${parentRef}->${childRef}`,
      source_id: model.source_id,
      source_projection_id: parent.projection_id,
      target_projection_id: child.projection_id,
      link_kind: kind,
      ruleset_ref: null,
      semantic_status: 'structural',
      authority: hierarchy.authority || 'derived_navigation_only',
      hierarchy_id: hierarchy.hierarchy_id,
      parent_ref: parentRef,
      child_ref: childRef,
    });
  }
  return result;
}

function canonicalRelationOverlayLinks(model, nodes) {
  const projectionByEntity = new Map();
  for (const node of nodes) {
    if (typeof node.canonical_ref === 'string' && node.canonical_ref) {
      projectionByEntity.set(node.canonical_ref, node.projection_id);
    }
  }
  const overlays = [];
  for (const record of model.canonical_relation_records || []) {
    const sourceProjectionId = projectionByEntity.get(record.parent_endpoint?.entity_ref);
    const targetProjectionId = projectionByEntity.get(record.child_endpoint?.entity_ref);
    if (!sourceProjectionId || !targetProjectionId) continue;
    const runtimeKey = relationRuntimeKey(record);
    overlays.push({
      projection_id: `canonical-link:${runtimeKey}`,
      source_id: model.source_id,
      source_projection_id: sourceProjectionId,
      target_projection_id: targetProjectionId,
      link_kind: record.link_type_ref,
      ruleset_ref: record.ruleset_ref || null,
      relation_runtime_key: runtimeKey,
      relation_owner_entity_ref: record.property_owner_entity_ref,
      relation_property_id: record.property_id,
      canonical_relation: true,
      semantic_status: record.semantic_status || 'canonical',
      authority: 'canonical',
    });
  }
  return overlays;
}

function buildScene(model, groupOffset = 0) {
  if (!model || model.kind !== 'cw_projection') throw new Error('repository scene requires cw_projection');
  const hierarchy = activeHierarchy(model);
  if (!hierarchy) throw new Error('CW projection has no active hierarchy');
  const visible = visibleProjectionIds(model);
  const positions = hierarchyPositionMap(model, groupOffset);
  const halfSize = ProjectionLanguage.nodeHalfScale();
  const nodes = (model.nodes || [])
    .filter(node => visible.has(node.projection_id))
    .map(node => ({
      ...node,
      render_id: node.projection_id,
      position: projectionPosition(node, groupOffset, model, positions),
      half_size: [...halfSize],
    }));
  const links = [...activeHierarchyLinks(model, nodes), ...canonicalRelationOverlayLinks(model, nodes)];
  return {
    kind: 'repository_renderer_scene',
    source_id: model.source_id,
    active_hierarchy_id: hierarchy.hierarchy_id,
    hierarchy_kind: hierarchy.kind || null,
    hierarchy_property_id: hierarchy.members_property_id || null,
    hierarchy_view: model.hierarchy_view || null,
    nodes,
    links,
    summary: model.summary,
  };
}

// Explicit inventory projection: every Entity is represented, even without
// StructureTree or MEMBERS connections. It creates NO synthetic membership,
// dependency or other canonical edges. Positions are view-only grid slots.
function buildAllEntitiesScene(model){
  if(model?.kind!=='cw_projection')throw Error('CW projection required');
  const items=model.nodes??[];
  const columns=Math.max(1,Math.ceil(Math.sqrt(items.length)));
  const half=ProjectionLanguage.nodeHalfScale();
  const stepX=half[0]*2+1;
  const stepY=half[1]*2+1;
  const nodes=items.map((node,index)=>({
    ...node,render_id:node.projection_id,
    position:[((index%columns)-(columns-1)/2)*stepX,
      -Math.floor(index/columns)*stepY,0],
    half_size:[...half],
  }));
  return {
    kind:'repository_renderer_scene',
    source_id:model.source_id,
    active_hierarchy_id:null,
    hierarchy_kind:'all_entities_inventory',
    topology_kind:'entity_inventory',
    nodes,
    links:canonicalRelationOverlayLinks(model,nodes),
    summary:model.summary,
  };
}
export const RepositoryProjectionScene = Object.freeze({
  buildScene,
  buildAllEntitiesScene,
  slotPosition,
  projectionPosition,
  linkVisibleInActiveHierarchy,
  activeHierarchyLinks,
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
