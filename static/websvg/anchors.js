const SIDES = Object.freeze(['top', 'right', 'bottom', 'left']);

function anchorPoint(item, side) {
  const halfW = item.w / 2;
  const halfH = item.h / 2;
  if (side === 'top') return [item.x, item.y - halfH];
  if (side === 'right') return [item.x + halfW, item.y];
  if (side === 'bottom') return [item.x, item.y + halfH];
  if (side === 'left') return [item.x - halfW, item.y];
  throw new Error(`unknown anchor side: ${side}`);
}

function closestAnchorPair(source, target) {
  const sourceSides = (source.anchors ?? SIDES).filter(side => SIDES.includes(side));
  const targetSides = (target.anchors ?? SIDES).filter(side => SIDES.includes(side));
  let best = null;
  for (const sourceSide of sourceSides) {
    const a = anchorPoint(source, sourceSide);
    for (const targetSide of targetSides) {
      const b = anchorPoint(target, targetSide);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const distance2 = dx * dx + dy * dy;
      if (!best || distance2 < best.distance2) best = { sourceSide, targetSide, source: a, target: b, distance2 };
    }
  }
  if (!best) throw new Error('no valid anchor pair');
  return best;
}

export const WebSvgAnchors = Object.freeze({ SIDES, anchorPoint, closestAnchorPair });
