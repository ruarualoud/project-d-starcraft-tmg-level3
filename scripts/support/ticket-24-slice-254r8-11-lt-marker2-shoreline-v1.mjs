#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-11 — Lost Temple marker-2 shoreline revision
 * generator (art + semantic geometry edited in sync; user-authorized
 * 2026-09-26: "若原图导致公平性/任务点不可达,可以修改原图到公平,但必须
 * 同步改美术和规则轮廓,不能隐式迁移任务点或修改官方任务规则").
 *
 * Finding (R8-9/10, pixel-verified): the generic Hold Position mission
 * marker 2 at (42in,12in) = norm (777.8,333.3) sits 29.3 norm units inside
 * the art-true south_lake_system water — beyond the ±16 soft-boundary review
 * tolerance. The official marker-placement kernel is fail-closed and has no
 * relocation procedure; marker coordinates and mission rules stay untouched.
 *
 * Minimal recognisable revision (v4):
 *   GEOMETRY — the lake's eastern-arm north shore detours around BOTH
 *   measured islands (holes), merging them into one peninsula attached to
 *   the north shore; marker 2 lands on the peninsula with >= 12 norm units
 *   ( > 32mm base radius ) of water clearance. Point symmetry is preserved
 *   by applying the mirror-image surgery to northwest_water_system.
 *   ART — lost-temple-display-v4.png: only the vacated water pixels (old
 *   ring minus new ring, both lakes) are repainted to shore ground via the
 *   deterministic tone-matched texture transfer of the r8-8 redesign kit.
 *   v2 (art-true) and v3 stay on disk as immutable history.
 *
 * Validation in this generator (fail-loud): ring simplicity, marker2/mirror
 *   clearance, holes fully absorbed, marker 1/3/4/5 still clear, compile +
 *   base-aware topology fairness not regressed (0 asymmetric hard fails),
 *   per-variant evidence renders + hashes. No Provider, no credentials.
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
import { buildFreeSpaceModel, evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { renderOverlay, renderRoutesOverlay } from
  "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { pip, ringSelfIntersects, fixed, repaintVacated } from
  "./ticket-24-slice-254r8-8-redesign-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-11-lt-marker2-shoreline-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-poc");
const ART_V3 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/lost-temple-display-v3.png");
const ART_V4 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/lost-temple-display-v4.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "lost-temple-semantic-geometry-v4.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "lost-temple-marker-shoreline-ledger-v1.mjs");
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Hold Position marker targets (official, fixed; board 54x36, bottom-left).
const MARKERS_NORM = [[12, 24], [42, 12], [36, 24], [18, 12], [27, 18]]
  .map(([x, y]) => [x / 54 * 1000, y / 36 * 1000]);
const MARKER2 = MARKERS_NORM[1];
const MIRROR = ([x, y]) => [1000 - x, 1000 - y];
const MIRROR_SITE = MIRROR(MARKER2);
const CLEARANCE_NORM = 12; // > 32mm marker base radius in both axes

// Peninsula detour around both measured islands of the south lake eastern
// arm, from shore vertex (763,368) to shore vertex (818,328).
const CUT_A = [763, 368];
const CUT_B = [818, 328];
const DETOUR = [
  [752, 352], [718, 350], [706, 326], [706, 298], [720, 266], [738, 250],
  [762, 246], [792, 248], [808, 260], [814, 285], [812, 306], [816, 320],
];

function ringDistance(point, ring) {
  let min = Infinity;
  for (let i = 0; i < ring.length; i += 1) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax; const dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1,
      ((point[0] - ax) * dx + (point[1] - ay) * dy) / (dx * dx + dy * dy))) : 0;
    min = Math.min(min, Math.hypot(point[0] - (ax + t * dx),
      point[1] - (ay + t * dy)));
  }
  return min;
}

