// Offline candidate measurement, not source-conflict arbitration in Rules.
// The caller supplies native body proposals, reviewed negative polygons and
// an asset-specific negative cue. No terrain classes, map names or missions
// are inferred here. Public source separation still rejects actual conflicts.
import assert from "node:assert/strict";

const xy = p => Array.isArray(p) ? p : [p.x, p.y];
function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = xy(ring[i]), [bx, by] = xy(ring[j]);
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}
const inPolygon = (x, y, rings) => inRing(x, y, rings[0])
  && !rings.slice(1).some(ring => inRing(x, y, ring));
function distanceToSegment(x, y, a, b) {
  const [ax, ay] = xy(a), [bx, by] = xy(b), dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

export function createNativePairedBoundaryProposalPredicateV1({ pixelRings,
  pixelSize, negativeNormalizedPolygons = [], negativeBoundaryPaddingNormalized = 0,
  negativePixelCue = () => false }) {
  const { width, height } = pixelSize;
  assert.ok(width > 0 && height > 0 && pixelRings.length > 0);
  assert.ok(Number.isFinite(negativeBoundaryPaddingNormalized)
    && negativeBoundaryPaddingNormalized >= 0);
  const boxes = negativeNormalizedPolygons.map(rings => {
    const xs = rings[0].map(p => xy(p)[0]), ys = rings[0].map(p => xy(p)[1]);
    const d = negativeBoundaryPaddingNormalized;
    return { rings, minX: Math.min(...xs) - d, maxX: Math.max(...xs) + d,
      minY: Math.min(...ys) - d, maxY: Math.max(...ys) + d };
  });
  return (hsv, r, g, b, x, y, texture) => {
    if (!inPolygon(x + 0.5, y + 0.5, pixelRings)
      || negativePixelCue(hsv, r, g, b, x, y, texture)) return false;
    const nx = (x + 0.5) / width * 1000, ny = (1 - (y + 0.5) / height) * 1000;
    for (const box of boxes) {
      if (nx < box.minX || nx > box.maxX || ny < box.minY || ny > box.maxY) continue;
      if (inPolygon(nx, ny, box.rings)) return false;
      if (box.rings.some(ring => ring.some((p, i) =>
        distanceToSegment(nx, ny, p, ring[(i + 1) % ring.length])
          <= negativeBoundaryPaddingNormalized))) return false;
    }
    return true;
  };
}
