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

function rectangleBoundaries(rectangle) {
  const { minX, maxX, minY, maxY } = rectangle;
  return [
    { axis: 'x', fixed: minX, min: minY, max: maxY },
    { axis: 'x', fixed: maxX, min: minY, max: maxY },
    { axis: 'y', fixed: minY, min: minX, max: maxX },
    { axis: 'y', fixed: maxY, min: minX, max: maxX },
  ];
}

const includes = (edge, value) => value >= edge.min - epsilon && value <= edge.max + epsilon;
const edgePoint = (edge, value) => edge.axis === 'x'
  ? { x: edge.fixed, y: value } : { x: value, y: edge.fixed };

function edgeIntersections(edge, circles, otherEdges) {
  const parallel = edge.axis === 'x' ? 'y' : 'x';
  const circleCuts = circles.flatMap(circle => {
    const span = circle.radius ** 2 - (circle[edge.axis] - edge.fixed) ** 2;
    if (span < -epsilon) return [];
    const delta = Math.sqrt(Math.max(0, span));
    return [circle[parallel] - delta, circle[parallel] + delta];
  });
  const edgeCuts = otherEdges.filter(other => other.axis !== edge.axis
    && includes(other, edge.fixed)).map(other => other.fixed);
  return [edge.min, edge.max, ...circleCuts, ...edgeCuts]
    .filter(value => includes(edge, value)).map(value => edgePoint(edge, value));
}

// This continuous region is a relaxation of the native formation. Closest
// points are an interior target, a boundary extremum, or an intersection.
// Coherency links and final placement still go through the native validator.
function measureInFormationAxes({
  leader, follower, targets, blockers, coherencyRangeMilliInches, terrainRectangles = [],
  includeRectangularBlockers = false, rectangularInset = 0,
}) {
  const radius = follower.radiusMilliInches;
  const within = { ...point(leader), radius: coherencyRangeMilliInches
    + leader.radiusMilliInches - radius + tolerance };
  const outside = [{ footprint: leader }, ...blockers].flatMap(({ footprint, minimumGapMilliInches = 0 }) => {
    if (footprint.shape !== 'round') return [];
    const gap = minimumGapMilliInches > 0 ? minimumGapMilliInches - 0.5 : -tolerance;
    const circle = { ...point(footprint), radius: footprint.radiusMilliInches + radius + gap };
    return distance(circle, within) < circle.radius + within.radius ? [circle] : [];
  });
  const outsideRectangles = [];
  const forbiddenRectangles = terrainRectangles.map(bounds => ({ bounds, expansion: radius - tolerance }));
  if (includeRectangularBlockers) {
    for (const { footprint, minimumGapMilliInches = 0 } of blockers) {
      if (footprint.shape !== 'rectangle' || footprint.rotationDegrees % 90 !== 0) continue;
      const xs = footprint.vertices.map(vertex => vertex.xMilliInches);
      const ys = footprint.vertices.map(vertex => vertex.yMilliInches);
      const clearance = minimumGapMilliInches > 0 ? minimumGapMilliInches - 0.5 : -tolerance;
      forbiddenRectangles.push({ bounds: { minX: Math.min(...xs) + rectangularInset, maxX: Math.max(...xs) - rectangularInset,
        minY: Math.min(...ys) + rectangularInset, maxY: Math.max(...ys) - rectangularInset }, expansion: radius + clearance });
    }
  }
  for (const { bounds: { minX, maxX, minY, maxY }, expansion } of forbiddenRectangles) {
    if (Math.hypot(Math.max(0, minX - within.x, within.x - maxX),
      Math.max(0, minY - within.y, within.y - maxY)) >= within.radius + expansion) continue;
    // The forbidden region of a round base against an axis-aligned cell is
    // the union of these strips and four corner discs.
    outsideRectangles.push(
      { minX: minX - expansion, maxX: maxX + expansion, minY, maxY },
      { minX, maxX, minY: minY - expansion, maxY: maxY + expansion },
    );
    for (const x of [minX, maxX]) {
      for (const y of [minY, maxY]) outside.push({ x, y, radius: expansion });
    }
  }
  const edges = outsideRectangles.flatMap(rectangleBoundaries);
  const boundaries = [within, ...outside];
  const intersections = boundaries.flatMap((circle, index) =>
    boundaries.slice(index + 1).flatMap(other => circleIntersections(circle, other)));
  intersections.push(...edges.flatMap((edge, index) =>
    edgeIntersections(edge, boundaries, edges.slice(index + 1))));
  const feasible = position => distance(position, within) <= within.radius + epsilon
    && outside.every(circle => distance(position, circle) >= circle.radius - epsilon)
    && outsideRectangles.every(({ minX, maxX, minY, maxY }) =>
      position.x <= minX + epsilon || position.x >= maxX - epsilon
      || position.y <= minY + epsilon || position.y >= maxY - epsilon);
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
    const edgeProjections = edges.map(edge => edgePoint(edge,
      Math.max(edge.min, Math.min(edge.max, center[edge.axis === 'x' ? 'y' : 'x']))));
    for (const position of [center, ...extrema, ...edgeProjections, ...intersections]) {
      if (!feasible(position)) continue;
      const separation = Math.max(0, distance(position, center) - radius - target.radiusMilliInches);
      if (separation < minimum - epsilon) positions = [];
      if (separation <= minimum + epsilon) positions.push(position);
      minimum = Math.min(minimum, separation);
    }
  }
  if (!Number.isFinite(minimum)) return null;
  return { minimum, positions };
}