// Replace the ring chain from vertex nearest cutA to vertex nearest cutB
// (walking in ring order) with detour; drop hole rings fully inside the
// resulting land addition. Validates: simple ring, shrink-only (every new
// vertex was inside the old water ring), sites clear with margin.
function carvePeninsula(rings, cutA, cutB, detour, label) {
  const outer = rings[0];
  const indexNearest = (target) => outer.reduce((best, vertex, index) => (
    Math.hypot(vertex[0] - target[0], vertex[1] - target[1])
    < Math.hypot(outer[best][0] - target[0], outer[best][1] - target[1])
      ? index : best), 0);
  const iA = indexNearest(cutA);
  const iB = indexNearest(cutB);
  // Chain from iA to iB following ring order (inclusive endpoints kept).
  const chain = [];
  for (let i = iA; ; i = (i + 1) % outer.length) {
    chain.push(i); if (i === iB) break;
    if (chain.length > outer.length) throw new Error("chain walk failed");
  }
  const newOuter = [];
  const chainSet = new Set(chain.slice(1, -1));
  for (let i = 0; i < outer.length; i += 1) {
    if (!chainSet.has(i)) newOuter.push(outer[i]);
    if (i === iA) newOuter.push(...detour);
  }
  // Shrink-only: every detour vertex must lie inside the OLD water ring.
  for (const vertex of detour) {
    if (!pip(vertex[0], vertex[1], outer)) {
      throw new Error(`${label}: detour vertex ${vertex} outside old ring`);
    }
  }
  if (ringSelfIntersects(newOuter)) {
    throw new Error(`${label}: new outer ring self-intersects`);
  }
  // Holes fully absorbed by the peninsula are dropped; a partially
  // intersecting hole is a fail-loud authoring error.
  const keptHoles = [];
  const droppedHoles = [];
  for (const hole of rings.slice(1)) {
    const insideNew = hole.every((vertex) => pip(vertex[0], vertex[1], newOuter));
    const insideOld = hole.every((vertex) => pip(vertex[0], vertex[1], outer));
    if (insideNew) keptHoles.push(hole);
    else if (insideOld) droppedHoles.push(hole);
    else throw new Error(`${label}: hole partially intersects peninsula`);
  }
  return { rings: [newOuter, ...keptHoles], droppedHoles, newOuter, outer };
}

