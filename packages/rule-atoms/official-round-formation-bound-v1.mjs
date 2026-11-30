import { OFFICIAL_PHYSICAL_GEOMETRY_TOLERANCE_MILLI_INCHES_V1 as tolerance }
  from './official-model-base-geometry-rules-kernel-v1.mjs';

const epsilon = 1e-6;
const point = ({ center }) => ({ x: center.xMilliInches, y: center.yMilliInches });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const offset = (center, x, y) => ({ x: center.x + x, y: center.y + y });
const cross = (ax, ay, bx, by) => ax * by - ay * bx;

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

function segment(start, end) {
  const length = distance(start, end);
  return { start, length, x: (end.x - start.x) / length, y: (end.y - start.y) / length };
}

const segmentPoint = ({ start, x, y }, t) => offset(start, t * x, t * y);
const relativeTo = ({ start }, p) => ({ x: p.x - start.x, y: p.y - start.y });
const onSegment = ({ length }, t) => t >= -epsilon && t <= length + epsilon;

function segmentProjection(edge, p) {
  const relative = relativeTo(edge, p);
  const along = relative.x * edge.x + relative.y * edge.y;
  return segmentPoint(edge, Math.max(0, Math.min(edge.length, along)));
}

function orientedIntersections(edge, circles, otherEdges) {
  const circleCuts = circles.flatMap(circle => {
    const relative = relativeTo(edge, circle);
    const across = cross(edge.x, edge.y, relative.x, relative.y);
    const span = circle.radius ** 2 - across ** 2;
    if (span < -epsilon) return [];
    const along = relative.x * edge.x + relative.y * edge.y;
    const delta = Math.sqrt(Math.max(0, span));
    return [along - delta, along + delta];
  });
  const edgeCuts = otherEdges.flatMap(other => {
    const determinant = cross(edge.x, edge.y, other.x, other.y);
    if (Math.abs(determinant) <= Number.EPSILON) return [];
    const relative = relativeTo(edge, other.start);
    const otherAlong = cross(relative.x, relative.y, edge.x, edge.y) / determinant;
    return onSegment(other, otherAlong) ? [cross(relative.x, relative.y, other.x, other.y) / determinant] : [];
  });
  return [0, edge.length, ...circleCuts, ...edgeCuts]
    .filter(value => onSegment(edge, value)).map(value => segmentPoint(edge, value));
}

function distanceToPolygon(edges, p) {
  // Native measured contours can be concave. A ray crossing test preserves their notches.
  let inside = false;
  for (const edge of edges) {
    const a = edge.start, b = segmentPoint(edge, edge.length);
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (p.y - a.y) * (b.x - a.x) / (b.y - a.y)) inside = !inside;
  }
  return inside ? 0 : Math.min(...edges.map(edge => distance(p, segmentProjection(edge, p))));
}

function polygonSegments({ vertices }) {
  const corners = vertices.map(vertex => ({ x: vertex.xMilliInches, y: vertex.yMilliInches }));
  return corners.map((corner, index) => segment(corner, corners[(index + 1) % corners.length]));
}

function circleExtrema(circle, reference) {
  const length = distance(circle, reference);
  if (length <= epsilon) {
    return [offset(circle, circle.radius, 0), offset(circle, -circle.radius, 0),
      offset(circle, 0, circle.radius), offset(circle, 0, -circle.radius)];
  }
  const scale = circle.radius / length;
  return [-1, 1].map(side => offset(circle, side * scale * (reference.x - circle.x),
    side * scale * (reference.y - circle.y)));
}

