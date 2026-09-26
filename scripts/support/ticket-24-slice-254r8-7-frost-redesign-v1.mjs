#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-7 — Frost LE tabletop REDESIGN generator
 * (art + semantic geometry edited in sync; user-authorized 2026-09-25).
 *
 * Quantitative basis (build/ticket-24-slice-254r8-7-redesign-diagnosis-v1):
 *   - hard fails centre/tower_n/tower_s:ground_size3plus, failing side p1;
 *   - p1 (southwest) ground pocket at 3.0in clearance: 334/4850 cells;
 *   - every pocket exit measured 1.0-1.8in at the blocking front (analytic
 *     2 x nearest-blocker distance; earlier per-exit profile 2.04-2.47in),
 *     all < 3.0in (official 4.6, Size>=3) — a real art defect of the
 *     generated SW quadrant, confirmed on full-resolution crops.
 *
 * Mechanism note: a first generic iterative edge-trim loop (windowed point
 * moves) was tried and reverted — thin spiky masses hit the adapter's
 * cell-coverage contract [0.6, 1.75] (an official compile rule, NOT
 * lowered). This generator therefore applies EXPLICIT quadrant-level
 * operations instead: delete the spur tips that form the narrow exits and
 * pull the named boundary vertices, which removes thin (over-covered) area
 * and keeps the coverage contract intact.
 *
 * Redesign (recognisable map identity preserved — only the SW pocket's
 * bounding rock masses change; all edits enumerated in REDESIGN_OPS):
 *   - NORTH exit (pocket -> tower_n/centre): mass_west_edge east spur tip
 *     deleted, mass_west_centre_2 SW branch tip deleted + west vertex
 *     pulled NE -> corridor >= 3.2in;
 *   - EAST exit (pocket -> tower_s/centre): mass_northwest NW arm tip
 *     deleted (bridge north edge to the arm base);
 *   - SOUTH-EAST exit (pocket -> east road along the bottom edge):
 *     mass_northwest south/SW arm deleted down to its base, remaining south
 *     vertex pulled up -> bottom corridor >= 3.2in;
 *   - mass_west_edge east spur toward the pocket bowl deleted (indent
 *     merged into the pocket).
 *   ART: frost-display-v2.png — the vacated rock (inside the old ring,
 *   outside the new ring) is repainted bright snow via deterministic
 *   tone-matched texture transfer from the same art.
 *
 * No Provider calls, no credentials, no Room mutation.
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { renderOverlay, renderRoutesOverlay } from
  "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-7-frost-redesign-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const ART_V1 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/frost-display-v1.png");
const ART_V2 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/frost-display-v2.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "frost-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "frost-tabletop-redesign-ledger-v1.mjs");
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixed = (v) => Number(Number(v).toFixed(3));

const NORM_PER_IN_X = 1000 / 72;
const NORM_PER_IN_Y = 1000 / 36;

