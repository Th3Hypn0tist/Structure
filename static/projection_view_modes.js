// Renderer-neutral Projection Abstraction view modes.
// Views transform occurrence geometry only. They never change StructureTree
// identity, hierarchy membership, root, depth or semantic links.

const TWO_D = Object.freeze([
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
].map(([id, label]) => Object.freeze({ id, label, dimensionality: '2d' })));

const THREE_D = Object.freeze([
  ['semantic_space', 'Semantic Space'],
  ['layer_stack', 'Layer Stack'],
  ['semantic_columns', 'Semantic Columns'],
  ['dimensional_fan', 'Dimensional Fan'],
  ['path_space', 'Path Space'],
].map(([id, label]) => Object.freeze({ id, label, dimensionality: '3d' })));

const MODES = Object.freeze([...TWO_D, ...THREE_D]);
const MODE_BY_ID = new Map(MODES.map(mode => [mode.id, mode]));

function requireMode(id) {
  const mode = MODE_BY_ID.get(id);
  if (!mode) throw new Error(`unknown Projection view mode: ${id}`);
  return mode;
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
function radial(nodes, depths, fan = false) {
  const byDepth = new Map();
  for (const node of nodes) {
    const depth = depths.get(node.projection_id) || 0;
    if (!byDepth.has(depth)) byDepth.set(depth, []);
    byDepth.get(depth).push(node);
  }
  const positions = new Map();
  for (const [depth, group] of byDepth) {
    group.sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')));
    const radius = depth === 0 ? 0 : depth * 3.0;
    group.forEach((node, index) => {
      const span = fan ? Math.PI * .85 : Math.PI * 2;
      const start = fan ? -span / 2 : 0;
      const denominator = fan ? Math.max(1, group.length - 1) : Math.max(1, group.length);
      const angle = group.length <= 1 ? 0 : start + span * index / denominator;
      positions.set(node.projection_id, [Math.cos(angle) * radius, depth * 2.6, Math.sin(angle) * radius]);
    });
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
    return [Math.cos(angle) * radius, depth * 3.0, Math.sin(angle) * radius];
  }));
}
function applyViewMode(scene, modeId = 'semantic_space') {
  const mode = requireMode(modeId);
  if (!scene?.nodes?.length) return { ...scene, view_mode: mode.id, view_dimensionality: mode.dimensionality };
  if (mode.id === 'semantic_space') return { ...scene, view_mode: mode.id, view_dimensionality: mode.dimensionality };

  const sourceCenter = centroid(scene.nodes);
  const depths = relativeDepths(scene.nodes);
  let positions;
  if (mode.id === 'structure_lens' || mode.id === 'radial_structure') positions = radial(scene.nodes, depths, false);
  else if (mode.id === 'dimensional_fan') positions = radial(scene.nodes, depths, true);
  else if (mode.id === 'layer_stack') positions = layerStack(scene.nodes);
  else if (mode.id === 'semantic_columns') positions = columns(scene.nodes, depths);
  else if (mode.id === 'path_space') positions = pathSpace(scene.nodes, depths);
  else if (['structural_matrix', 'adjacency_matrix', 'contract_matrix'].includes(mode.id)) positions = matrix(scene.nodes, depths);
  else positions = columns(scene.nodes, depths);

  recenter(positions, sourceCenter);
  const nodes = scene.nodes.map(node => ({ ...node, position: positions.get(node.projection_id) || node.position }));
  return { ...scene, nodes, view_mode: mode.id, view_dimensionality: mode.dimensionality };
}

export const ProjectionViewModes = Object.freeze({
  modes: MODES,
  twoDimensional: TWO_D,
  threeDimensional: THREE_D,
  requireMode,
  apply: applyViewMode,
});
