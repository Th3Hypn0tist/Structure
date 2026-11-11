// Renderer-neutral Projection Abstraction view modes.
// View mode selects representation semantics. "2D" is a representation intent,
// not a blanket Z=0 rule: only views whose semantics require a plane (notably
// hierarchy trees and matrices) are strictly planar. Other 2D views may use a
// shallow Z readability channel so projected Nodes never need to occupy the
// same space. Neither view nor dimensionality changes StructureTree truth.

const DIMENSIONALITIES = Object.freeze([
  Object.freeze({ id: '2d', label: '2D' }),
  Object.freeze({ id: '3d', label: '3D' }),
]);

const MODES = Object.freeze([
  ['structure', 'Canonical Tree'],
  ['semantic_map', 'Semantic Map'],
  ['structure_lens', 'Structure Lens'],
  ['radial_structure', 'Radial Structure'],
  ['structural_matrix', 'Structural Matrix'],
  ['adjacency_matrix', 'Adjacency Matrix'],
  ['containment', 'Containment View'],
  ['relations', 'Relations View'],
  ['ownership', 'Ownership View'],
  ['authority', 'Authority View'],
  ['dependencies', 'Dependency View'],
  ['behavior', 'Behavior View'],
  ['contract_matrix', 'Contract Matrix'],
  ['semantic_space', 'Semantic Space'],
  ['layer_stack', 'Layer Stack'],
  ['semantic_columns', 'Semantic Columns'],
  ['dimensional_fan', 'Dimensional Fan'],
  ['path_space', 'Path Space'],
].map(([id, label]) => Object.freeze({ id, label })));

const MODE_BY_ID = new Map(MODES.map(mode => [mode.id, mode]));
const DIMENSIONALITY_IDS = new Set(DIMENSIONALITIES.map(item => item.id));
const HIERARCHY_TREE_MODES = new Set(['structure', 'containment', 'relations', 'ownership', 'authority', 'dependencies', 'behavior']);
const MATRIX_MODES = new Set(['structural_matrix', 'adjacency_matrix', 'contract_matrix']);
const NODE_PADDING = .42;

