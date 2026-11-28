import { OFFICIAL_PHYSICAL_GEOMETRY_TOLERANCE_MILLI_INCHES_V1 as tolerance }
  from './official-model-base-geometry-rules-kernel-v1.mjs';

const epsilon = 1e-6;
const point = ({ center }) => ({ x: center.xMilliInches, y: center.yMilliInches });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const offset = (center, x, y) => ({ x: center.x + x, y: center.y + y });

function circleIntersections(a, b) {
  const length = distance(a, b);
  if (length <= epsilon || length > a.radius + b.radius + epsilon
    || length < Math.abs(a.radius - b.radius) - epsilon) return [];
  const x = (b.x - a.x) / length, y = (b.y - a.y) / length;
  const along = (length ** 2 + a.radius ** 2 - b.radius ** 2) / (2 * length);
  const across = Math.sqrt(Math.max(0, a.radius ** 2 - along ** 2));
  return [-1, 1].map(side => offset(a, along * x - side * across * y, along * y + side * across * x));
}

// This continuous region is a relaxation of the native formation. Closest
// points are an interior target, a radial extremum, or a circle intersection.
// Non-round blockers, terrain and coherency links still go through Native.
export function measureOfficialRoundFormationBoundV1({
  leader, follower, targets, blockers, coherencyRangeMilliInches,
}) {
  if (leader.shape !== 'round' || follower.shape !== 'round'
    || targets.some(target => target.shape !== 'round')) return null;
  const radius = follower.radiusMilliInches;
  const within = { ...point(leader), radius: coherencyRangeMilliInches
    + leader.radiusMilliInches - radius + tolerance };
  const outside = [{ footprint: leader }, ...blockers].flatMap(({ footprint, minimumGapMilliInches = 0 }) => {
    if (footprint.shape !== 'round') return [];
    const gap = minimumGapMilliInches > 0 ? minimumGapMilliInches - 0.5 : -tolerance;
    const circle = { ...point(footprint), radius: footprint.radiusMilliInches + radius + gap };
    return distance(circle, within) < circle.radius + within.radius ? [circle] : [];
  });
  const boundaries = [within, ...outside];
  const intersections = boundaries.flatMap((circle, index) =>
    boundaries.slice(index + 1).flatMap(other => circleIntersections(circle, other)));
  const feasible = position => distance(position, within) <= within.radius + epsilon
    && outside.every(circle => distance(position, circle) >= circle.radius - epsilon);
  let minimum = Infinity;
  let positions = [];
  for (const target of targets) {
    const center = point(target);
    const extrema = boundaries.flatMap(circle => {
      const length = distance(circle, center);
      if (length <= epsilon) {
        return [offset(circle, circle.radius, 0), offset(circle, -circle.radius, 0),
          offset(circle, 0, circle.radius), offset(circle, 0, -circle.radius)];
      }
      const scale = circle.radius / length;
      return [-1, 1].map(side => offset(circle, side * scale * (center.x - circle.x), side * scale * (center.y - circle.y)));
    });
    for (const position of [center, ...extrema, ...intersections]) {
      if (!feasible(position)) continue;
      const separation = Math.max(0, distance(position, center) - radius - target.radiusMilliInches);
      if (separation < minimum - epsilon) positions = [];
      if (separation <= minimum + epsilon) positions.push(position);
      minimum = Math.min(minimum, separation);
    }
  }
  if (!Number.isFinite(minimum)) return null;
  return { lowerBoundMilliInches: Math.round(Math.max(0, minimum - epsilon)),
    closestPoints: positions.map(({ x, y }) => ({ xMilliInches: Math.round(x), yMilliInches: Math.round(y) })) };
}
