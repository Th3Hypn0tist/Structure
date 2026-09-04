// Renderer-neutral Projection Abstraction view modes.
// View mode selects representation semantics; dimensionality selects whether the
// same representation is flattened to 2D or allowed to use Z for readability.
// Neither changes StructureTree identity or source truth.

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
function recenter(positions, sourceCenter) {
  if (!positions.size) return positions;
  const values = [...positions.values()];
  const generatedCenter = [0, 1, 2].map(axis => values.reduce((sum, point) => sum + point[axis], 0) / values.length);
  for (const [id, point] of positions) positions.set(id, point.map((value, axis) => value + sourceCenter[axis] - generatedCenter[axis]));
  return positions;
}
function centeredGrid(count, spacing = 2.7) {
  const columns = Math.max(1, Math.ceil(Math.sqrt(count)));
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    return [(column - (columns - 1) / 2) * spacing, -row * spacing];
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
function hierarchyTopology(scene) {
  const nodeIds = new Set(scene.nodes.map(node => node.projection_id));
  const children = new Map(scene.nodes.map(node => [node.projection_id, []]));
  const parent = new Map();
  for (const link of scene.links || []) {
    if (link.link_kind !== 'hierarchy') continue;
    if (!nodeIds.has(link.source_projection_id) || !nodeIds.has(link.target_projection_id)) continue;
    children.get(link.source_projection_id).push(link.target_projection_id);
    parent.set(link.target_projection_id, link.source_projection_id);
  }
  const labelById = new Map(scene.nodes.map(node => [node.projection_id, String(node.label || node.source_path || node.projection_id)]));
  for (const group of children.values()) group.sort((a, b) => labelById.get(a).localeCompare(labelById.get(b)));
  const roots = scene.nodes.map(node => node.projection_id).filter(id => !parent.has(id));
  return { children, parent, roots };
}
function hierarchyDepthMap(scene, topology) {
  const result = new Map();
  const queue = topology.roots.map(id => ({ id, depth: 0 }));
  while (queue.length) {
    const current = queue.shift();
    if (!current || result.has(current.id)) continue;
    result.set(current.id, current.depth);
    for (const child of topology.children.get(current.id) || []) queue.push({ id: child, depth: current.depth + 1 });
  }
  const fallback = relativeDepths(scene.nodes);
  for (const node of scene.nodes) if (!result.has(node.projection_id)) result.set(node.projection_id, fallback.get(node.projection_id) || 0);
  return result;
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
function branchRadial(scene, fan = false) {
  const topology = hierarchyTopology(scene);
  if (!topology.roots.length || !(scene.links || []).some(link => link.link_kind === 'hierarchy')) return null;
  const depths = hierarchyDepthMap(scene, topology);
  const weights = subtreeWeights(topology);
  const positions = new Map();
  const totalSpan = fan ? Math.PI * .88 : Math.PI * 2;
  const startAngle = fan ? -totalSpan / 2 : -Math.PI;
  const rootWeight = topology.roots.reduce((sum, id) => sum + (weights.get(id) || 1), 0) || 1;

  function place(id, start, end) {
    const depth = depths.get(id) || 0;
    const angle = (start + end) / 2;
    const radius = depth === 0 ? 0 : depth * 3.0;
    positions.set(id, [Math.cos(angle) * radius, depth * 2.65, Math.sin(angle) * radius]);
    const children = topology.children.get(id) || [];
    if (!children.length) return;
    const total = children.reduce((sum, child) => sum + (weights.get(child) || 1), 0) || 1;
    let cursor = start;
    for (const child of children) {
      const fraction = (weights.get(child) || 1) / total;
      const next = cursor + (end - start) * fraction;
      place(child, cursor, next);
      cursor = next;
    }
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
  const grid = centeredGrid(ordered.length, 2.8);
  return new Map(ordered.map((node, index) => [node.projection_id, [grid[index][0], -grid[index][1], 0]]));
}
function columns(nodes, depths) {
  const byDepth = new Map();
  for (const node of nodes) {
    const depth = depths.get(node.projection_id) || 0;
    if (!byDepth.has(depth)) byDepth.set(depth, []);
    byDepth.get(depth).push(node);
  }
  const positions = new Map();
  for (const [depth, group] of byDepth) {
    group.sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')));
    const firstX = -(group.length - 1) * 1.45;
    group.forEach((node, index) => positions.set(node.projection_id, [firstX + index * 2.9, depth * 3.0, 0]));
  }
  return positions;
}
function layerStack(nodes) {
  const kinds = [...new Set(nodes.map(node => String(node.structural_kind || 'entity')))].sort();
  const layer = new Map(kinds.map((kind, index) => [kind, index - (kinds.length - 1) / 2]));
  return new Map(nodes.map(node => [node.projection_id, [node.position[0], node.position[1], layer.get(String(node.structural_kind || 'entity')) * 2.2]]));
}
function pathSpace(nodes, depths) {
  const ordered = [...nodes].sort((a, b) => (depths.get(a.projection_id) || 0) - (depths.get(b.projection_id) || 0) || String(a.label || '').localeCompare(String(b.label || '')));
  return new Map(ordered.map((node, index) => {
    const depth = depths.get(node.projection_id) || 0;
    const angle = index * .72;
    const radius = 1.4 + depth * .7;
    return [node.projection_id, [Math.cos(angle) * radius, depth * 3.0, Math.sin(angle) * radius]];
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
  for (const group of groups.values()) {
    group.sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')));
    group.forEach((node, index) => result.set(node.projection_id, (index - (group.length - 1) / 2) * .72));
  }
  return result;
}
function applyDimensionality(scene, positions, dimensionality, topology) {
  const dimension = requireDimensionality(dimensionality);
  const sourceCenter = centroid(scene.nodes);
  if (dimension === '2d') {
    for (const [id, point] of positions) positions.set(id, [point[0], point[1], sourceCenter[2]]);
    return positions;
  }

  // 3D is the same projection, not a different semantic mode. Z is used as a
  // readability channel: preserve intentional Z geometry and separate siblings
  // that would otherwise overlap in a flat representation.
  const siblingOffsets = siblingZOffsets(scene, topology);
  const kinds = [...new Set(scene.nodes.map(node => String(node.structural_kind || 'entity')))].sort();
  const kindLane = new Map(kinds.map((kind, index) => [kind, (index - (kinds.length - 1) / 2) * .38]));
  const zValues = [...positions.values()].map(point => point[2]);
  const hasNativeZ = zValues.length && Math.max(...zValues) - Math.min(...zValues) > .2;
  for (const node of scene.nodes) {
    const point = positions.get(node.projection_id) || [...node.position];
    const sibling = siblingOffsets.get(node.projection_id) || 0;
    const lane = kindLane.get(String(node.structural_kind || 'entity')) || 0;
    positions.set(node.projection_id, [point[0], point[1], (hasNativeZ ? point[2] : sourceCenter[2]) + sibling + lane]);
  }
  return positions;
}
function basePositions(scene, modeId, topology, depths) {
  if (modeId === 'semantic_space') return new Map(scene.nodes.map(node => [node.projection_id, [...node.position]]));
  if (modeId === 'structure_lens' || modeId === 'radial_structure' || modeId === 'semantic_map') return branchRadial(scene, false) || columns(scene.nodes, depths);
  if (modeId === 'dimensional_fan') return branchRadial(scene, true) || columns(scene.nodes, depths);
  if (modeId === 'layer_stack') return layerStack(scene.nodes);
  if (modeId === 'semantic_columns' || ['structure', 'containment', 'relations', 'ownership', 'authority', 'dependencies', 'behavior'].includes(modeId)) return columns(scene.nodes, depths);
  if (modeId === 'path_space') return pathSpace(scene.nodes, depths);
  if (['structural_matrix', 'adjacency_matrix', 'contract_matrix'].includes(modeId)) return matrix(scene.nodes, depths);
  return columns(scene.nodes, depths);
}
function applyViewMode(scene, modeId = 'semantic_space', dimensionality = '3d') {
  const mode = requireMode(modeId);
  const dimension = requireDimensionality(dimensionality);
  if (!scene?.nodes?.length) return { ...scene, view_mode: mode.id, view_dimensionality: dimension };

  const sourceCenter = centroid(scene.nodes);
  const topology = hierarchyTopology(scene);
  const depths = hierarchyDepthMap(scene, topology);
  const positions = basePositions(scene, mode.id, topology, depths);
  recenter(positions, sourceCenter);
  applyDimensionality(scene, positions, dimension, topology);
  const nodes = scene.nodes.map(node => ({ ...node, position: positions.get(node.projection_id) || node.position }));
  return { ...scene, nodes, view_mode: mode.id, view_dimensionality: dimension };
}

export const ProjectionViewModes = Object.freeze({
  modes: MODES,
  dimensionalities: DIMENSIONALITIES,
  requireMode,
  requireDimensionality,
  apply: applyViewMode,
});
