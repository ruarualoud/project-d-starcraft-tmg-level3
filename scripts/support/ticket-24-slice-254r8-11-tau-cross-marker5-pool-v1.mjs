#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-11 — Tau Cross marker-5 centre-pool revision
 * generator (art + semantic geometry edited in sync; user-authorized
 * 2026-09-26, same authorization as the LT marker-2 revision).
 *
 * Finding (R8-10 matrix): the generic Hold Position centre marker 5 at
 * (27in,18in) = norm (500,500) sits inside river_center_pool
 * (impassable_water, norm x474-548 y466-545). The official marker-placement
 * kernel is fail-closed with no relocation procedure; marker coordinates and
 * mission rules stay untouched.
 *
 * Minimal recognisable revision (v3): the centre pool is split by a
 * point-symmetric land strip y in [482,518] (norm; 1.3in tall, >=18 norm =
 * 0.65in water clearance on both sides of the marker, > 32mm base radius)
 * into a north pool and a south pool (two impassable_water regions). The
 * strip doubles as the centre crossing — consistent with the map's
 * X-junction identity (the pool's west/east wooden bridges stay outside the
 * water bodies, unchanged). Art tau-cross-display-v3.png repaints only the
 * strip pixels (old ring minus both new rings) via the deterministic
 * tone-matched texture transfer of the r8-8 redesign kit. v2 stays on disk
 * as immutable history.
 *
 * Fail-loud validation: ring simplicity, marker clearance, 5/5 markers
 * polygon- and cell-clear, compile + base-aware topology fairness not
 * regressed (0 asymmetric hard fails), evidence renders + hashes.
 * No Provider, no credentials.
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
import { pip, ringSelfIntersects, fixed, repaintVacatedMulti } from
  "./ticket-24-slice-254r8-8-redesign-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-11-tau-cross-marker5-pool-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const ART_V2 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/tau-cross-display-v2.png");
const ART_V3 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/tau-cross-display-v3.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "tau-cross-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "tau-cross-marker-pool-ledger-v1.mjs");
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const MARKERS_NORM = [[12, 24], [42, 12], [36, 24], [18, 12], [27, 18]]
  .map(([x, y]) => [x / 54 * 1000, y / 36 * 1000]);
const MARKER5 = MARKERS_NORM[4];
const STRIP_Y_LO = 482;
const STRIP_Y_HI = 518;
const CLEARANCE_NORM = 12;

