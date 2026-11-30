import type { BattlefieldPointV1 } from "@/lib/level3/battlefield-presentation-v1";
import { measureBoardEdges } from "./battlefield-movement-measurement";

type Point = BattlefieldPointV1;
type Bounds = { minX: number; maxX: number; minY: number; maxY: number };
type Reach = { origin: Point; maximum: number };
export type LandingIssue = "board" | "range" | "entry_line";
export type PointerLanding = { raw: Point; landing: Point | null; issues: LandingIssue[] };

const point = (x: number, y: number): Point => ({ xMilliInches: x, yMilliInches: y });
const clamp = (value: number, lower: number, upper: number) => Math.min(upper, Math.max(lower, value));
const distance = (a: Point, b: Point) => Math.hypot(a.xMilliInches - b.xMilliInches, a.yMilliInches - b.yMilliInches);

export function baseCenterBounds(model: Parameters<typeof measureBoardEdges>[0],
  board: { widthMilliInches: number; heightMilliInches: number }): Bounds | null {
  const gaps = measureBoardEdges(model, point(0, 0), board.widthMilliInches, board.heightMilliInches);
  return gaps && {
    minX: Math.ceil(-gaps.left * 1000), maxX: Math.floor(gaps.right * 1000),
    minY: Math.ceil(-gaps.bottom * 1000), maxY: Math.floor(gaps.top * 1000),
  };
}

// Nearest centre in the intersection of the whole-base bounds and the remaining
// movement radius. For a straight-entry domain, also enforce the fixed axis.
// The signed preview still checks terrain, collision, and the complete formation.
export function constrainPointerLanding(raw: Point, bounds: Bounds, reach?: Reach,
  entryLine?: { axis: "x" | "y"; coordinate: number }): PointerLanding {
  const { xMilliInches: x, yMilliInches: y } = raw;
  const inside = (p: Point) => p.xMilliInches >= bounds.minX && p.xMilliInches <= bounds.maxX
    && p.yMilliInches >= bounds.minY && p.yMilliInches <= bounds.maxY;
  const inRange = (p: Point) => !reach || distance(p, reach.origin) <= reach.maximum;
  const alongLine = (p: Point) => !entryLine || (entryLine.axis === "x" ? p.xMilliInches : p.yMilliInches) === entryLine.coordinate;
  const issues: LandingIssue[] = [];
  if (!inside(raw)) issues.push("board");
  if (!inRange(raw)) issues.push("range");
  if (!alongLine(raw)) issues.push("entry_line");
  if (!issues.length) return { raw, landing: raw, issues };

  const { minX, maxX, minY, maxY } = {
    ...bounds,
    ...(entryLine?.axis === "x" ? {
      minX: Math.max(bounds.minX, entryLine.coordinate), maxX: Math.min(bounds.maxX, entryLine.coordinate),
    } : entryLine?.axis === "y" ? {
      minY: Math.max(bounds.minY, entryLine.coordinate), maxY: Math.min(bounds.maxY, entryLine.coordinate),
    } : {}),
  };
  if (minX > maxX || minY > maxY || (reach && reach.maximum < 0)) return { raw, landing: null, issues };

  const candidates: Point[] = [];
  const include = (p: Point) => {
    // Exact integer coordinates are sent to the authority. Consider either side
    // of a rounded intersection so the chosen point stays inside the radius.
    for (const px of [Math.floor(p.xMilliInches), Math.ceil(p.xMilliInches)]) {
      for (const py of [Math.floor(p.yMilliInches), Math.ceil(p.yMilliInches)]) {
        const candidate = point(px, py);
        if (inside(candidate) && alongLine(candidate) && inRange(candidate)) candidates.push(candidate);
      }
    }
  };
  include(point(clamp(x, minX, maxX), clamp(y, minY, maxY)));
  if (reach) {
    const { xMilliInches: ox, yMilliInches: oy } = reach.origin;
    const radius = reach.maximum;
    const scale = Math.min(1, radius / (distance(raw, reach.origin) || 1));
    include(point(ox + (x - ox) * scale, oy + (y - oy) * scale));
    for (const edgeX of [minX, maxX]) {
      const width = Math.abs(edgeX - ox);
      if (width > radius) continue;
      const span = Math.sqrt(Math.max(0, radius * radius - width * width));
      const lower = Math.max(minY, Math.ceil(oy - span));
      const upper = Math.min(maxY, Math.floor(oy + span));
      if (lower <= upper) include(point(edgeX, clamp(y, lower, upper)));
    }
    for (const edgeY of [minY, maxY]) {
      const height = Math.abs(edgeY - oy);
      if (height > radius) continue;
      const span = Math.sqrt(Math.max(0, radius * radius - height * height));
      const lower = Math.max(minX, Math.ceil(ox - span));
      const upper = Math.min(maxX, Math.floor(ox + span));
      if (lower <= upper) include(point(clamp(x, lower, upper), edgeY));
    }
  }
  candidates.sort((a, b) => distance(raw, a) - distance(raw, b));
  return { raw, landing: candidates[0] ?? null, issues };
}
