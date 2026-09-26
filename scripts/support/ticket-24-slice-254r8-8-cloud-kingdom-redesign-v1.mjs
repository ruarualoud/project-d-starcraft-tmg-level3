#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-8 — Cloud Kingdom tabletop REDESIGN generator
 * (art + semantic geometry edited in sync; user-authorized 2026-09-25).
 *
 * Converts the verified r8-5 proposal (temple_ne_base_mist south band east
 * part cut, hard fails 2 -> 0 under the final instrument) into a v3 redesign
 * with the art edited in sync: the vacated mist/void band east of the temple
 * west pillar is repainted with the platform's grey ground texture via
 * deterministic per-component texture transfer.
 *
 * Quantitative basis (r8-5, re-verified in this generator's report):
 * p2's west-bridge landing corridor was pinched to 1.3in (analytic 2x mist
 * distance) by the hand-drawn mist glow envelope, below the official 4.6
 * 3.0in Size>=3 gate; the cut opens it to >=3.2in. No official standard is
 * lowered; the v2 binding/art stay on disk as immutable history.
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
import { repaintVacated } from "./ticket-24-slice-254r8-8-redesign-kit-v1.mjs";

const ROOT = repoRoot();
const SLUG = "cloud-kingdom";
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-8-cloud-kingdom-redesign-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const ART_V1 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/cloud-kingdom-display-v1.png");
const ART_V2 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/cloud-kingdom-display-v2.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "cloud-kingdom-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "cloud-kingdom-tabletop-redesign-ledger-v1.mjs");
const EDITED_REGIONS = ["temple_ne_base_mist"];
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Grey platform/tile ground (Cloud Kingdom); purple mist glow is NOT ground.
function isGround(r, g, b) {
  return Math.abs(r - g) < 20 && Math.abs(g - b) < 28
    && r + g + b >= 180 && r + g + b <= 560;
}

async function evaluateVariant(raw, adapter) {
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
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
  return { binding, geometry, anchors, targets, topology };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v2Module = await import(path.join(CONTENT_DIR,
    "cloud-kingdom-semantic-geometry-v2.mjs"));
  const artTrue = v2Module.CLOUD_KINGDOM_SEMANTIC_GEOMETRY_V2;
  const proposalModule = await import(path.join(CONTENT_DIR,
    "cloud-kingdom-semantic-geometry-v2-tabletop-adjusted.mjs"));
  const proposal = proposalModule.CLOUD_KINGDOM_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED;
  const v3 = structuredClone(proposal);
  v3.version = "3.0.0";

  // ART: repaint the vacated mist band (old ring minus new ring).
  const art = PNG.sync.read(readFileSync(ART_V1));
  const pxPerNormX = art.width / 1000;
  const pxPerNormY = art.height / 1000;
  const toPxRing = (ring) => ring.map((point) => [
    point[0] * pxPerNormX, (1000 - point[1]) * pxPerNormY]);
  const artEdits = [];
  for (const regionId of EDITED_REGIONS) {
    const oldRing = artTrue.regions.find((entry) => (
      entry.regionId === regionId)).geometry.rings[0];
    const newRing = v3.regions.find((entry) => (
      entry.regionId === regionId)).geometry.rings[0];
    repaintVacated(art, regionId, toPxRing(oldRing), toPxRing(newRing),
      { isGround, fallback: [112, 112, 128] }, artEdits);
  }
  writeFileSync(ART_V2, PNG.sync.write(art));
  const artV2Hash = sha256(readFileSync(ART_V2));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/starcraft-2/cloud-kingdom-display-v2.png",
    sha256: artV2Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_tabletop_redesign_v1",
    ambiguities: [...(v3.review?.ambiguities || []),
      "r8-8 redesign (user-authorized 2026-09-25): the r8-5 proposal geometry "
      + "(temple_ne_base_mist south band east part cut to the west pillar) "
      + "becomes v3 with the art edited in sync — the vacated mist band is "
      + "repainted grey platform ground in cloud-kingdom-display-v2.png. "
      + "art-true v2 binding/art remain immutable history. No clearance, "
      + "gate-width, base-collision or fairness standard was lowered."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-8 — Cloud Kingdom semantic geometry v3\n"
    + "// (tabletop redesign, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-8-cloud-kingdom-redesign-v1.mjs\n"
    + "// from the art-true v2 binding + the verified r8-5 proposal geometry.\n"
    + "// Do not edit by hand; regenerate. v2 stays as immutable history.\n\n"
    + "export const CLOUD_KINGDOM_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\nexport default CLOUD_KINGDOM_SEMANTIC_GEOMETRY_V3;\n");

  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === v3.seedId));
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_8_ck_redesign_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    sourceProposal: "cloud-kingdom-tabletop-adjustments-v1.mjs "
      + "(hard fails 2 -> 0 under the final instrument, r8-5 re-verified)",
    artEdits, artV2Sha256: artV2Hash, variants: {} };

  for (const [variantId, raw, artPath] of [
    ["v2-art-true", artTrue, ART_V1],
    ["v3-tabletop-redesign", v3, ART_V2]]) {
    const { binding, targets, topology } = await evaluateVariant(raw, adapter);
    const fair = topology.fairnessSignature;
    const artVariant = PNG.sync.read(readFileSync(artPath));
    const rulesPath = path.join(OUT_DIR, `${SLUG}-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `${SLUG}-${variantId}-routes.png`);
    renderOverlay(artVariant, binding.regions, "layerB", rulesPath);
    renderRoutesOverlay(artVariant, binding, { targets, topology }, routesPath);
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

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-8 — Cloud Kingdom tabletop REDESIGN ledger.
// Records the edit actually applied to BOTH the art
// (cloud-kingdom-display-v2.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Geometry identical to the verified r8-5
// proposal (cloud-kingdom-tabletop-adjustments-v1.mjs). Any widening not
// listed here is forbidden.

export const CLOUD_KINGDOM_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_cloud_kingdom_v1",
  supersedes: "cloud-kingdom-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "r8-5 proposal evidence (final-instrument re-verification 010e51f9) + this generator's report",
  edits: ${JSON.stringify({
    geometry: "temple_ne_base_mist ring replaced: L [[505,624],[661,624],[661,666],[568,666],[568,761],[505,761]] -> west pillar [[505,624],[568,624],[568,761],[505,761]]",
    art: { assetV1: "cloud-kingdom-display-v1.png",
      assetV2: "cloud-kingdom-display-v2.png", sha256V2: artV2Hash,
      textureTransfer: artEdits },
  }, null, 2)},
  trainingTruth: false,
});
export default CLOUD_KINGDOM_TABLETOP_REDESIGN_LEDGER_V1;
`);

  // Before/after temple crops (art px 700-1150 x, 250-550 y).
  for (const [variantId, artPath] of [["v1", ART_V1], ["v2", ART_V2]]) {
    const source = PNG.sync.read(readFileSync(artPath));
    const crop = new PNG({ width: 450, height: 300 });
    PNG.bitblt(source, crop, 700, 250, 450, 300, 0, 0);
    writeFileSync(path.join(OUT_DIR,
      `${SLUG}-${variantId}-temple-crop.png`), PNG.sync.write(crop));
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
