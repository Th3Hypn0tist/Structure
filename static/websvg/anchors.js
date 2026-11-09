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

// A generic, element-owned anchor. Semantic endpoint type (Entity/Property)
// is supplied by the caller and is never inferred from pixel position.
// along: -0.5..0.5 of the edge length; inset: pixels *inside* the element.
function placedAnchorPoint(item, { side, along = 0, inset = 0 } = {}) {
  if (!SIDES.includes(side)) throw new Error(`unknown anchor side: ${side}`);
  if (![along, inset].every(Number.isFinite) || Math.abs(along) > 0.5 || inset < 0) {
    throw new Error('anchor placement requires finite along [-0.5,0.5] and nonnegative inset');
  }
  const x = Number(item.x), y = Number(item.y);
  const w = Number(item.w), h = Number(item.h);
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) {
    throw new Error('anchor placement requires finite nonempty element bounds');
  }
  if (side === 'top') return [x + w * along, y - h / 2 + inset];
  if (side === 'bottom') return [x + w * along, y + h / 2 - inset];
  if (side === 'left') return [x - w / 2 + inset, y + h * along];
  return [x + w / 2 - inset, y + h * along];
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

export const WebSvgAnchors = Object.freeze({ SIDES, anchorPoint, placedAnchorPoint, closestAnchorPair });
