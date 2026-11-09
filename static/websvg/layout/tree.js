// WebSVG generic layout. No canonical semantics and no stored node identities.
// Layout handles are visual controls; relationships are supplied by the caller.
const SIDES = ['top', 'right', 'bottom', 'left'];
const LAYOUT_MODES = Object.freeze([
  'top_down_horizontal', 'left_right_vertical',
  'top_down_array', 'left_right_array',
]);
const normalPoint = (item, side) => {
  if (side === 'right') return [item.x + item.w / 2, item.y];
  if (side === 'left') return [item.x - item.w / 2, item.y];
  if (side === 'top') return [item.x, item.y - item.h / 2];
  return [item.x, item.y + item.h / 2];
};

export function treeLayout({ root, members, positions = {}, nodeModes = {},
  offset = [0, 0], side = 'right', nodeWidth = 210,
  nodeHeight = 66, gap = 24, layoutMode = null, arrayWidth = 4 } = {}) {
  if (typeof root !== 'string' || !root) throw new Error('treeLayout requires root ref');
  if (!Array.isArray(members) || new Set(members).size !== members.length
      || members.includes(root)) throw new Error('treeLayout requires distinct member refs');
  if (!SIDES.includes(side)) throw new Error('unknown layout handle side');
  const mode = layoutMode ?? (['right','left'].includes(side)
    ? 'top_down_horizontal' : 'left_right_vertical');
  if (!LAYOUT_MODES.includes(mode)) throw new Error('unsupported layout mode');
  if (!Number.isSafeInteger(arrayWidth) || arrayWidth < 1 || arrayWidth > 128)
    throw new Error('arrayWidth must be integer 1..128');

  const rootPosition = positions[root] ?? [0, 0];
  const rootNode = { ref: root, x: Number(rootPosition[0]), y: Number(rootPosition[1]),
    w: nodeWidth, h: nodeHeight };
  const across = nodeWidth + 110;
  const along = nodeHeight + gap;
  const horizontal = side === 'right' || side === 'left';
  const sign = side === 'right' || side === 'bottom' ? 1 : -1;
  const nodes = new Map([[root, rootNode]]);

  members.forEach((ref, index) => {
    const freePosition = positions[ref];
    const middle = index - (members.length - 1) / 2;
    const gridMode = mode.endsWith('_array');
    const primaryHorizontal = mode.startsWith('left_right');
    const slot = gridMode ? index % arrayWidth : index;
    const lane = gridMode ? Math.floor(index / arrayWidth) : 0;
    const primaryCount = gridMode ? Math.min(arrayWidth,members.length) : members.length;
    const centered = slot - (primaryCount - 1) / 2;
    const primarySpacing = primaryHorizontal ? nodeWidth + gap : along;
    const secondarySpacing = primaryHorizontal ? along : nodeWidth + gap;
    const primary = centered * primarySpacing;
    const secondary = lane * secondarySpacing;
    const defaultPosition = horizontal
      ? [rootNode.x + sign * (across + (primaryHorizontal ? secondary : 0)) + Number(offset[0]),
          rootNode.y + (primaryHorizontal ? primary : centered * along) + Number(offset[1])]
      : [rootNode.x + (primaryHorizontal ? primary : secondary) + Number(offset[0]),
          rootNode.y + sign * (nodeHeight + 140 + (primaryHorizontal ? secondary : 0)) + Number(offset[1])];
    // The alternate array axes are a view choice; they never change MEMBERS.

    const auto = nodeModes[ref] !== false;
    // Auto Align owns exactly one sibling axis. Authored geometry on the
    // orthogonal axis remains independently editable in a canonical projection.
    const position = freePosition
      ? (auto
          ? (horizontal ? [freePosition[0], defaultPosition[1]]
            : [defaultPosition[0], freePosition[1]])
          : freePosition)
      : defaultPosition;
    nodes.set(ref, {
      ref, x: Number(position[0]), y: Number(position[1]), w: nodeWidth, h: nodeHeight,
      authored: Boolean(freePosition), auto_align_enabled:auto,
    });
  });

  const origin = normalPoint(rootNode, side);
  const junction = horizontal
    ? [origin[0] + sign * 50 + Number(offset[0]) / 2, origin[1] + Number(offset[1])]
    : [origin[0] + Number(offset[0]), origin[1] + sign * 64 + Number(offset[1]) / 2];
  const targetSide = { right: 'left', left: 'right', top: 'bottom', bottom: 'top' }[side];
  const edges = members.map(ref => ({
    source_ref: root, target_ref: ref, from: junction,
    to: normalPoint(nodes.get(ref), targetSide), side,
  }));

  return { nodes, edges, origin, junction, side, targetSide };
}
