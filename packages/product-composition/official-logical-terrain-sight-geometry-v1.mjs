// A single physical terrain piece can have many exact rectangle records.
// Visibility needs one common base-to-base segment, not a different witness
// for each record. This module changes no rule/Size/support classification.
//
// Dual-line arrangement: n(theta).p = offset. Projection endpoints change
// order only at analytic vertex/vertex, vertex/circle or circle/circle roots.
// Between those angles, and between consecutive projection endpoints, the
// objects met by a line and their order are constant, provided their interiors
// are disjoint from the two bases. One interior representative per arrangement
// cell therefore covers the continuous line domain; this is not ray sampling.
const TAU = Math.PI * 2;
const MARGIN = 1e-7; // numerical guard in milli-inches, not game clearance
const fail = code => { throw new Error(code); };
const dot = (p, n) => p.xMilliInches * n.x + p.yMilliInches * n.y;
const angleOf = value => ((value % TAU) + TAU) % TAU;
const point = (x, y) => ({ xMilliInches: x, yMilliInches: y });
const rectangleCorners = r => [r.minXMilliInches, r.maxXMilliInches].flatMap(x =>
  [r.minYMilliInches, r.maxYMilliInches].map(y => point(x, y)));
const descriptors = f => f.shape === "round"
  ? [-f.radiusMilliInches, f.radiusMilliInches].map(radius => ({ p: f.center, radius }))
  : f.vertices.map(p => ({ p, radius: 0 }));
const project = (f, n) => {
  const values = descriptors(f).map(v => dot(v.p, n) + v.radius);
  return [Math.min(...values), Math.max(...values)];
};
const cornersAsFootprint = r => ({ shape: "rectangle", vertices: rectangleCorners(r) });
function bounds(f) {
  const x = project(f, { x: 1, y: 0 });
  const y = project(f, { x: 0, y: 1 });
  return { minXMilliInches: x[0], maxXMilliInches: x[1],
    minYMilliInches: y[0], maxYMilliInches: y[1] };
}
function validFootprint(f) {
  if (f?.shape === "round") return Number.isFinite(f.center?.xMilliInches)
    && Number.isFinite(f.center?.yMilliInches) && Number.isFinite(f.radiusMilliInches)
    && f.radiusMilliInches > 0;
  if (f?.shape !== "rectangle" || f.vertices?.length !== 4
    || f.vertices.some(p => !Number.isFinite(p.xMilliInches) || !Number.isFinite(p.yMilliInches))) return false;
  const turns = f.vertices.map((a, i) => {
    const b = f.vertices[(i + 1) % 4]; const c = f.vertices[(i + 2) % 4];
    return (b.xMilliInches - a.xMilliInches) * (c.yMilliInches - b.yMilliInches)
      - (b.yMilliInches - a.yMilliInches) * (c.xMilliInches - b.xMilliInches);
  });
  return turns.every(v => v > 0) || turns.every(v => v < 0);
}
function overlapsBaseInterior(f, r) {
  if (f.shape === "round") {
    const dx = f.center.xMilliInches - Math.max(r.minXMilliInches,
      Math.min(r.maxXMilliInches, f.center.xMilliInches));
    const dy = f.center.yMilliInches - Math.max(r.minYMilliInches,
      Math.min(r.maxYMilliInches, f.center.yMilliInches));
    return Math.hypot(dx, dy) < f.radiusMilliInches - MARGIN;
  }
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }, ...f.vertices.map((a, i) => {
    const b = f.vertices[(i + 1) % 4]; const length = Math.hypot(b.xMilliInches - a.xMilliInches,
      b.yMilliInches - a.yMilliInches);
    return { x: -(b.yMilliInches - a.yMilliInches) / length,
      y: (b.xMilliInches - a.xMilliInches) / length };
  })];
  return axes.every(n => {
    const a = project(f, n); const b = project(cornersAsFootprint(r), n);
    return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > MARGIN;
  });
}
function lineRectangle(r, n, d, offset) {
  let low = -Infinity; let high = Infinity;
  for (const [origin, direction, min, max] of [
    [n.x * offset, d.x, r.minXMilliInches, r.maxXMilliInches],
    [n.y * offset, d.y, r.minYMilliInches, r.maxYMilliInches],
  ]) {
    if (direction === 0) { if (origin < min || origin > max) return null; continue; }
    const a = (min - origin) / direction; const b = (max - origin) / direction;
    low = Math.max(low, Math.min(a, b)); high = Math.min(high, Math.max(a, b));
    if (low > high) return null;
  }
  return [low, high];
}
function lineFootprint(f, n, d, offset) {
  if (f.shape === "round") {
    const perpendicular = dot(f.center, n) - offset;
    const square = f.radiusMilliInches ** 2 - perpendicular ** 2;
    if (square <= 0) return null;
    const half = Math.sqrt(square); const center = dot(f.center, d);
    return [center - half, center + half];
  }
  const intersections = [];
  for (let i = 0; i < f.vertices.length; i += 1) {
    const a = f.vertices[i]; const b = f.vertices[(i + 1) % f.vertices.length];
    const aOffset = dot(a, n); const bOffset = dot(b, n);
    if (aOffset === bOffset) {
      if (offset === aOffset) intersections.push(dot(a, d), dot(b, d));
    } else if (offset >= Math.min(aOffset, bOffset) && offset <= Math.max(aOffset, bOffset)) {
      const ratio = (offset - aOffset) / (bOffset - aOffset);
      intersections.push(dot(a, d) + ratio * (dot(b, d) - dot(a, d)));
    }
  }
  return intersections.length ? [Math.min(...intersections), Math.max(...intersections)] : null;
}
function angularPartition(left, right, rectangles) {
  const raw = [...descriptors(left), ...descriptors(right), ...rectangles.flatMap(r =>
    rectangleCorners(r).map(p => ({ p, radius: 0 })))];
  const unique = [...new Map(raw.map(v => [JSON.stringify(v), v])).values()];
  const angles = new Set([0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]);
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const a = unique[i]; const b = unique[j];
      const dx = a.p.xMilliInches - b.p.xMilliInches;
      const dy = a.p.yMilliInches - b.p.yMilliInches;
      const length = Math.hypot(dx, dy); const value = b.radius - a.radius;
      if (!length || Math.abs(value) > length) continue;
      const delta = Math.acos(Math.max(-1, Math.min(1, value / length)));
      const base = Math.atan2(dy, dx);
      angles.add(angleOf(base - delta)); angles.add(angleOf(base + delta));
    }
  }
  return [...angles].sort((a, b) => a - b);
}

