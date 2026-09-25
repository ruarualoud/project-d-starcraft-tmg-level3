#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-7 — Lost Temple tabletop REDESIGN generator
 * (art + semantic geometry edited in sync; user-authorized 2026-09-25).
 *
 * Quantitative basis (build/ticket-24-slice-254r8-7-redesign-diagnosis-v1):
 *   - hard fail topology-zone-centre:ground_size3plus, failing side p2;
 *   - p2 ground pocket 1485/3727 cells stops at the temple mound front;
 *   - temple ramp gates reachable from p2: north declared 1.404in (measured
 *     free 1.872in at the landing), east declared 1.404in (measured 2.859in)
 *     — all four temple ramps are declared 26 norm = 1.404in < 3.0in
 *     (official 4.6, Size>=3);
 *   - the centre target cell (27,17.5) has its nearest 3.0in-clearance ground
 *     cell in the SOUTH lane, so p2 must cross the mound via a ramp portal
 *     whose declared gate meets 3.0in.
 *
 * Redesign (recognisable map identity preserved — only the four cardinal
 * temple lanes change):
 *   GEOMETRY: the four temple ramp connectors widen 26 -> 60 norm
 *     (1.404 -> 3.24in, official 4.6 Size>=3). Mound, walls, water, plateaus,
 *     jungle and every other region are untouched; no clearance/gate
 *     standard is lowered. Grass (grass_sight) geometry is deliberately
 *     unchanged: in the art-true v2 the lanes were already grass-covered
 *     dirt paths (sight-only, no movement effect), so the wider dirt lane
 *     keeps the same sight semantics.
 *   ART: lost-temple-display-v3.png — the four lane strips are repainted
 *     from dark jungle to open dirt via deterministic texture transfer
 *     (donor offsets searched on the same art, tone-matched), matching the
 *     widened declared gates.
 *
 * Evidence: v2/v3 topology comparison, rules + routes overlays on the
 * respective art, before/after lane crops, redesign report with hashes.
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
import { buildFreeSpaceModel, evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { renderOverlay, renderRoutesOverlay } from
  "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-7-lost-temple-redesign-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-poc");
const ART_V2 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png");
const ART_V3 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/lost-temple-display-v3.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "lost-temple-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "lost-temple-tabletop-redesign-ledger-v1.mjs");
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixed = (v) => Number(Number(v).toFixed(3));

// Lane strips in tabletop inches (origin bottom_left). Each strip is exactly
// the widened lane through the jungle ring band: ramp declared width 60 norm
// = 3.24in, strips 3.3in wide, limited to the ring band + small margin so
// already-open ground outside the ring keeps its original art.
const LANE_STRIPS_INCHES = [
  { laneId: "north", axis: "x", rampRegionId: "temple_ramp_north",
    x: [25.35, 28.65], y: [20.5, 23.6] },
  { laneId: "south", axis: "x", rampRegionId: "temple_ramp_south",
    x: [25.13, 28.43], y: [14.6, 17.5] },
  { laneId: "east", axis: "y", rampRegionId: "temple_ramp_east",
    x: [29.05, 34.2], y: [17.34, 20.64] },
  { laneId: "west", axis: "y", rampRegionId: "temple_ramp_west",
    x: [20.0, 24.9], y: [17.45, 20.75] },
];

// ── art helpers ─────────────────────────────────────────────────────────────

function isDirt(r, g, b) {
  return r >= 16 && r - b >= 12 && r >= g - 8;
}