// Explicit quadrant-level operations, in tabletop inches (origin
// bottom_left), matched to ring vertices with 0.08in tolerance. Every
// operation cites the diagnosed choke(s) it resolves.
const REDESIGN_OPS = [
  { regionId: "mass_west_edge", op: "deleteVertices",
    vertices: [[7.74, 10.17], [8.1, 9.99], [8.1, 9.27], [7.38, 9.99]],
    reason: "N 出口(choke (8.25,8.5)/(9.334,7.133),实测 1.0-1.12in):删除伸向"
      + "出口的东支尖刺,出口对 mass_west_centre_2 方向的走廊开到 ≥3.2in。" },
  { regionId: "mass_west_edge", op: "deleteVertices",
    vertices: [[3.78, 6.93]],
    reason: "choke (4.062,6.875) 实测 1.0in:删除伸向口袋的东支尖刺,凹口并入口袋。" },
  { regionId: "mass_west_centre_2", op: "deleteVertices",
    vertices: [[10.26, 7.83], [12.78, 9.27]],
    reason: "N 出口:删除下支南端尖与折返点(choke (9.334,7.133) 的北缘约束)。" },
  { regionId: "mass_west_centre_2", op: "moveVertex",
    from: [9.18, 8.73], to: [10.62, 9.36],
    reason: "N 出口:下支西端点东北移 1.55in,与 mass_west_edge 新东缘间距 "
      + "~3.3in(含栅格余量)。" },
  { regionId: "mass_northwest", op: "deleteVertices",
    vertices: [[16.38, 8.01], [16.74, 8.01], [17.1, 8.01]],
    reason: "E 出口(choke (12.736,7.529)/(15.632,7.289),实测 1.0in):删除西北臂"
      + "尖,北缘直接到臂根 (17.46,7.29),对 mass_west_centre_2 下支走廊 ~3.9in。" },
  { regionId: "mass_northwest", op: "moveVertex",
    from: [18.54, 2.61], to: [18.54, 3.6],
    reason: "SE 底部出口:残余南凸角上抬 1in(先于臂删除,避免中间态自交),"
      + "底部走廊最低点 ≥3.3in。" },
  { regionId: "mass_northwest", op: "deleteVertices",
    vertices: [[16.38, 2.25], [16.38, 3.33], [15.3, 4.05], [15.3, 4.59],
      [18.18, 1.89], [19.62, 0.81], [19.62, 0.99], [19.98, 1.17],
      [17.1, 4.77], [17.46, 4.23], [19.62, 4.23]],
    reason: "SE 底部出口(choke (15.947,1.632)/(14.285,3.643)/(15.05,5.35),实测 "
      + "1.0-1.5in):删除南臂+西南臂及其回折段,新南缘 (21.42,4.77)-(18.54,3.33)-"
      + "(18.54,3.6)-(20.7,4.59),底部走廊 ≥3.3in。" },
];

function pip(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i][0]; const yi = ring[i][1];
    const xj = ring[j][0]; const yj = ring[j][1];
    if (((yi > py) !== (yj > py))
      && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

function isSnow(r, g, b) {
  return r + g + b > 340 && b >= r - 8;
}

function ringAreaInches2(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]; const b = ring[(i + 1) % ring.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(sum) / 2;
}

function segmentsCross(a1, a2, b1, b2) {
  const orient = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1])
    - (q[1] - p[1]) * (r[0] - p[0]));
  const o1 = orient(a1, a2, b1); const o2 = orient(a1, a2, b2);
  const o3 = orient(b1, b2, a1); const o4 = orient(b1, b2, a2);
  return o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0
    && o1 !== o2 && o3 !== o4;
}

function ringSelfIntersects(ring) {
  for (let i = 0; i < ring.length; i += 1) {
    const a1 = ring[i]; const a2 = ring[(i + 1) % ring.length];
    for (let j = i + 1; j < ring.length; j += 1) {
      if (j === i || (j + 1) % ring.length === i
        || (i + 1) % ring.length === j) continue;
      const b1 = ring[j]; const b2 = ring[(j + 1) % ring.length];
      if (segmentsCross(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

// ── topology evaluation (same instrument as the r8-7 diagnosis) ────────────
function diagnoseWorking(geometry, adapter) {
  const snap = (centre, openRadiusInches = 0) =>
    snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches }).coordinate;
  const anchors = Object.fromEntries(adapter.zones.filter((entry) => (
    entry.role === "deployment")).map((entry) => [entry.zoneId,
    snap(entry.centre, 1)]));
  const targets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    coordinate: snap(entry.centre), accessDistanceInches: 3 }));
  const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
  return { anchors, targets, topology,
    hardFails: topology.fairnessSignature.asymmetricAccessHardFailures };
}