const rectangleAxis = rotation => ((rotation % 90) + 90) % 90;

function rotatePosition({ xMilliInches, yMilliInches }, cosine, sine) {
  return {
    xMilliInches: xMilliInches * cosine - yMilliInches * sine,
    yMilliInches: xMilliInches * sine + yMilliInches * cosine,
  };
}

export function measureOfficialRoundFormationBoundV1(input) {
  const { leader, follower, targets, blockers, coherencyRangeMilliInches, includeRectangularBlockers } = input;
  if (leader.shape !== 'round' || follower.shape !== 'round'
    || targets.some(target => target.shape !== 'round')) return null;
  let best = measureInFormationAxes(input);
  if (!best) return null;
  if (includeRectangularBlockers) {
    const axes = new Map();
    for (const blocker of blockers) {
      const { footprint, minimumGapMilliInches = 0 } = blocker;
      if (footprint.shape !== 'rectangle') continue;
      const axis = rectangleAxis(footprint.rotationDegrees);
      const reach = coherencyRangeMilliInches + leader.radiusMilliInches + tolerance + minimumGapMilliInches
        + Math.hypot(footprint.widthMilliInches, footprint.depthMilliInches) / 2 + epsilon;
      if (!axis || distance(point(leader), point(footprint)) > reach) continue;
      if (!axes.has(axis)) axes.set(axis, []);
      axes.get(axis).push(blocker);
    }
    const roundBlockers = blockers.filter(({ footprint }) => footprint.shape === 'round');
    for (const [axis, rectangles] of axes) {
      const radians = axis * Math.PI / 180;
      const cosine = Math.cos(radians), sine = Math.sin(radians);
      const intoAxes = position => rotatePosition(position, cosine, -sine);
      const footprintInAxes = footprint => ({
        ...footprint, center: intoAxes(footprint.center), rotationDegrees: 0,
        vertices: footprint.vertices.map(intoAxes),
      });
      // Each orientation keeps the round blockers and its aligned rectangles.
      // Dropping the remaining geometry preserves a lower bound on separation.
      const bound = measureInFormationAxes({
        ...input, leader: footprintInAxes(leader), follower: footprintInAxes(follower),
        targets: targets.map(footprintInAxes),
        blockers: [...roundBlockers, ...rectangles]
          .map(row => ({ ...row, footprint: footprintInAxes(row.footprint) })),
        terrainRectangles: [],
        // Stored vertices are rounded to six decimal places. Keep the
        // orthogonal rectangle within those vertices after rotation.
        rectangularInset: 2 * epsilon,
      });
      if (bound && bound.minimum > best.minimum) best = {
        minimum: bound.minimum,
        positions: bound.positions.map(({ x, y }) => point({
          center: rotatePosition({ xMilliInches: x, yMilliInches: y }, cosine, sine),
        })),
      };
    }
  }
  return { lowerBoundMilliInches: Math.round(Math.max(0, best.minimum - epsilon)),
    closestPoints: best.positions.map(({ x, y }) => ({ xMilliInches: Math.round(x), yMilliInches: Math.round(y) })) };
}