function repaintLaneStrips(art, stripsPx) {
  const { width, height, data } = art;
  const out = Buffer.from(data);
  const edits = [];
  for (const strip of stripsPx) {
    const [px0, px1] = strip.x; const [py0, py1] = strip.y;
    // Collect fill-needed positions and the strip's own dirt mean colour,
    // then search a donor offset (multiples of 4px within +-360px) maximising
    // dirt share while keeping the donor's mean colour close to the lane's
    // own dirt (texture transfer must not shift the local tone).
    const needed = [];
    let dirtSum = [0, 0, 0]; let dirtCount = 0;
    for (let py = py0; py <= py1; py += 1) {
      for (let px = px0; px <= px1; px += 1) {
        const idx = (py * width + px) * 4;
        if (isDirt(data[idx], data[idx + 1], data[idx + 2])) {
          dirtSum[0] += data[idx]; dirtSum[1] += data[idx + 1];
          dirtSum[2] += data[idx + 2]; dirtCount += 1;
        } else {
          needed.push([px, py]);
        }
      }
    }
    const dirtMean = dirtCount
      ? dirtSum.map((v) => v / dirtCount) : [64, 48, 24];
    let best = null;
    for (let dy = -360; dy <= 360; dy += 4) {
      for (let dx = -360; dx <= 360; dx += 4) {
        if (Math.abs(dx) < 40 && Math.abs(dy) < 40) continue;
        let dirt = 0; let sampled = 0; const sum = [0, 0, 0];
        for (let i = 0; i < needed.length; i += 7) {
          const [px, py] = needed[i];
          const sx = px + dx; const sy = py + dy;
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
          sampled += 1;
          const idx = (sy * width + sx) * 4;
          if (isDirt(data[idx], data[idx + 1], data[idx + 2])) {
            dirt += 1; sum[0] += data[idx]; sum[1] += data[idx + 1];
            sum[2] += data[idx + 2];
          }
        }
        if (!sampled || !dirt) continue;
        const share = dirt / sampled;
        const mean = sum.map((v) => v / dirt);
        const tone = Math.hypot(mean[0] - dirtMean[0],
          mean[1] - dirtMean[1], mean[2] - dirtMean[2]);
        const score = share - tone / 128;
        if (!best || score > best.score) {
          best = { dx, dy, share, tone, score };
        }
      }
    }
    if (!best || best.share < 0.85) {
      throw new Error(`no clean dirt donor for lane ${strip.laneId}: ${
        JSON.stringify(best)}`);
    }
    let filled = 0;
    for (const [px, py] of needed) {
      const sx = px + best.dx; const sy = py + best.dy;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
      const sIdx = (sy * width + sx) * 4;
      if (!isDirt(data[sIdx], data[sIdx + 1], data[sIdx + 2])) continue;
      const idx = (py * width + px) * 4;
      out[idx] = data[sIdx]; out[idx + 1] = data[sIdx + 1];
      out[idx + 2] = data[sIdx + 2];
      filled += 1;
    }
    edits.push({ laneId: strip.laneId, pixelsNeeded: needed.length,
      pixelsFilled: filled, donorOffset: [best.dx, best.dy],
      donorDirtShare: fixed(best.share), donorToneDistance: fixed(best.tone) });
  }
  return { out, edits };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v2Module = await import(path.join(CONTENT_DIR,
    "lost-temple-semantic-geometry-v2.mjs"));
  const artTrue = v2Module.LOST_TEMPLE_SEMANTIC_GEOMETRY_V2;
  const v3 = structuredClone(artTrue);
  v3.version = "3.0.0";

  const normPerInchX = v3.normalizedSpace.width / v3.battlefield.widthInches;

  // GEOMETRY: widen the four temple ramps. Grass (grass_sight) geometry is
  // deliberately unchanged: in the art-true v2 the lanes were already
  // grass-covered dirt paths (sight-only, no movement effect), so the wider
  // dirt lane keeps the same sight semantics — only the declared gate width
  // (movement, official 4.6) changes.
  const rampEdits = [];
  for (const region of v3.regions) {
    if (region.semanticClass === "ramp_access"
      && LANE_STRIPS_INCHES.some((s) => s.rampRegionId === region.regionId)) {
      const before = region.geometry.widthNormalized;
      region.geometry.widthNormalized = 60;
      region.reviewNote = `${region.reviewNote} | r8-7 redesign: declared gate `
        + `widened ${before} -> 60 norm (1.404 -> 3.24in, official 4.6 Size>=3); `
        + "the matching art lane is widened in lost-temple-display-v3.png.";
      rampEdits.push({ regionId: region.regionId,
        declaredWidthBeforeNorm: before, declaredWidthAfterNorm: 60,
        declaredWidthBeforeInches: fixed(before / normPerInchX),
        declaredWidthAfterInches: fixed(60 / normPerInchX) });
    }
  }
  if (rampEdits.length !== 4) throw new Error("expected 4 temple ramp edits");

  // ART: repaint the four lane strips on a copy of the v2 art.
  const art = PNG.sync.read(readFileSync(ART_V2));
  const pxPerInX = art.width / v3.battlefield.widthInches;
  const pxPerInY = art.height / v3.battlefield.heightInches;
  const stripsPx = LANE_STRIPS_INCHES.map((strip) => ({
    laneId: strip.laneId,
    x: strip.x.map((v) => Math.round(v * pxPerInX)),
    // art origin top_left
    y: strip.y.map((v) => Math.round(art.height - v * pxPerInY))
      .sort((a, b) => a - b),
  }));
  const { out: artOut, edits: artEdits } = repaintLaneStrips(art, stripsPx);
  const pngV3 = new PNG({ width: art.width, height: art.height });
  artOut.copy(pngV3.data);
  writeFileSync(ART_V3, PNG.sync.write(pngV3));
  const artV3Hash = sha256(readFileSync(ART_V3));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/brood-war/lost-temple-display-v3.png",
    sha256: artV3Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_tabletop_redesign_v1",
    ambiguities: [...v3.review.ambiguities,
      "r8-7 redesign (user-authorized 2026-09-25): the four cardinal temple "
      + "lanes are widened to declared 3.24in gates (official 4.6 Size>=3) in "
      + "art AND rules geometry; all other art/geometry is byte-identical to "
      + "the art-true v2. The v2 binding and its R8-2-era tabletop-adjusted "
      + "proposal remain immutable history; v3 is the display/evaluation "
      + "default. No clearance, gate-width, base-collision or fairness "
      + "standard was lowered."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-7 — Lost Temple semantic geometry v3\n"
    + "// (tabletop redesign, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-7-lost-temple-redesign-v1.mjs\n"
    + "// from the art-true v2 binding. Do not edit by hand; regenerate.\n"
    + "// v2 stays on disk as immutable art-true history.\n\n"
    + "export const LOST_TEMPLE_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\nexport default LOST_TEMPLE_SEMANTIC_GEOMETRY_V3;\n");

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-7 — Lost Temple tabletop REDESIGN ledger.
// Unlike the R8-2-era adjustment ledger (proposal, art untouched), this
// ledger records edits actually applied to BOTH the art
// (lost-temple-display-v3.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Any widening not listed here is forbidden.

export const LOST_TEMPLE_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_lost_temple_v1",
  supersedes: "lost-temple-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "build/ticket-24-slice-254r8-7-redesign-diagnosis-v1/diagnosis.json",
  edits: ${JSON.stringify({
    ramps: rampEdits,
    grassPolicy: "grass_sight geometry unchanged by design: the art-true v2 "
      + "lanes were already grass-covered dirt paths (sight-only, no "
      + "movement effect); the wider dirt lane keeps the same sight "
      + "semantics, so no LOS/tactical change is smuggled in.",
    laneStripsInches: LANE_STRIPS_INCHES,
    art: { assetV2: "lost-temple-display-v2.png",
      assetV3: "lost-temple-display-v3.png", sha256V3: artV3Hash,
      textureTransfer: artEdits },
  }, null, 2)},
  trainingTruth: false,
});
export default LOST_TEMPLE_TABLETOP_REDESIGN_LEDGER_V1;
`);

  // ── evidence: evaluate v2 vs v3, render overlays on the respective art ──
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const report = { schema: "starcraft_tmg_ticket_24_r8_7_lt_redesign_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    ledgerEdits: { ramps: rampEdits,
      art: artEdits, artV3Sha256: artV3Hash },
    variants: {} };
  for (const [variantId, raw, artPath] of [
    ["v2-art-true", artTrue, ART_V2],
    ["v3-tabletop-redesign", v3, ART_V3]]) {
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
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
    const model = buildFreeSpaceModel(geometry);
    const gates = model.portals.flatMap((portal) => portal.landings.map(
      (landing) => ({ regionId: portal.regionId,
        declaredGateWidthInches: fixed(landing.gateWidthInches),
        measuredFreeWidthInches: fixed(
          model.freeWidthAt(landing.x, landing.y)) })));
    const artVariant = PNG.sync.read(readFileSync(artPath));
    const rulesPath = path.join(OUT_DIR, `lost-temple-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `lost-temple-${variantId}-routes.png`);
    renderOverlay(artVariant, binding.regions, "layerB", rulesPath);
    renderRoutesOverlay(artVariant, binding, { targets, topology }, routesPath);
    report.variants[variantId] = {
      bindingHash: binding.bindingHash,
      hardFails: fair.asymmetricAccessHardFailures,
      symmetricAbsence: fair.symmetricAbsenceDiagnostics,
      advisoryEvaluation: fair.advisoryEvaluation,
      entryCapacityRatio: fair.entryCapacityRatio,
      perTargetComparison: fair.perTargetComparison,
      gates,
      shots: { rules: path.basename(rulesPath),
        routes: path.basename(routesPath) },
      sha256: { rules: sha256(readFileSync(rulesPath)),
        routes: sha256(readFileSync(routesPath)) },
    };
    console.log(`ok [${variantId}] hardFails=${
      fair.asymmetricAccessHardFailures.length} advisoryOut=${
      Object.values(fair.advisoryEvaluation).filter((ok) => !ok).length}`);
  }

  // Before/after lane crops around the temple (art px 560-980 x, 280-720 y).
  for (const [variantId, artPath] of [["v2", ART_V2], ["v3", ART_V3]]) {
    const source = PNG.sync.read(readFileSync(artPath));
    const crop = new PNG({ width: 420, height: 440 });
    PNG.bitblt(source, crop, 560, 280, 420, 440, 0, 0);
    const cropPath = path.join(OUT_DIR,
      `lost-temple-${variantId}-temple-lanes-crop.png`);
    writeFileSync(cropPath, PNG.sync.write(crop));
  }

  const reportPath = path.join(OUT_DIR, "redesign-report.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`binding: ${path.relative(ROOT, BINDING_OUT)}`);
  console.log(`ledger: ${path.relative(ROOT, LEDGER_OUT)}`);
  console.log(`art: ${path.relative(ROOT, ART_V3)}`);
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(readFileSync(reportPath))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