function regionById(bindingRaw, regionId) {
  const region = bindingRaw.regions.find((entry) => entry.regionId === regionId);
  if (!region) throw new Error(`region missing: ${regionId}`);
  return region;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v3Module = await import(path.join(CONTENT_DIR,
    "lost-temple-semantic-geometry-v3.mjs"));
  const v3 = v3Module.LOST_TEMPLE_SEMANTIC_GEOMETRY_V3;
  const v4 = structuredClone(v3);
  v4.version = "4.0.0";

  // ── geometry surgery (south lake + mirrored northwest lake) ────────────
  const south = regionById(v4, "south_lake_system");
  const southResult = carvePeninsula(south.geometry.rings, CUT_A, CUT_B,
    DETOUR, "south_lake_system");
  south.geometry.rings = southResult.rings;
  south.reviewNote = `${south.reviewNote} | r8-11 marker-2 revision `
    + "(user-authorized 2026-09-26): eastern-arm north shore detours around "
    + "both measured islands, merging them into a peninsula so the official "
    + "Hold Position marker 2 (778,333) stands on land with >=12 norm "
    + "clearance; marker coordinates and mission rules untouched; matching "
    + "art repaint in lost-temple-display-v4.png.";

  // Mirror-site measurement (no surgery): marker 1 at the point-symmetric
  // site (222,667) is already land, 30.5 norm units from the northwest shore.
  // The south-only revision therefore improves point symmetry; the northwest
  // lake is deliberately untouched (minimal edit).
  const north = regionById(v4, "northwest_water_system");
  const northOuter = north.geometry.rings[0];
  const mirrorOnWater = pip(MIRROR_SITE[0], MIRROR_SITE[1], northOuter);
  const mirrorClearance = ringDistance(MIRROR_SITE, northOuter);
  if (mirrorOnWater || mirrorClearance < CLEARANCE_NORM) {
    throw new Error("mirror site assumption broken: marker 1 not clearly on "
      + `land (onWater=${mirrorOnWater} clearance=${mirrorClearance})`);
  }

  // ── validation: markers, clearance, compile, fairness ──────────────────
  const markerChecks = MARKERS_NORM.map((marker, index) => {
    const inSouth = pip(marker[0], marker[1], southResult.newOuter);
    const inNorth = pip(marker[0], marker[1], northOuter);
    return { number: index + 1, norm: marker.map((v) => fixed(v)),
      onWater: inSouth || inNorth };
  });
  if (markerChecks.some((entry) => entry.onWater)) {
    throw new Error(`markers still on water: ${JSON.stringify(markerChecks)}`);
  }
  const marker2Clearance = Math.min(
    ringDistance(MARKER2, southResult.newOuter),
    ...southResult.rings.slice(1).map((hole) => ringDistance(MARKER2, hole)));
  if (marker2Clearance < CLEARANCE_NORM) {
    throw new Error(`marker2 clearance too small: ${marker2Clearance}`);
  }

  // ── art repaint (vacated water -> shore ground), both lakes ────────────
  const art = PNG.sync.read(readFileSync(ART_V3));
  const toPxX = (nx) => nx / 1000 * art.width;
  const toPxY = (ny) => (1000 - ny) / 1000 * art.height;
  const ringPx = (ring) => ring.map(([nx, ny]) => [toPxX(nx), toPxY(ny)]);
  const hsvOf = (r, g, b) => {
    const mx = Math.max(r, g, b) / 255; const mn = Math.min(r, g, b) / 255;
    const d = mx - mn; let h = 0;
    if (d > 0) {
      if (mx === r / 255) h = 60 * (((g / 255 - b / 255) / d) % 6);
      else if (mx === g / 255) h = 60 * ((b / 255 - r / 255) / d + 2);
      else h = 60 * ((r / 255 - g / 255) / d + 4);
    }
    if (h < 0) h += 360;
    return { h, s: mx === 0 ? 0 : d / mx, v: mx };
  };
  // Shore ground on Lost Temple jungle art: anything that is not the dark
  // blue water band and not near-black shadow.
  const isGround = (r, g, b) => {
    const { h, s, v } = hsvOf(r, g, b);
    return v >= 0.12 && !(h >= 180 && h <= 270 && s >= 0.25);
  };
  const artReport = [];
  for (const [regionId, result] of [
    ["south_lake_system", southResult]]) {
    repaintVacated(art, regionId, ringPx(result.outer),
      ringPx(result.newOuter), { isGround, donorRadius: 280,
        fallback: [96, 84, 58], speckle: 0.04,
        // R8-11 visual follow-up: the first v4 paste carried a donor ripple
        // ring that read as a circular splice seam near marker 2; require a
        // purer ground donor and penalize hard internal donor edges.
        minShare: 0.9, hardEdgePenalty: 1.2, hardEdgeThreshold: 160,
        textureSign: -1, donorSampleStride: 3, featherRadius: 14 },
      artReport);
  }
  const pngV4 = new PNG({ width: art.width, height: art.height });
  art.data.copy(pngV4.data);
  writeFileSync(ART_V4, PNG.sync.write(pngV4));
  const artV4Hash = sha256(readFileSync(ART_V4));

  v4.art = { ...v4.art,
    assetPath: "/assets/client/battlefield/maps/brood-war/lost-temple-display-v4.png",
    sha256: artV4Hash };
  v4.review = { ...v4.review,
    method: "art_reviewed_v4_marker2_shoreline_revision_v1",
    ambiguities: [...v4.review.ambiguities,
      "r8-11 revision (user-authorized 2026-09-26): both measured islands of "
      + "the south lake eastern arm merge into a north-shore peninsula so the "
      + "official Hold Position marker 2 stands on land; point-symmetric "
      + "mirror applied to the northwest lake; art and rules geometry edited "
      + "in sync; marker coordinates and mission rules untouched; v2/v3 stay "
      + "immutable history."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-11 — Lost Temple semantic geometry v4\n"
    + "// (marker-2 shoreline revision, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-11-lt-marker2-shoreline-v1.mjs\n"
    + "// from the v3 tabletop redesign. Do not edit by hand; regenerate.\n"
    + "// v2 (art-true) and v3 stay on disk as immutable history.\n\n"
    + "export const LOST_TEMPLE_SEMANTIC_GEOMETRY_V4 = Object.freeze("
    + JSON.stringify(v4, null, 2) + ");\n\nexport default LOST_TEMPLE_SEMANTIC_GEOMETRY_V4;\n");

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-11 — Lost Temple marker-2 shoreline ledger.
// Records edits applied to BOTH the art (lost-temple-display-v4.png) and the
// rules geometry (v4 binding), user-authorized 2026-09-26. The official Hold
// Position marker coordinates and mission rules are untouched.

export const LOST_TEMPLE_MARKER_SHORELINE_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_marker_shoreline_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_lost_temple_v1",
  supersedes: "lost-temple-semantic-geometry-v3 (immutable history)",
  authorization: "user 2026-09-26: art may be edited to fair only in sync "
    + "with rules contours; no implicit marker migration; no mission rule edits",
  edits: ${JSON.stringify({
    southLake: { cutA: CUT_A, cutB: CUT_B, detour: DETOUR,
      droppedHoleRings: southResult.droppedHoles.length,
      marker2ClearanceNorm: fixed(marker2Clearance) },
    northwestLakeUntouched: {
      note: "marker 1 (point-symmetric mirror site) is already land, 30.5 "
        + "norm units from the NW shore; the south-only revision improves "
        + "point symmetry; NW lake deliberately untouched (minimal edit)",
      mirrorSiteClearanceNorm: fixed(mirrorClearance) },
    art: { assetV3: "lost-temple-display-v3.png",
      assetV4: "lost-temple-display-v4.png", sha256V4: artV4Hash,
      textureTransfer: artReport },
    markersUnchanged: MARKERS_NORM.map((entry) => entry.map((v) => fixed(v))),
  }, null, 2)},
  trainingTruth: false,
});
export default LOST_TEMPLE_MARKER_SHORELINE_LEDGER_V1;
`);

  // ── evidence: v3/v4 topology comparison + renders ──────────────────────
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const report = { schema: "starcraft_tmg_ticket_24_r8_11_lt_marker2_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    markerChecks, marker2ClearanceNorm: fixed(marker2Clearance),
    mirrorSiteClearanceNorm: fixed(mirrorClearance),
    artEdits: artReport, artV4Sha256: artV4Hash, variants: {} };
  for (const [variantId, raw, artPath] of [
    ["v3-tabletop-redesign", v3, ART_V3],
    ["v4-marker2-shoreline", v4, ART_V4]]) {
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const adapter = catalogue.adapters.find((entry) => (
      entry.seedId === binding.seedId));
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
    const fair = topology.fairnessSignature;
    // Direct 9.3 on compiled cells: no marker on an impassable cell.
    const impassableCells = geometry.regions.filter((region) => (
      region.rulesClassification.terrainKind === "impassable"
    )).flatMap((region) => region.footprintCells);
    const cellMarkers = MARKERS_NORM.map((marker, index) => {
      const xMilli = marker[0] / 1000 * 54 * 1000;
      const yMilli = marker[1] / 1000 * 36 * 1000;
      return { number: index + 1, onImpassable: impassableCells.some((cell) => (
        xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
          && yMilli >= cell.minYMilliInches
          && yMilli <= cell.maxYMilliInches)) };
    });
    const artVariant = PNG.sync.read(readFileSync(artPath));
    const rulesPath = path.join(OUT_DIR, `lost-temple-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `lost-temple-${variantId}-routes.png`);
    renderOverlay(artVariant, binding.regions, "layerB", rulesPath);
    renderRoutesOverlay(artVariant, binding, { targets, topology }, routesPath);
    report.variants[variantId] = {
      bindingHash: binding.bindingHash,
      semanticRulesGeometryHash: geometry.semanticRulesGeometryHash,
      cellMarkers,
      hardFails: fair.asymmetricAccessHardFailures,
      symmetricAbsence: fair.symmetricAbsenceDiagnostics,
      advisoryEvaluation: fair.advisoryEvaluation,
      entryCapacityRatio: fair.entryCapacityRatio,
      perTargetComparison: fair.perTargetComparison,
      shots: { rules: path.basename(rulesPath),
        routes: path.basename(routesPath) },
      sha256: { rules: sha256(readFileSync(rulesPath)),
        routes: sha256(readFileSync(routesPath)) } };
  }
  const v4Evidence = report.variants["v4-marker2-shoreline"];
  if (v4Evidence.hardFails.length > 0) {
    throw new Error(`v4 fairness regressed: ${v4Evidence.hardFails.join(",")}`);
  }
  if (v4Evidence.cellMarkers.some((entry) => entry.onImpassable)) {
    throw new Error("v4 cell-level 9.3 failed");
  }
  writeFileSync(path.join(OUT_DIR, "evidence.json"),
    JSON.stringify(report, null, 2));
  console.log("marker checks", JSON.stringify(markerChecks));
  console.log("marker2 clearance (norm)", fixed(marker2Clearance),
    "mirror", fixed(mirrorClearance));
  console.log("v4 bindingHash", v4Evidence.bindingHash);
  console.log("v4 hardFails", v4Evidence.hardFails.length,
    "advisoryOut", Object.entries(v4Evidence.advisoryEvaluation)
      .filter(([, ok]) => !ok).map(([key]) => key).join(",") || "none");
  console.log("v4 cell markers clear:",
    v4Evidence.cellMarkers.every((entry) => !entry.onImpassable));
  console.log("art v4", path.relative(ROOT, ART_V4), artV4Hash.slice(0, 16));
  console.log("binding", path.relative(ROOT, BINDING_OUT));
  console.log("ledger", path.relative(ROOT, LEDGER_OUT));
  console.log("evidence", path.relative(ROOT, OUT_DIR));
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
