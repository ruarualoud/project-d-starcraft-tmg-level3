import {
  projectModelBaseOutlineV1,
  projectRotatedBaseBoundsV1,
  usesBattlefieldBaseOutlineV1,
  type BattlefieldModelV1,
  type BattlefieldPointV1,
} from "@/lib/level3/battlefield-presentation-v1";

type Point = BattlefieldPointV1;
type ModelFootprint = Pick<BattlefieldModelV1, "xMilliInches" | "yMilliInches" | "baseShape"
  | "baseWidthMilliInches" | "baseDepthMilliInches" | "baseRotationDegrees" | "localVerticesMilliInches">;

export function measureBoardEdges(model: ModelFootprint, at: Point, width: number, height: number) {
  if (!model.baseShape || !model.baseWidthMilliInches || !model.baseDepthMilliInches) return null;
  const bounds = projectRotatedBaseBoundsV1({ ...model, ...at, baseShape: model.baseShape,
    baseWidthMilliInches: model.baseWidthMilliInches, baseDepthMilliInches: model.baseDepthMilliInches });
  return bounds ? {
    left: bounds.minXMilliInches / 1000, right: (width - bounds.maxXMilliInches) / 1000,
    bottom: bounds.minYMilliInches / 1000, top: (height - bounds.maxYMilliInches) / 1000,
  } : null;
}
type Footprint = { center: Point; radius: number | null; outline: readonly Point[] };

const distance = (a: Point, b: Point) => Math.hypot(a.xMilliInches - b.xMilliInches, a.yMilliInches - b.yMilliInches);
const point = (x: number, y: number): Point => ({ xMilliInches: x, yMilliInches: y });

function footprint(model: ModelFootprint): Footprint | null {
  const width = model.baseWidthMilliInches;
  const depth = model.baseDepthMilliInches;
  if (!model.baseShape || !width || !depth) return null;
  const center = point(model.xMilliInches, model.yMilliInches);
  if (model.baseShape === "round" && width === depth) return { center, radius: width / 2, outline: [] };
  if (usesBattlefieldBaseOutlineV1(model.baseShape)) {
    const outline = projectModelBaseOutlineV1(model);
    return outline?.length ? { center, radius: null, outline } : null;
  }
  const local = model.baseShape === "rectangle"
    ? [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    : Array.from({ length: 48 }, (_, index) => {
      const angle = index * Math.PI / 24;
      return [Math.cos(angle), Math.sin(angle)];
    });
  const turn = model.baseRotationDegrees * Math.PI / 180;
  const outline = local.map(([x, y]) => point(
    center.xMilliInches + x * width / 2 * Math.cos(turn) - y * depth / 2 * Math.sin(turn),
    center.yMilliInches + x * width / 2 * Math.sin(turn) + y * depth / 2 * Math.cos(turn),
  ));
  return { center, radius: null, outline };
}

function closestOnSegment(p: Point, a: Point, b: Point): Point {
  const x = b.xMilliInches - a.xMilliInches;
  const y = b.yMilliInches - a.yMilliInches;
  const extent = x * x + y * y;
  if (!extent) return a;
  const fraction = Math.max(0, Math.min(1,
    ((p.xMilliInches - a.xMilliInches) * x + (p.yMilliInches - a.yMilliInches) * y) / extent));
  return point(a.xMilliInches + x * fraction, a.yMilliInches + y * fraction);
}

function contains(outline: readonly Point[], p: Point) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i];
    const b = outline[j];
    if ((a.yMilliInches > p.yMilliInches) !== (b.yMilliInches > p.yMilliInches)
      && p.xMilliInches < a.xMilliInches + (b.xMilliInches - a.xMilliInches)
        * (p.yMilliInches - a.yMilliInches) / (b.yMilliInches - a.yMilliInches)) inside = !inside;
  }
  return inside;
}

function crossing(a: Point, b: Point, c: Point, d: Point) {
  const x1 = b.xMilliInches - a.xMilliInches;
  const y1 = b.yMilliInches - a.yMilliInches;
  const x2 = d.xMilliInches - c.xMilliInches;
  const y2 = d.yMilliInches - c.yMilliInches;
  const cross = x1 * y2 - y1 * x2;
  if (Math.abs(cross) < 1e-6) return false;
  const x = c.xMilliInches - a.xMilliInches;
  const y = c.yMilliInches - a.yMilliInches;
  const t = (x * y2 - y * x2) / cross;
  const u = (x * y1 - y * x1) / cross;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

function gap(a: Footprint, b: Footprint) {
  if (a.radius !== null && b.radius !== null) {
    return Math.max(0, distance(a.center, b.center) - a.radius - b.radius);
  }
  if (a.radius !== null || b.radius !== null) {
    const circle = a.radius !== null ? a : b;
    const poly = a.radius !== null ? b : a;
    if (contains(poly.outline, circle.center)) return 0;
    const near = Math.min(...poly.outline.map((p, i) => distance(circle.center,
      closestOnSegment(circle.center, p, poly.outline[(i + 1) % poly.outline.length]))));
    return Math.max(0, near - (circle.radius ?? 0));
  }
  if (contains(a.outline, b.outline[0]) || contains(b.outline, a.outline[0])) return 0;
  let best = Infinity;
  for (let i = 0; i < a.outline.length; i++) {
    const p = a.outline[i];
    const q = a.outline[(i + 1) % a.outline.length];
    for (let j = 0; j < b.outline.length; j++) {
      const x = b.outline[j];
      const y = b.outline[(j + 1) % b.outline.length];
      if (crossing(p, q, x, y)) return 0;
      best = Math.min(best, distance(p, closestOnSegment(p, x, y)), distance(x, closestOnSegment(x, p, q)));
    }
  }
  return best;
}

export function measureBattlefieldDistance(source: ModelFootprint, target: ModelFootprint, at: Point) {
  const a = footprint({ ...source, ...at });
  const b = footprint(target);
  return a && b ? gap(a, b) / 1000 : null;
}

export function movementPathInches(start: Point, path: readonly Point[]) {
  return path.reduce((length, p, index) => length + distance(index ? path[index - 1] : start, p), 0) / 1000;
}