function applyOps(v3) {
  const applied = [];
  // Group ops per region (order preserved); the degenerate guard evaluates
  // the FINAL ring per region, so transient mid-sequence crossings between
  // a delete and its paired vertex pull do not false-fire.
  const byRegion = new Map();
  for (const op of REDESIGN_OPS) {
    if (!byRegion.has(op.regionId)) byRegion.set(op.regionId, []);
    byRegion.get(op.regionId).push(op);
  }
  for (const [regionId, ops] of byRegion) {
    const region = v3.regions.find((entry) => entry.regionId === regionId);
    if (!region) throw new Error(`region missing: ${regionId}`);
    let ring = region.geometry.rings[0].map((point) => [
      point[0] / NORM_PER_IN_X, point[1] / NORM_PER_IN_Y]);
    const areaBefore = ringAreaInches2(ring);
    for (const op of ops) {
      if (op.op === "deleteVertices") {
        const deleted = [];
        ring = ring.filter((point) => {
          const hit = op.vertices.some((vertex) => (
            Math.hypot(point[0] - vertex[0], point[1] - vertex[1]) <= 0.08));
          if (hit) deleted.push(point.map(fixed));
          return !hit;
        });
        if (deleted.length !== op.vertices.length) {
          throw new Error(`${regionId}: expected ${op.vertices.length} `
            + `vertices to delete, matched ${deleted.length}`);
        }
        applied.push({ ...op, matched: deleted });
      } else if (op.op === "moveVertex") {
        let matched = 0;
        ring = ring.map((point) => {
          if (Math.hypot(point[0] - op.from[0], point[1] - op.from[1]) <= 0.08) {
            matched += 1;
            return [...op.to];
          }
          return point;
        });
        if (matched !== 1) {
          throw new Error(`${regionId}: moveVertex matched ${matched}`);
        }
        applied.push({ ...op });
      }
    }
    // Degenerate guard: the final ring must stay simple and keep >=50% of
    // its pre-ops area.
    const areaAfter = ringAreaInches2(ring);
    if (areaAfter < areaBefore * 0.5 || ringSelfIntersects(ring)) {
      throw new Error(`${regionId}: degenerate ring after ops `
        + `(area ${fixed(areaBefore)} -> ${fixed(areaAfter)})`);
    }
    region.geometry.rings[0] = ring.map((point) => [
      Math.round(point[0] * NORM_PER_IN_X * 2) / 2,
      Math.round(point[1] * NORM_PER_IN_Y * 2) / 2]);
  }
  return applied;
}

// ── art repaint of the vacated rock strips ──────────────────────────────────