export function resolveOfficialLogicalTerrainSightGeometryV1({ left, right, rectangles }) {
  if (!validFootprint(left) || !validFootprint(right) || !Array.isArray(rectangles)
    || rectangles.some(r => ![r?.minXMilliInches, r?.maxXMilliInches,
      r?.minYMilliInches, r?.maxYMilliInches].every(Number.isSafeInteger)
      || r.minXMilliInches >= r.maxXMilliInches || r.minYMilliInches >= r.maxYMilliInches)) {
    fail("LOGICAL_SIGHT_GEOMETRY_INPUT_INVALID");
  }
  const a = bounds(left); const b = bounds(right);
  // This enclosing box is only a safe rejection filter: every connecting
  // segment lies inside it. It is never substituted for terrain geometry.
  const corridor = { minXMilliInches: Math.min(a.minXMilliInches, b.minXMilliInches),
    maxXMilliInches: Math.max(a.maxXMilliInches, b.maxXMilliInches),
    minYMilliInches: Math.min(a.minYMilliInches, b.minYMilliInches),
    maxYMilliInches: Math.max(a.maxYMilliInches, b.maxYMilliInches) };
  const relevant = rectangles.filter(r => r.maxXMilliInches >= corridor.minXMilliInches
    && r.minXMilliInches <= corridor.maxXMilliInches
    && r.maxYMilliInches >= corridor.minYMilliInches
    && r.minYMilliInches <= corridor.maxYMilliInches);
  const evidence = { method: "analytic_dual_line_rectangle_union_partition_v1",
    rectangleCount: rectangles.length, corridorRectangleCount: relevant.length,
    commonWitnessRequired: true, terrainBoundingBoxSubstituted: false,
    sourcePixelInference: false, sizeClassificationApplied: false };
  if (relevant.some(r => overlapsBaseInterior(left, r) || overlapsBaseInterior(right, r))) {
    return { ...evidence, kind: "unknown_base_terrain_interior_overlap" };
  }
  const angles = angularPartition(left, right, relevant);
  let lineCellsChecked = 0; let numericalBoundary = false;
  for (let i = 0; i < angles.length; i += 1) {
    const end = angles[i + 1] ?? TAU;
    if (end <= angles[i]) continue;
    const theta = (angles[i] + end) / 2;
    const n = { x: Math.cos(theta), y: Math.sin(theta) };
    const d = { x: -n.y, y: n.x };
    const aProjection = project(left, n); const bProjection = project(right, n);
    const low = Math.max(aProjection[0], bProjection[0]);
    const high = Math.min(aProjection[1], bProjection[1]);
    if (high <= low) continue;
    if (high - low <= MARGIN) { numericalBoundary = true; continue; }
    const offsets = [...new Set([low, high, ...relevant.flatMap(r =>
      project(cornersAsFootprint(r), n)).filter(value => value > low && value < high)])]
      .sort((x, y) => x - y);
    for (let k = 1; k < offsets.length; k += 1) {
      if (offsets[k] - offsets[k - 1] <= MARGIN) { numericalBoundary = true; continue; }
      const offset = (offsets[k] + offsets[k - 1]) / 2;
      const leftChord = lineFootprint(left, n, d, offset);
      const rightChord = lineFootprint(right, n, d, offset);
      if (!leftChord || !rightChord) { numericalBoundary = true; continue; }
      if (!(leftChord[1] < rightChord[0] || rightChord[1] < leftChord[0])) {
        return { ...evidence, kind: "unknown_base_intersection", lineCellsChecked };
      }
      const span = leftChord[1] < rightChord[0]
        ? [leftChord[1], rightChord[0]] : [rightChord[1], leftChord[0]];
      lineCellsChecked += 1;
      const intersects = relevant.some(r => {
        const chord = lineRectangle(r, n, d, offset);
        return chord && chord[0] <= span[1] && chord[1] >= span[0];
      });
      if (!intersects) {
        const segment = span.map(t => point(n.x * offset + d.x * t, n.y * offset + d.y * t));
        return { ...evidence, kind: "clear", angularCellCount: angles.length,
          lineCellsChecked, commonSegment: segment };
      }
    }
  }
  return { ...evidence, kind: numericalBoundary ? "unknown_numerical_boundary" : "blocked",
    angularCellCount: angles.length, lineCellsChecked };
}