// This continuous region is a relaxation of the native formation. Closest
// points are an interior target, a boundary extremum, or an intersection.
// Coherency links and final placement still go through the native validator.
export function measureOfficialRoundFormationBoundV1({
  leader, follower, targets, blockers, coherencyRangeMilliInches, terrainRectangles = [],
  includeRectangularBases = false, includeMeasuredBases = false, board,
}) {
  const handlesPolygon = shape => (includeRectangularBases && shape === 'rectangle')
    || (includeMeasuredBases && ['measured_contour', 'orthogonal_cross', 'oval'].includes(shape));
  if (leader.shape !== 'round' || follower.shape !== 'round'
    || targets.some(target => target.shape !== 'round'
      && !handlesPolygon(target.shape))) return null;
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
  const orientedPolygons = [];
  const orientedEdges = [];
  const forbiddenRectangles = terrainRectangles.map(bounds => ({ bounds, expansion: radius - tolerance }));
  if (includeRectangularBases || includeMeasuredBases) {
    for (const { footprint, minimumGapMilliInches = 0 } of blockers) {
      if (!handlesPolygon(footprint.shape)) continue;
      const clearance = minimumGapMilliInches > 0 ? minimumGapMilliInches - 0.5 : -tolerance;
      const expansion = radius + clearance;
      if (footprint.shape === 'rectangle' && footprint.rotationDegrees % 90 === 0) {
        const xs = footprint.vertices.map(vertex => vertex.xMilliInches);
        const ys = footprint.vertices.map(vertex => vertex.yMilliInches);
        forbiddenRectangles.push({ bounds: { minX: Math.min(...xs), maxX: Math.max(...xs),
          minY: Math.min(...ys), maxY: Math.max(...ys) }, expansion });
        continue;
      }
      // The canonical contour vertices are counterclockwise. The outside
      // boundary consists of translated sides joined by arcs at the vertices.
      const edges = polygonSegments(footprint);
      if (distanceToPolygon(edges, within) >= within.radius + expansion) continue;
      orientedPolygons.push({ edges, expansion });
      orientedEdges.push(...edges.map(edge => ({
        ...edge, start: offset(edge.start, edge.y * expansion, -edge.x * expansion),
      })));
      outside.push(...edges.map(edge => ({ ...edge.start, radius: expansion })));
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
  const boardBounds = board && { minX: radius - tolerance, maxX: board.width - radius + tolerance,
    minY: radius - tolerance, maxY: board.height - radius + tolerance };
  if (boardBounds) edges.push(...rectangleBoundaries(boardBounds));
  const axisSegments = orientedEdges.length || targets.some(target => handlesPolygon(target.shape))
    ? edges.map(edge => segment(edgePoint(edge, edge.min), edgePoint(edge, edge.max))) : [];
  const boundaries = [within, ...outside];
  const intersections = boundaries.flatMap((circle, index) =>
    boundaries.slice(index + 1).flatMap(other => circleIntersections(circle, other)));
  intersections.push(...edges.flatMap((edge, index) =>
    edgeIntersections(edge, boundaries, edges.slice(index + 1))));
  intersections.push(...orientedEdges.flatMap((edge, index) =>
    orientedIntersections(edge, boundaries, [...axisSegments, ...orientedEdges.slice(index + 1)])));
  const feasible = position => distance(position, within) <= within.radius + epsilon
    && (!boardBounds || position.x >= boardBounds.minX - epsilon && position.x <= boardBounds.maxX + epsilon
      && position.y >= boardBounds.minY - epsilon && position.y <= boardBounds.maxY + epsilon)
    && outside.every(circle => distance(position, circle) >= circle.radius - epsilon)
    && outsideRectangles.every(({ minX, maxX, minY, maxY }) =>
      position.x <= minX + epsilon || position.x >= maxX - epsilon
      || position.y <= minY + epsilon || position.y >= maxY - epsilon)
    && orientedPolygons.every(({ edges, expansion }) => distanceToPolygon(edges, position) >= expansion - epsilon);
  let minimum = Infinity;
  let positions = [];
  for (const target of targets) {
    const center = point(target);
    const targetEdges = handlesPolygon(target.shape) ? polygonSegments(target) : [];
    const references = targetEdges.length ? targetEdges.map(edge => edge.start) : [center];
    const candidates = references.flatMap(reference => [
      ...boundaries.flatMap(circle => circleExtrema(circle, reference)),
      ...edges.map(edge => edgePoint(edge,
        Math.max(edge.min, Math.min(edge.max, reference[edge.axis === 'x' ? 'y' : 'x'])))),
      ...orientedEdges.map(edge => segmentProjection(edge, reference)),
    ]);
    // A polygon's closest feature is a corner or the interior of a side.
    // For side minima, include crossings and circle extrema along the side normal.
    const sideCandidates = targetEdges.flatMap(edge => [
      ...orientedIntersections(edge, boundaries, [...axisSegments, ...orientedEdges]),
      ...boundaries.flatMap(circle => [-1, 1].map(sign =>
        offset(circle, sign * edge.y * circle.radius, -sign * edge.x * circle.radius))),
    ]);
    for (const position of [center, ...candidates, ...sideCandidates, ...intersections]) {
      if (!feasible(position)) continue;
      const separation = Math.max(0, targetEdges.length ? distanceToPolygon(targetEdges, position) - radius
        : distance(position, center) - radius - target.radiusMilliInches);
      if (separation < minimum - epsilon) positions = [];
      if (separation <= minimum + epsilon) positions.push(position);
      minimum = Math.min(minimum, separation);
    }
  }
  if (!Number.isFinite(minimum)) return null;
  return { lowerBoundMilliInches: Math.round(Math.max(0, minimum - epsilon)),
    closestPoints: positions.map(({ x, y }) => ({ xMilliInches: Math.round(x), yMilliInches: Math.round(y) })) };
}