function requireMode(id) {
  const mode = MODE_BY_ID.get(id);
  if (!mode) throw new Error(`unknown Projection view mode: ${id}`);
  return mode;
}
function requireDimensionality(id) {
  const value = String(id || '').toLowerCase();
  if (!DIMENSIONALITY_IDS.has(value)) throw new Error(`unknown Projection dimensionality: ${id}`);
  return value;
}
function centroid(nodes) {
  if (!nodes.length) return [0, 0, 0];
  const sum = nodes.reduce((acc, node) => acc.map((value, axis) => value + Number(node.position?.[axis] || 0)), [0, 0, 0]);
  return sum.map(value => value / nodes.length);
}
function halfSize(node) {
  const value = node?.half_size;
  if (Array.isArray(value) && value.length === 3 && value.every(Number.isFinite)) return value.map(number => Math.max(.05, Math.abs(Number(number))));
  return [.45, .45, .45];
}
function maxHalf(nodes, axis) {
  return Math.max(.45, ...nodes.map(node => halfSize(node)[axis]));
}
function recenter(positions, sourceCenter) {
  if (!positions.size) return positions;
  const values = [...positions.values()];
  const generatedCenter = [0, 1, 2].map(axis => values.reduce((sum, point) => sum + point[axis], 0) / values.length);
  for (const [id, point] of positions) positions.set(id, point.map((value, axis) => value + sourceCenter[axis] - generatedCenter[axis]));
  return positions;
}
function centeredGrid(count, xSpacing = 2.7, ySpacing = xSpacing) {
  const columns = Math.max(1, Math.ceil(Math.sqrt(count)));
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    return [(column - (columns - 1) / 2) * xSpacing, -row * ySpacing];
  });
}
function relativeDepths(nodes) {
  const ys = nodes.map(node => Number(node.position?.[1] || 0));
  const minY = Math.min(...ys);
  const unique = [...new Set(ys.map(value => Math.round((value - minY) * 1000) / 1000))].sort((a, b) => a - b);
  const level = new Map(unique.map((value, index) => [value, index]));
  return new Map(nodes.map(node => {
    const y = Math.round((Number(node.position?.[1] || 0) - minY) * 1000) / 1000;
    return [node.projection_id, level.get(y) || 0];
  }));
}
function topologyLink(scene, link) {
  if(!link)return false;
  if(scene.layout_topology_kind==='canonical_link'){
    // Vertical Sort may select one exact Link type or the explicit Events
    // group. Neither selection changes visible overlay state.
    return link.canonical_relation===true
      &&scene.layout_link_types?.includes(link.link_kind)===true;
  }
  if(scene.topology_kind==='canonical_link'&&scene.layout_topology_kind!=='structure_tree'){
    // Selected graph supplies the fallback topology when no independent
    // layout relation can resolve in the visible node set.
    return link.canonical_relation===true
      &&link.link_kind===scene.topology_link_type;
  }
  if(scene.active_hierarchy_id&&link.hierarchy_id===scene.active_hierarchy_id)
    return true;
  return link.link_kind==='hierarchy'||link.link_kind==='structure_tree';
}
function hierarchyTopology(scene) {
  const nodeIds = new Set(scene.nodes.map(node => node.projection_id));
  const children = new Map(scene.nodes.map(node => [node.projection_id, []]));
  const parents = new Map(scene.nodes.map(node => [node.projection_id, []]));
  let edgeCount = 0;
  // Layout topology is canonical and independent of visibility. An
  // individually hidden Link type must still be usable for Vertical Sort.
  for (const link of scene.layout_topology_links
    || scene.topology_links || scene.links || []) {
    if (!topologyLink(scene, link)) continue;
    const source = link.source_projection_id;
    const target = link.target_projection_id;
    if (!nodeIds.has(source) || !nodeIds.has(target) || source === target) continue;
    if (!children.get(source).includes(target)) children.get(source).push(target);
    if (!parents.get(target).includes(source)) parents.get(target).push(source);
    edgeCount += 1;
  }
  const labelById = new Map(scene.nodes.map(node => [node.projection_id, String(node.label || node.source_path || node.projection_id)]));
  const compare = (a, b) => labelById.get(a).localeCompare(labelById.get(b)) || String(a).localeCompare(String(b));
  for (const group of children.values()) group.sort(compare);
  for (const group of parents.values()) group.sort(compare);
  let roots = scene.nodes.map(node => node.projection_id).filter(id => !(parents.get(id) || []).length).sort(compare);
  if (!roots.length && scene.nodes.length) roots = [[...nodeIds].sort(compare)[0]];
  const parent = new Map();
  for (const [id, values] of parents) if (values.length) parent.set(id, values[0]);
  return { children, parents, parent, roots, labelById, edgeCount };
}
function hierarchyDepthMap(scene, topology) {
  const result = new Map();
  const queue = topology.roots.map(id => ({ id, depth: 0 }));
  while (queue.length) {
    const current = queue.shift();
    if (!current) continue;
    const previous = result.get(current.id);
    if (Number.isInteger(previous) && previous <= current.depth) continue;
    result.set(current.id, current.depth);
    for (const child of topology.children.get(current.id) || []) queue.push({ id: child, depth: current.depth + 1 });
  }
  const fallback = relativeDepths(scene.nodes);
  for (const node of scene.nodes) if (!result.has(node.projection_id)) result.set(node.projection_id, fallback.get(node.projection_id) || 0);
  return result;
}
function spanningForest(scene, topology) {
  const ids = [...scene.nodes.map(node => node.projection_id)].sort((a, b) => topology.labelById.get(a).localeCompare(topology.labelById.get(b)) || String(a).localeCompare(String(b)));
  const children = new Map(ids.map(id => [id, []]));
  const roots = [];
  const claimed = new Set();

  function grow(root) {
    if (claimed.has(root)) return;
    roots.push(root);
    claimed.add(root);
    const queue = [root];
    while (queue.length) {
      const parent = queue.shift();
      for (const child of topology.children.get(parent) || []) {
        if (claimed.has(child)) continue;
        claimed.add(child);
        children.get(parent).push(child);
        queue.push(child);
      }
    }
  }

  for (const root of topology.roots) grow(root);
  for (const id of ids) grow(id);
  return { roots, children };
}
function hierarchyTree2D(scene, topology) {
  const forest = spanningForest(scene, topology);
  const xStep = 2 * maxHalf(scene.nodes, 0) + 1.15;
  const yStep = 2 * maxHalf(scene.nodes, 1) + 1.55;
  const positions = new Map();
  let leafCursor = 0;

  function place(id, depth) {
    const children = forest.children.get(id) || [];
    let x;
    if (!children.length) {
      x = leafCursor * xStep;
      leafCursor += 1;
    } else {
      const childXs = children.map(child => place(child, depth + 1));
      x = childXs.reduce((sum, value) => sum + value, 0) / childXs.length;
    }
    // Structure navigation defines up as child/deeper, so hierarchy depth grows
    // upward in world Y. A lower parent therefore carries only its upper subtree.
    positions.set(id, [x, depth * yStep, 0]);
    return x;
  }

  forest.roots.forEach((root, index) => {
    place(root, 0);
    if (index < forest.roots.length - 1) leafCursor += 1;
  });
  return positions;
}
function subtreeWeights(topology) {
  const memo = new Map();
  function weight(id, active = new Set()) {
    if (memo.has(id)) return memo.get(id);
    if (active.has(id)) return 1;
    active.add(id);
    const descendants = topology.children.get(id) || [];
    const value = descendants.length ? descendants.reduce((sum, child) => sum + weight(child, active), 0) : 1;
    active.delete(id);
    memo.set(id, Math.max(1, value));
    return memo.get(id);
  }
  for (const root of topology.roots) weight(root);
  return memo;
}
function branchRadial(scene, topology, fan = false) {
  if (!topology.edgeCount || !topology.roots.length) return null;
  const depths = hierarchyDepthMap(scene, topology);
  const weights = subtreeWeights(topology);
  const positions = new Map();
  const totalSpan = fan ? Math.PI * .88 : Math.PI * 2;
  const startAngle = fan ? -totalSpan / 2 : -Math.PI;
  const rootWeight = topology.roots.reduce((sum, id) => sum + (weights.get(id) || 1), 0) || 1;
  const radialStep = 2 * Math.max(maxHalf(scene.nodes, 0), maxHalf(scene.nodes, 2)) + 1.85;
  const verticalStep = 2 * maxHalf(scene.nodes, 1) + 1.35;

  function place(id, start, end, active = new Set()) {
    if (active.has(id)) return;
    active.add(id);
    const depth = depths.get(id) || 0;
    const angle = (start + end) / 2;
    const radius = depth === 0 ? 0 : depth * radialStep;
    positions.set(id, [Math.cos(angle) * radius, depth * verticalStep, Math.sin(angle) * radius]);
    const children = topology.children.get(id) || [];
    if (children.length) {
      const total = children.reduce((sum, child) => sum + (weights.get(child) || 1), 0) || 1;
      let cursor = start;
      for (const child of children) {
        const fraction = (weights.get(child) || 1) / total;
        const next = cursor + (end - start) * fraction;
        place(child, cursor, next, active);
        cursor = next;
      }
    }
    active.delete(id);
  }

  let cursor = startAngle;
  for (const root of topology.roots) {
    const fraction = (weights.get(root) || 1) / rootWeight;
    const next = cursor + totalSpan * fraction;
    place(root, cursor, next);
    cursor = next;
  }
  return positions;
}
function matrix(nodes, depths) {
  const ordered = [...nodes].sort((a, b) => (depths.get(a.projection_id) || 0) - (depths.get(b.projection_id) || 0) || String(a.label || '').localeCompare(String(b.label || '')));
  const xSpacing = 2 * maxHalf(nodes, 0) + 1.0;
  const ySpacing = 2 * maxHalf(nodes, 1) + 1.0;
  const grid = centeredGrid(ordered.length, xSpacing, ySpacing);
  return new Map(ordered.map((node, index) => [node.projection_id, [grid[index][0], -grid[index][1], 0]]));
}
function columns(nodes, depths) {
  const byDepth = new Map();
  const xStep = 2 * maxHalf(nodes, 0) + 1.05;
  const yStep = 2 * maxHalf(nodes, 1) + 1.45;
  for (const node of nodes) {
    const depth = depths.get(node.projection_id) || 0;
    if (!byDepth.has(depth)) byDepth.set(depth, []);
    byDepth.get(depth).push(node);
  }
  const positions = new Map();
  for (const [depth, group] of byDepth) {
    group.sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')));
    const firstX = -(group.length - 1) * xStep / 2;
    group.forEach((node, index) => positions.set(node.projection_id, [firstX + index * xStep, depth * yStep, 0]));
  }
  return positions;
}
function layerStack(nodes) {
  const kinds = [...new Set(nodes.map(node => String(node.structural_kind || 'entity')))].sort();
  const zStep = 2 * maxHalf(nodes, 2) + 1.0;
  const layer = new Map(kinds.map((kind, index) => [kind, index - (kinds.length - 1) / 2]));
  return new Map(nodes.map(node => [node.projection_id, [node.position[0], node.position[1], layer.get(String(node.structural_kind || 'entity')) * zStep]]));
}
function pathSpace(nodes, depths) {
  const ordered = [...nodes].sort((a, b) => (depths.get(a.projection_id) || 0) - (depths.get(b.projection_id) || 0) || String(a.label || '').localeCompare(String(b.label || '')));
  const radialStep = 2 * Math.max(maxHalf(nodes, 0), maxHalf(nodes, 2)) + 1.15;
  const yStep = 2 * maxHalf(nodes, 1) + 1.35;
  return new Map(ordered.map((node, index) => {
    const depth = depths.get(node.projection_id) || 0;
    const angle = index * .72;
    const radius = radialStep + depth * radialStep * .55;
    return [node.projection_id, [Math.cos(angle) * radius, depth * yStep, Math.sin(angle) * radius]];
  }));
}
function siblingZOffsets(scene, topology) {
  const result = new Map();
  const groups = new Map();
  for (const node of scene.nodes) {
    const parent = topology.parent.get(node.projection_id) || '__ROOT__';
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(node);
  }
  const zStep = 2 * maxHalf(scene.nodes, 2) + .55;
  for (const group of groups.values()) {
    group.sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')));
    group.forEach((node, index) => result.set(node.projection_id, (index - (group.length - 1) / 2) * zStep));
  }
  return result;
}
function strictPlanar(modeId, dimensionality, topology) {
  if (dimensionality !== '2d') return false;
  if (MATRIX_MODES.has(modeId)) return true;
  return HIERARCHY_TREE_MODES.has(modeId) && topology.edgeCount > 0;
}
function applyDimensionality(scene, positions, dimensionality, topology, planar) {
  const dimension = requireDimensionality(dimensionality);
  const sourceCenter = centroid(scene.nodes);
  if (planar) {
    for (const [id, point] of positions) positions.set(id, [point[0], point[1], sourceCenter[2]]);
    return positions;
  }

  // Flexible 2D is intentionally 2.5D. It keeps the chosen 2D representation
  // readable without treating an arbitrary Z=0 plane as a semantic requirement.
  const siblingOffsets = siblingZOffsets(scene, topology);
  const kinds = [...new Set(scene.nodes.map(node => String(node.structural_kind || 'entity')))].sort();
  const laneScale = dimension === '2d' ? .42 : 1;
  const nativeScale = dimension === '2d' ? .32 : 1;
  const kindLane = new Map(kinds.map((kind, index) => [kind, (index - (kinds.length - 1) / 2) * (2 * maxHalf(scene.nodes, 2) + .35) * laneScale]));
  const zValues = [...positions.values()].map(point => point[2]);
  const hasNativeZ = zValues.length && Math.max(...zValues) - Math.min(...zValues) > .2;
  for (const node of scene.nodes) {
    const point = positions.get(node.projection_id) || [...node.position];
    const sibling = (siblingOffsets.get(node.projection_id) || 0) * laneScale;
    const lane = kindLane.get(String(node.structural_kind || 'entity')) || 0;
    const native = hasNativeZ ? sourceCenter[2] + (point[2] - sourceCenter[2]) * nativeScale : sourceCenter[2];
    positions.set(node.projection_id, [point[0], point[1], native + sibling + lane]);
  }
  return positions;
}
function boxesOverlap(aNode, aPoint, bNode, bPoint, planar, padding = NODE_PADDING) {
  const a = halfSize(aNode);
  const b = halfSize(bNode);
  const x = Math.abs(aPoint[0] - bPoint[0]) < a[0] + b[0] + padding;
  const y = Math.abs(aPoint[1] - bPoint[1]) < a[1] + b[1] + padding;
  if (!x || !y) return false;
  if (planar) return true;
  return Math.abs(aPoint[2] - bPoint[2]) < a[2] + b[2] + padding;
}
function separateOverlaps(scene, positions, planar) {
  const sourceCenter = centroid(scene.nodes);
  const ordered = [...scene.nodes].sort((a, b) => {
    const pa = positions.get(a.projection_id) || a.position;
    const pb = positions.get(b.projection_id) || b.position;
    return pa[1] - pb[1] || pa[0] - pb[0] || String(a.label || '').localeCompare(String(b.label || ''));
  });
  const placed = [];
  const xStep = 2 * maxHalf(scene.nodes, 0) + NODE_PADDING + .25;
  const zStep = 2 * maxHalf(scene.nodes, 2) + NODE_PADDING + .25;

  for (const node of ordered) {
    const point = [...(positions.get(node.projection_id) || node.position)];
    let attempts = 0;
    while (placed.some(item => boxesOverlap(node, point, item.node, item.point, planar))) {
      if (planar) point[0] += xStep;
      else point[2] += zStep;
      attempts += 1;
      if (attempts > ordered.length * 3 + 8) {
        point[0] += xStep;
        attempts = 0;
      }
    }
    positions.set(node.projection_id, point);
    placed.push({ node, point });
  }
  return recenter(positions, sourceCenter);
}
function basePositions(scene, modeId, topology, depths, dimensionality) {
  if (dimensionality === '2d' && HIERARCHY_TREE_MODES.has(modeId) && topology.edgeCount) return hierarchyTree2D(scene, topology);
  if (modeId === 'semantic_space') return new Map(scene.nodes.map(node => [node.projection_id, [...node.position]]));
  if (modeId === 'structure_lens' || modeId === 'radial_structure' || modeId === 'semantic_map') return branchRadial(scene, topology, false) || columns(scene.nodes, depths);
  if (modeId === 'dimensional_fan') return branchRadial(scene, topology, true) || columns(scene.nodes, depths);
  if (modeId === 'layer_stack') return layerStack(scene.nodes);
  if (modeId === 'semantic_columns' || HIERARCHY_TREE_MODES.has(modeId)) return columns(scene.nodes, depths);
  if (modeId === 'path_space') return pathSpace(scene.nodes, depths);
  if (MATRIX_MODES.has(modeId)) return matrix(scene.nodes, depths);
  return columns(scene.nodes, depths);
}
function applyViewMode(scene, modeId = 'semantic_space', dimensionality = '3d') {
  const mode = requireMode(modeId);
  const dimension = requireDimensionality(dimensionality);
  if (!scene?.nodes?.length) return { ...scene, view_mode: mode.id, view_dimensionality: dimension };

  const sourceCenter = centroid(scene.nodes);
  const topology = hierarchyTopology(scene);
  const depths = hierarchyDepthMap(scene, topology);
  const planar = strictPlanar(mode.id, dimension, topology);
  const positions = basePositions(scene, mode.id, topology, depths, dimension);
  recenter(positions, sourceCenter);
  applyDimensionality(scene, positions, dimension, topology, planar);
  separateOverlaps(scene, positions, planar);
  const nodes = scene.nodes.map(node => ({ ...node, position: positions.get(node.projection_id) || node.position }));
  return {
    ...scene,
    nodes,
    view_mode: mode.id,
    view_dimensionality: dimension,
    view_planarity: planar ? 'strict_2d' : (dimension === '2d' ? '2.5d_readability' : '3d'),
  };
}

export const ProjectionViewModes = Object.freeze({
  modes: MODES,
  dimensionalities: DIMENSIONALITIES,
  requireMode,
  requireDimensionality,
  apply: applyViewMode,
});
