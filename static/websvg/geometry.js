// Pure editor geometry/path helpers.
//
// No Structure/CW semantics live here. These helpers transform coordinates and
// already-resolved visual rectangles only.

export function visualRecord(geometry, record) {
  const rect = geometry.get(record.id);
  if (!rect) return record;
  return { ...record, ...rect };
}

export function projectionBounds(document, geometry, projectionId) {
  const records = [
    ...document.boxes.filter(record => record.projection_ref === projectionId),
    ...document.items.filter(record => record.projection_ref === projectionId),
  ];
  const rects = records.map(record => geometry.get(record.id)).filter(Boolean);
  if (!rects.length) return { x: 0, y: 0, w: 0, h: 0 };
  const left = Math.min(...rects.map(rect => rect.x - rect.w / 2)) - 36;
  const right = Math.max(...rects.map(rect => rect.x + rect.w / 2)) + 36;
  const top = Math.min(...rects.map(rect => rect.y - rect.h / 2)) - 36;
  const bottom = Math.max(...rects.map(rect => rect.y + rect.h / 2)) + 36;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function clientToWorld(canvas, view, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - view.x) / view.zoom,
    y: (clientY - rect.top - view.y) / view.zoom,
  };
}

export function worldToClient(canvas, view, x, y) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + view.x + x * view.zoom,
    y: rect.top + view.y + y * view.zoom,
  };
}

function direction(side) {
  if (side === 'left') return [-1, 0];
  if (side === 'right') return [1, 0];
  if (side === 'top') return [0, -1];
  if (side === 'bottom') return [0, 1];
  return null;
}

export function linkPath(source, target, sourceSide = null, targetSide = null) {
  const [sx, sy] = source;
  const [tx, ty] = target;
  const distance = Math.max(40, Math.hypot(tx - sx, ty - sy) * 0.35);
  const sourceDirection = direction(sourceSide);
  const targetDirection = direction(targetSide);

  if (sourceDirection && targetDirection) {
    const c1x = sx + sourceDirection[0] * distance;
    const c1y = sy + sourceDirection[1] * distance;
    const c2x = tx + targetDirection[0] * distance;
    const c2y = ty + targetDirection[1] * distance;
    return `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`;
  }

  const bend = Math.max(40, Math.abs(tx - sx) * 0.45);
  const sign = Math.sign(tx - sx || 1);
  return `M ${sx} ${sy} C ${sx + sign * bend} ${sy}, ${tx - sign * bend} ${ty}, ${tx} ${ty}`;
}

function vector(side) {
  if (side === 'left') return [-1, 0];
  if (side === 'right') return [1, 0];
  if (side === 'top') return [0, -1];
  if (side === 'bottom') return [0, 1];
  return [0, 0];
}

export function bundledLinkPath(
  source,
  junction,
  target,
  sourceSide = null,
  targetSide = null,
  angular = false,
) {
  const [sx, sy] = source;
  const [jx, jy] = junction;
  const [tx, ty] = target;

  if (angular) {
    return `M ${sx} ${sy} L ${jx} ${jy} L ${tx} ${ty}`;
  }

  const sourceDirection = direction(sourceSide);
  const targetDirection = direction(targetSide);
  if (!sourceDirection || !targetDirection) {
    throw new Error('bundled link path requires explicit source and target sides');
  }

  const firstDistance = Math.max(18, Math.hypot(jx - sx, jy - sy) * 0.45);
  const secondDistance = Math.max(18, Math.hypot(tx - jx, ty - jy) * 0.35);

  const c1x = sx + sourceDirection[0] * firstDistance;
  const c1y = sy + sourceDirection[1] * firstDistance;
  const c2x = jx - sourceDirection[0] * firstDistance * 0.45;
  const c2y = jy - sourceDirection[1] * firstDistance * 0.45;

  const c3x = jx + sourceDirection[0] * secondDistance * 0.45;
  const c3y = jy + sourceDirection[1] * secondDistance * 0.45;
  const c4x = tx + targetDirection[0] * secondDistance;
  const c4y = ty + targetDirection[1] * secondDistance;

  return `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${jx} ${jy} C ${c3x} ${c3y}, ${c4x} ${c4y}, ${tx} ${ty}`;
}

export function orthogonalLinkPath(source, target, sourceSide = null, targetSide = null) {
  const [sx, sy] = source;
  const [tx, ty] = target;
  const [sdx, sdy] = vector(sourceSide);
  const [tdx, tdy] = vector(targetSide);
  const sourceHorizontal = Math.abs(sdx) === 1;
  const targetHorizontal = Math.abs(tdx) === 1;

  let sourceStub = 26;
  let targetStub = 26;
  if (sourceHorizontal && targetHorizontal && sdx === -tdx && sdx !== 0) {
    const towardTarget = Math.sign(tx - sx || sdx) === sdx;
    if (towardTarget) {
      const fitted = Math.max(0, Math.abs(tx - sx) / 2 - 1);
      sourceStub = Math.min(sourceStub, fitted);
      targetStub = Math.min(targetStub, fitted);
    }
  } else if (!sourceHorizontal && !targetHorizontal && sdy === -tdy && sdy !== 0) {
    const towardTarget = Math.sign(ty - sy || sdy) === sdy;
    if (towardTarget) {
      const fitted = Math.max(0, Math.abs(ty - sy) / 2 - 1);
      sourceStub = Math.min(sourceStub, fitted);
      targetStub = Math.min(targetStub, fitted);
    }
  }

  const s1 = [sx + sdx * sourceStub, sy + sdy * sourceStub];
  const t1 = [tx + tdx * targetStub, ty + tdy * targetStub];
  const points = [[sx, sy], s1];

  if (sourceHorizontal && targetHorizontal) {
    const midX = (s1[0] + t1[0]) / 2;
    points.push([midX, s1[1]], [midX, t1[1]]);
  } else if (!sourceHorizontal && !targetHorizontal) {
    const midY = (s1[1] + t1[1]) / 2;
    points.push([s1[0], midY], [t1[0], midY]);
  } else if (sourceHorizontal) {
    points.push([t1[0], s1[1]]);
  } else {
    points.push([s1[0], t1[1]]);
  }

  points.push(t1, [tx, ty]);

  const deduped = points.filter((point, index, list) =>
    index === 0 || point[0] !== list[index - 1][0] || point[1] !== list[index - 1][1]
  );
  return deduped.map((point, index) =>
    `${index === 0 ? 'M' : 'L'} ${point[0]} ${point[1]}`
  ).join(' ');
}