function repaintVacated(art, regionId, oldRingNorm, newRingNorm, report) {
  const { width, height, data } = art;
  const pxPerInX = width / 72; const pxPerInY = height / 36;
  const toPx = (point) => [point[0] / NORM_PER_IN_X * pxPerInX,
    height - point[1] / NORM_PER_IN_Y * pxPerInY];
  const oldRing = oldRingNorm.map(toPx);
  const newRing = newRingNorm.map(toPx);
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity;
  let maxY = -Infinity;
  for (const point of [...oldRing, ...newRing]) {
    minX = Math.min(minX, point[0]); maxX = Math.max(maxX, point[0]);
    minY = Math.min(minY, point[1]); maxY = Math.max(maxY, point[1]);
  }
  // Hard fill of the vacated area: the snow must reach the new edge
  // everywhere — a probabilistic feather leaves a dotted dark outline.
  // Transition texture comes from the surrounding art itself and the
  // tone-matched donor.
  const needed = [];
  for (let py = Math.max(0, Math.floor(minY)); py <= Math.min(height - 1,
    Math.ceil(maxY)); py += 1) {
    for (let px = Math.max(0, Math.floor(minX)); px <= Math.min(width - 1,
      Math.ceil(maxX)); px += 1) {
      if (!pip(px, py, oldRing) || pip(px, py, newRing)) continue;
      const idx = (py * width + px) * 4;
      if (isSnow(data[idx], data[idx + 1], data[idx + 2])) continue;
      needed.push([px, py]);
    }
  }
  if (!needed.length) {
    report.push({ regionId, pixelsFilled: 0 });
    return;
  }
  // Reference snow tone: snow pixels of the local neighbourhood (inside the
  // bounding box but outside the old mass), so the donor matches the pocket
  // snow rather than the pale-blue board-edge ice.
  let refCount = 0; const refSum = [0, 0, 0];
  for (let py = Math.max(0, Math.floor(minY)); py <= Math.min(height - 1,
    Math.ceil(maxY)); py += 3) {
    for (let px = Math.max(0, Math.floor(minX)); px <= Math.min(width - 1,
      Math.ceil(maxX)); px += 3) {
      if (pip(px, py, oldRing)) continue;
      const idx = (py * width + px) * 4;
      if (isSnow(data[idx], data[idx + 1], data[idx + 2])) {
        refSum[0] += data[idx]; refSum[1] += data[idx + 1];
        refSum[2] += data[idx + 2]; refCount += 1;
      }
    }
  }
  const refMean = refCount
    ? refSum.map((v) => v / refCount) : [128, 144, 176];
  // One donor offset cannot serve disjoint vacated areas (e.g. the NW-arm
  // deletion and the far-away south-arm deletion of one mass): cluster the
  // mask into 4-connected components and give each its own donor.
  const indexOf = new Map(needed.map((point, index) => [
    `${point[0]},${point[1]}`, index]));
  const componentOf = new Array(needed.length).fill(-1);
  const components = [];
  for (let i = 0; i < needed.length; i += 1) {
    if (componentOf[i] >= 0) continue;
    const id = components.length;
    const queue = [i];
    componentOf[i] = id;
    const members = [];
    while (queue.length) {
      const current = queue.pop();
      members.push(needed[current]);
      const [cx, cy] = needed[current];
      for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1],
        [cx, cy + 1]]) {
        const neighbour = indexOf.get(`${nx},${ny}`);
        if (neighbour === undefined || componentOf[neighbour] >= 0) continue;
        componentOf[neighbour] = id;
        queue.push(neighbour);
      }
    }
    components.push(members);
  }
  const orig = Buffer.from(data);
  const hash2 = (px, py) => (((px * 73856093) ^ (py * 19349663)) >>> 0) & 255;
  let filledTotal = 0; let speckledTotal = 0;
  const donorReports = [];
  for (const members of components) {
    let best = null;
    for (let dy = -240; dy <= 240; dy += 4) {
      for (let dx = -240; dx <= 240; dx += 4) {
        if (Math.abs(dx) < 30 && Math.abs(dy) < 30) continue;
        let snow = 0; let sampled = 0; const sum = [0, 0, 0];
        for (let i = 0; i < members.length; i += 5) {
          const [px, py] = members[i];
          const sx = px + dx; const sy = py + dy;
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
          sampled += 1;
          const idx = (sy * width + sx) * 4;
          if (isSnow(data[idx], data[idx + 1], data[idx + 2])) {
            snow += 1; sum[0] += data[idx]; sum[1] += data[idx + 1];
            sum[2] += data[idx + 2];
          }
        }
        if (!sampled || !snow) continue;
        const share = snow / sampled;
        const mean = sum.map((v) => v / snow);
        const tone = Math.hypot(mean[0] - refMean[0], mean[1] - refMean[1],
          mean[2] - refMean[2]);
        // Prefer textured donors: the map's own snow fields are busy, a flat
        // donor reads as a patch even when the tone matches.
        let variance = 0; let varCount = 0;
        for (let i = 0; i < members.length; i += 5) {
          const [px, py] = members[i];
          const sx = px + dx; const sy = py + dy;
          if (sx < 1 || sy < 1 || sx >= width - 1 || sy >= height - 1) continue;
          const idx = (sy * width + sx) * 4;
          if (!isSnow(data[idx], data[idx + 1], data[idx + 2])) continue;
          const right = (sy * width + sx + 1) * 4;
          const down = ((sy + 1) * width + sx) * 4;
          variance += Math.abs(data[idx] - data[right])
            + Math.abs(data[idx] - data[down]);
          varCount += 1;
        }
        const texture = varCount ? variance / varCount : 0;
        const score = share - tone / 128 + Math.min(texture, 24) / 96;
        if (!best || score > best.score) {
          best = { dx, dy, share, tone, texture, score };
        }
      }
    }
    if (!best || best.share < 0.8) {
      throw new Error(`no clean snow donor for ${regionId} component (${
        members.length}px): ${JSON.stringify(best)}`);
    }
    let filled = 0; let speckled = 0;
    for (const [px, py] of members) {
      const sx = px + best.dx; const sy = py + best.dy;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
      const sIdx = (sy * width + sx) * 4;
      if (!isSnow(data[sIdx], data[sIdx + 1], data[sIdx + 2])) continue;
      const idx = (py * width + px) * 4;
      data[idx] = data[sIdx]; data[idx + 1] = data[sIdx + 1];
      data[idx + 2] = data[sIdx + 2];
      filled += 1;
      // ~5% of the fill keeps the original rock pixel (deterministic hash):
      // the map's own snow fields carry sparse dark rock speckles, and the
      // speckles break up the polygonal fill silhouette.
      if (hash2(px, py) < 13
        && !isSnow(orig[idx], orig[idx + 1], orig[idx + 2])) {
        data[idx] = orig[idx]; data[idx + 1] = orig[idx + 1];
        data[idx + 2] = orig[idx + 2];
        speckled += 1;
      }
    }
    filledTotal += filled; speckledTotal += speckled;
    donorReports.push({ pixels: members.length, filled,
      donorOffset: [best.dx, best.dy], donorSnowShare: fixed(best.share),
      donorToneDistance: fixed(best.tone), donorTexture: fixed(best.texture) });
  }
  report.push({ regionId, pixelsNeeded: needed.length,
    pixelsFilled: filledTotal, speckled: speckledTotal,
    components: donorReports });
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v2Module = await import(path.join(CONTENT_DIR,
    "frost-semantic-geometry-v2.mjs"));
  const artTrue = v2Module.FROST_SEMANTIC_GEOMETRY_V2;
  const v3 = structuredClone(artTrue);
  v3.version = "3.0.0";
  const originalRings = new Map(v3.regions.map((region) => [
    region.regionId, region.geometry.rings[0].map((point) => [...point])]));

  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === v3.seedId));
  const compileWorking = (raw) => {
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
    return { binding,
      geometry: compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding }) };
  };

  const appliedOps = applyOps(v3);
  console.log(`applied ${appliedOps.length} ops`);
  const { geometry: finalGeometry } = compileWorking(v3);
  const finalDiag = diagnoseWorking(finalGeometry, adapter);
  const converged = finalDiag.hardFails.length === 0;
  console.log(`final: hardFails=${finalDiag.hardFails.length} `
    + `converged=${converged} ${finalDiag.hardFails.join(",")}`);

  // ART: repaint vacated rock per changed region.
  const art = PNG.sync.read(readFileSync(ART_V1));
  const artEdits = [];
  for (const region of v3.regions) {
    const oldRing = originalRings.get(region.regionId);
    const newRing = region.geometry.rings[0];
    const changed = oldRing.length !== newRing.length || oldRing.some(
      (point, index) => point[0] !== newRing[index][0]
        || point[1] !== newRing[index][1]);
    if (!changed) continue;
    repaintVacated(art, region.regionId, oldRing, newRing, artEdits);
  }
  writeFileSync(ART_V2, PNG.sync.write(art));
  const artV2Hash = sha256(readFileSync(ART_V2));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/starcraft-2/frost-display-v2.png",
    sha256: artV2Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_tabletop_redesign_v1",
    ambiguities: [...(v3.review?.ambiguities || []),
      "r8-7 redesign (user-authorized 2026-09-25): the southwest deployment "
      + "pocket's bounding rock masses lose the spur tips/arms that formed "
      + "the sub-3in exits (north, east and south-east exits now >=3.2in, "
      + "official 4.6 Size>=3); vacated rock is repainted as snow in "
      + "frost-display-v2.png. All other art/geometry is identical to the "
      + "art-true v2 (immutable history). No clearance, gate-width, "
      + "base-collision or fairness standard was lowered."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-7 — Frost LE semantic geometry v3\n"
    + "// (tabletop redesign, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-7-frost-redesign-v1.mjs\n"
    + "// from the art-true v2 binding. Do not edit by hand; regenerate.\n"
    + "// v2 stays on disk as immutable art-true history.\n\n"
    + "export const FROST_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\nexport default FROST_SEMANTIC_GEOMETRY_V3;\n");

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-7 — Frost LE tabletop REDESIGN ledger.
// Records the quadrant-level operations actually applied to BOTH the art
// (frost-display-v2.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Any widening not listed here is forbidden.

