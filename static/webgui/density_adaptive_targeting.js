// Host-neutral density-adaptive targeting primitive.
// Sparse candidates receive a generous capture radius; dense candidates shrink
// their local radius so nearby targets do not compete through overlapping hit areas.

const DEFAULTS = Object.freeze({
  minRadius: 6,
  maxRadius: 30,
  competitionScale: 0.5,
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  const dx = Number(a.x) - Number(b.x);
  const dy = Number(a.y) - Number(b.y);
  return Math.hypot(dx, dy);
}

function validCandidates(candidates, predicate) {
  const list = Array.isArray(candidates) ? candidates : [];
  return predicate ? list.filter(predicate) : list;
}

function localRadius(candidate, candidates, options = {}) {
  const minRadius = Number(options.minRadius ?? DEFAULTS.minRadius);
  const maxRadius = Number(options.maxRadius ?? DEFAULTS.maxRadius);
  const competitionScale = Number(options.competitionScale ?? DEFAULTS.competitionScale);

  let nearestCompetitor = Infinity;
  for (const other of candidates) {
    if (other === candidate || other.id === candidate.id) continue;
    nearestCompetitor = Math.min(nearestCompetitor, distance(candidate, other));
  }

  if (!Number.isFinite(nearestCompetitor)) return maxRadius;
  return clamp(nearestCompetitor * competitionScale, minRadius, maxRadius);
}

function acquire(point, candidates, options = {}) {
  const eligible = validCandidates(candidates, options.predicate);
  if (!eligible.length) return null;

  let nearest = null;
  let nearestDistance = Infinity;
  for (const candidate of eligible) {
    const current = distance(point, candidate);
    if (current < nearestDistance) {
      nearest = candidate;
      nearestDistance = current;
    }
  }

  if (!nearest) return null;
  const radius = localRadius(nearest, eligible, options);
  if (nearestDistance > radius) return null;

  return Object.freeze({
    candidate: nearest,
    distance: nearestDistance,
    radius,
  });
}

export const DensityAdaptiveTargeting = Object.freeze({
  DEFAULTS,
  distance,
  localRadius,
  acquire,
});