// Half-plane clip of a ring (Sutherland–Hodgman, keep y >= lo / y <= hi).
function clipRing(ring, keepAbove, line) {
  const inside = (point) => (keepAbove ? point[1] >= line : point[1] <= line);
  const out = [];
  for (let i = 0; i < ring.length; i += 1) {
    const current = ring[i];
    const next = ring[(i + 1) % ring.length];
    const currentIn = inside(current);
    const nextIn = inside(next);
    if (currentIn) out.push(current);
    if (currentIn !== nextIn) {
      const t = (line - current[1]) / (next[1] - current[1]);
      out.push([Math.round(current[0] + t * (next[0] - current[0])), line]);
    }
  }
  return out;
}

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

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v2Module = await import(path.join(CONTENT_DIR,
    "tau-cross-semantic-geometry-v2.mjs"));
  const constName = Object.keys(v2Module).find((key) => (
    /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
  const v2 = v2Module[constName];
  const v3 = structuredClone(v2);
  v3.version = "3.0.0";

  const poolIndex = v3.regions.findIndex((entry) => (
    entry.regionId === "river_center_pool"));
  if (poolIndex < 0) throw new Error("river_center_pool missing");
  const pool = v3.regions[poolIndex];
  if (pool.geometry.rings.length !== 1) {
    throw new Error("expected single-ring pool");
  }
  const oldRing = pool.geometry.rings[0];
  if (!pip(MARKER5[0], MARKER5[1], oldRing)) {
    throw new Error("marker 5 not inside the v2 pool — premise broken");
  }
  const northRing = clipRing(oldRing, true, STRIP_Y_HI);
  const southRing = clipRing(oldRing, false, STRIP_Y_LO);
  for (const [label, ring] of [["north", northRing], ["south", southRing]]) {
    if (ring.length < 3 || ringSelfIntersects(ring)) {
      throw new Error(`${label} pool ring invalid: ${JSON.stringify(ring)}`);
    }
  }
  const markerClearance = Math.min(ringDistance(MARKER5, northRing),
    ringDistance(MARKER5, southRing));
  if (markerClearance < CLEARANCE_NORM || pip(MARKER5[0], MARKER5[1], northRing)
    || pip(MARKER5[0], MARKER5[1], southRing)) {
    throw new Error(`marker 5 not clearly on the strip: ${markerClearance}`);
  }

  const northPool = { ...structuredClone(pool),
    regionId: "river_center_pool_north",
    label: "X-junction centre pool (north)",
    geometry: { kind: "polygon", rings: [northRing] },
    reviewNote: `${pool.reviewNote} | r8-11 marker-5 revision `
      + "(user-authorized 2026-09-26): the centre pool is split by a "
      + "point-symmetric land strip y[482,518]; this is the north lobe. "
      + "Marker coordinates and mission rules untouched; matching strip "
      + "repaint in tau-cross-display-v3.png." };
  const southPool = { ...structuredClone(pool),
    regionId: "river_center_pool_south",
    label: "X-junction centre pool (south)",
    geometry: { kind: "polygon", rings: [southRing] },
    reviewNote: `${pool.reviewNote} | r8-11 marker-5 revision: south lobe `
      + "of the split centre pool (see river_center_pool_north)." };
  v3.regions.splice(poolIndex, 1, northPool, southPool);

  // All five markers polygon-clear across every water region.
  const waterRings = v3.regions.filter((entry) => (
    entry.semanticClass === "impassable_water"
    || entry.rulesSemantics === "blocks_movement_and_placement"))
    .flatMap((entry) => entry.geometry.rings
      .filter((ring, ringIndex) => ringIndex === 0)
      .map((ring) => ({ regionId: entry.regionId, ring })));
  const markerChecks = MARKERS_NORM.map((marker, index) => ({
    number: index + 1, norm: marker.map((v) => fixed(v)),
    onWater: waterRings.some((entry) => pip(marker[0], marker[1],
      entry.ring)) }));
  if (markerChecks.some((entry) => entry.onWater)) {
    throw new Error(`markers still on water: ${JSON.stringify(markerChecks)}`);
  }

  // ── art repaint: the strip (old ring minus both lobes) → ice ground ────
  const art = PNG.sync.read(readFileSync(ART_V2));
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
  // Tau Cross ice ground: anything outside the saturated blue water band.
  const isGround = (r, g, b) => {
    const { h, s, v } = hsvOf(r, g, b);
    return v >= 0.15 && !(h >= 185 && h <= 260 && s >= 0.30);
  };
  const artReport = [];
  // Vacated area = old pool ring minus BOTH lobes (the land strip).
  repaintVacatedMulti(art, "river_center_pool_strip", ringPx(oldRing),
    [ringPx(northRing), ringPx(southRing)],
    { isGround, donorRadius: 280, fallback: [150, 160, 170],
      speckle: 0.04 }, artReport);

  const pngV3 = new PNG({ width: art.width, height: art.height });
  art.data.copy(pngV3.data);
  writeFileSync(ART_V3, PNG.sync.write(pngV3));
  const artV3Hash = sha256(readFileSync(ART_V3));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/brood-war/tau-cross-display-v3.png",
    sha256: artV3Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_marker5_pool_revision_v1",
    ambiguities: [...(v3.review?.ambiguities || []),
      "r8-11 revision (user-authorized 2026-09-26): the centre pool is split "
      + "by a point-symmetric land strip so the official Hold Position "
      + "centre marker 5 stands on land; the strip doubles as the centre "
      + "crossing, keeping the X-junction identity; art and rules geometry "
      + "edited in sync; marker coordinates and mission rules untouched; "
      + "v2 stays immutable history."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-11 — Tau Cross semantic geometry v3\n"
    + "// (marker-5 centre-pool revision, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-11-tau-cross-marker5-pool-v1.mjs\n"
    + "// from the art-true v2 binding. Do not edit by hand; regenerate.\n"
    + "// v2 stays on disk as immutable art-true history.\n\n"
    + "export const TAU_CROSS_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\nexport default TAU_CROSS_SEMANTIC_GEOMETRY_V3;\n");

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-11 — Tau Cross marker-5 centre-pool ledger.
// Records edits applied to BOTH the art (tau-cross-display-v3.png) and the
// rules geometry (v3 binding), user-authorized 2026-09-26. The official Hold
// Position marker coordinates and mission rules are untouched.

export const TAU_CROSS_MARKER_POOL_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_marker_pool_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_tau_cross_1_1_v1",
  supersedes: "tau-cross-semantic-geometry-v2 (art-true, immutable history)",
  authorization: "user 2026-09-26: art may be edited to fair only in sync "
    + "with rules contours; no implicit marker migration; no mission rule edits",
  edits: ${JSON.stringify({
    split: { stripYNorm: [STRIP_Y_LO, STRIP_Y_HI],
      northRing, southRing,
      marker5ClearanceNorm: fixed(markerClearance),
      note: "strip doubles as the point-symmetric centre crossing; west/east "
        + "wooden bridges outside the water bodies are unchanged" },
    art: { assetV2: "tau-cross-display-v2.png",
      assetV3: "tau-cross-display-v3.png", sha256V3: artV3Hash,
      textureTransfer: artReport },
    markersUnchanged: MARKERS_NORM.map((entry) => entry.map((v) => fixed(v))),
  }, null, 2)},
  trainingTruth: false,
});
export default TAU_CROSS_MARKER_POOL_LEDGER_V1;
`);

  // ── evidence: v2/v3 topology comparison + renders ──────────────────────
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const report = { schema: "starcraft_tmg_ticket_24_r8_11_tau_cross_marker5_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    markerChecks, marker5ClearanceNorm: fixed(markerClearance),
    artEdits: artReport, artV3Sha256: artV3Hash, variants: {} };
  for (const [variantId, raw, artPath] of [
    ["v2-art-true", v2, ART_V2],
    ["v3-marker5-pool-revision", v3, ART_V3]]) {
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
    const rulesPath = path.join(OUT_DIR, `tau-cross-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `tau-cross-${variantId}-routes.png`);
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
  const v3Evidence = report.variants["v3-marker5-pool-revision"];
  if (v3Evidence.hardFails.length > 0) {
    throw new Error(`v3 fairness regressed: ${v3Evidence.hardFails.join(",")}`);
  }
  if (v3Evidence.cellMarkers.some((entry) => entry.onImpassable)) {
    throw new Error("v3 cell-level 9.3 failed");
  }
  writeFileSync(path.join(OUT_DIR, "evidence.json"),
    JSON.stringify(report, null, 2));
  console.log("marker checks", JSON.stringify(markerChecks));
  console.log("marker5 clearance (norm)", fixed(markerClearance));
  console.log("v3 bindingHash", v3Evidence.bindingHash);
  console.log("v3 hardFails", v3Evidence.hardFails.length,
    "advisoryOut", Object.entries(v3Evidence.advisoryEvaluation)
      .filter(([, ok]) => !ok).map(([key]) => key).join(",") || "none");
  console.log("v3 cell markers clear:",
    v3Evidence.cellMarkers.every((entry) => !entry.onImpassable));
  console.log("art v3", path.relative(ROOT, ART_V3), artV3Hash.slice(0, 16));
  console.log("binding", path.relative(ROOT, BINDING_OUT));
  console.log("ledger", path.relative(ROOT, LEDGER_OUT));
  console.log("evidence", path.relative(ROOT, OUT_DIR));
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