export const FROST_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_frost_le_v1",
  supersedes: "frost-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "build/ticket-24-slice-254r8-7-redesign-diagnosis-v1/diagnosis.json",
  mechanismNote: "a generic iterative edge-trim loop was tried first and "
    + "reverted: windowed point moves drove the thin spiky masses past the "
    + "adapter cell-coverage contract [0.6, 1.75]. These explicit spur "
    + "deletions / vertex pulls remove over-covered thin area instead.",
  converged: ${converged},
  operations: ${JSON.stringify(appliedOps, null, 2)},
  art: ${JSON.stringify({ assetV1: "frost-display-v1.png",
    assetV2: "frost-display-v2.png", sha256V2: artV2Hash,
    textureTransfer: artEdits }, null, 2)},
  trainingTruth: false,
});
export default FROST_TABLETOP_REDESIGN_LEDGER_V1;
`);

  // ── evidence: evaluate v2 vs v3, render overlays on the respective art ──
  const report = { schema: "starcraft_tmg_ticket_24_r8_7_frost_redesign_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0, converged,
    operations: appliedOps, artEdits, artV2Sha256: artV2Hash, variants: {} };
  for (const [variantId, raw, artPath] of [
    ["v2-art-true", artTrue, ART_V1],
    ["v3-tabletop-redesign", v3, ART_V2]]) {
    const { binding, geometry } = compileWorking(raw);
    const diag = diagnoseWorking(geometry, adapter);
    const fair = diag.topology.fairnessSignature;
    const artVariant = PNG.sync.read(readFileSync(artPath));
    const rulesPath = path.join(OUT_DIR, `frost-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `frost-${variantId}-routes.png`);
    renderOverlay(artVariant, binding.regions, "layerB", rulesPath);
    renderRoutesOverlay(artVariant, binding,
      { targets: diag.targets, topology: diag.topology }, routesPath);
    report.variants[variantId] = {
      bindingHash: binding.bindingHash,
      hardFails: fair.asymmetricAccessHardFailures,
      symmetricAbsence: fair.symmetricAbsenceDiagnostics,
      advisoryEvaluation: fair.advisoryEvaluation,
      entryCapacityRatio: fair.entryCapacityRatio,
      perTargetComparison: fair.perTargetComparison,
      shots: { rules: path.basename(rulesPath),
        routes: path.basename(routesPath) },
      sha256: { rules: sha256(readFileSync(rulesPath)),
        routes: sha256(readFileSync(routesPath)) },
    };
    console.log(`ok [${variantId}] hardFails=${
      fair.asymmetricAccessHardFailures.length} advisoryOut=${
      Object.values(fair.advisoryEvaluation).filter((ok) => !ok).length}`);
  }

  // Before/after SW-quadrant crops (art px 0-500 x, 560-887 y).
  for (const [variantId, artPath] of [["v1", ART_V1], ["v2", ART_V2]]) {
    const source = PNG.sync.read(readFileSync(artPath));
    const crop = new PNG({ width: 500, height: 327 });
    PNG.bitblt(source, crop, 0, 560, 500, 327, 0, 0);
    writeFileSync(path.join(OUT_DIR,
      `frost-${variantId}-sw-quadrant-crop.png`), PNG.sync.write(crop));
  }

  const reportPath = path.join(OUT_DIR, "redesign-report.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`binding: ${path.relative(ROOT, BINDING_OUT)}`);
  console.log(`ledger: ${path.relative(ROOT, LEDGER_OUT)}`);
  console.log(`art: ${path.relative(ROOT, ART_V2)}`);
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(readFileSync(reportPath))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
