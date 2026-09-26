#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-8 — Fighting Spirit tabletop REDESIGN generator
 * (art + semantic geometry edited in sync; user-authorized 2026-09-25).
 *
 * Converts the verified r8-5 proposal (hard fails 1 -> 0 under the final
 * instrument) into a v3 redesign with the art edited in sync:
 *   1. river_southwest_3 (the SW river-to-edge junction) translates +90 norm
 *      (3.24in) east — the art piece inside the old ring is pasted at the
 *      new position and the leftover strip is repainted grass, so the
 *      deployment strip between river and plateau opens to >=3.2in;
 *   2. plateau_southwest SE rim bulge trims (-20,+40) norm — the vacated
 *      cliff-edge area is repainted grass.
 *
 * Quantitative basis (r8-5, re-verified in this generator's report): p1's
 * SW ground strip was pinched to 1.8-2.1in between the river junction and
 * the plateau (official 4.6 Size>=3 needs 3.0in). No official standard is
 * lowered; the v2 binding/art stay as immutable history.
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
import { repaintVacated, translateArtPiece } from
  "./ticket-24-slice-254r8-8-redesign-kit-v1.mjs";

const ROOT = repoRoot();
const SLUG = "fighting-spirit";
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-8-fighting-spirit-redesign-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const ART_V1 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/fighting-spirit-display-v2.png");
const ART_V2 = path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/fighting-spirit-display-v3.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "fighting-spirit-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "fighting-spirit-tabletop-redesign-ledger-v1.mjs");
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Olive grass ground (Fighting Spirit); teal river water and dark jungle
// are NOT ground (they are repainted when inside a vacated strip).
function isGround(r, g, b) {
  return g >= r - 8 && r - b >= 24 && b <= 96 && r + g + b >= 130;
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
    "fighting-spirit-semantic-geometry-v2.mjs"));
  const artTrue = v2Module.FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V2;
  const proposalModule = await import(path.join(CONTENT_DIR,
    "fighting-spirit-semantic-geometry-v2-tabletop-adjusted.mjs"));
  const proposal = proposalModule.FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED;
  const v3 = structuredClone(proposal);
  v3.version = "3.0.0";

  // ART: (1) translate the river-junction art piece with the geometry;
  // (2) repaint the plateau bulge's vacated strip (old ring minus new ring).
  const art = PNG.sync.read(readFileSync(ART_V1));
  const pxPerNormX = art.width / 1000;
  const pxPerNormY = art.height / 1000;
  const toPxRing = (ring) => ring.map((point) => [
    point[0] * pxPerNormX, (1000 - point[1]) * pxPerNormY]);
  const artEdits = [];
  {
    const regionId = "river_southwest_3";
    const oldRing = artTrue.regions.find((entry) => (
      entry.regionId === regionId)).geometry.rings[0];
    const newRing = v3.regions.find((entry) => (
      entry.regionId === regionId)).geometry.rings[0];
    const movePx = [Math.round(90 * pxPerNormX), 0];
    translateArtPiece(art, regionId, toPxRing(oldRing), toPxRing(newRing),
      movePx, { isGround, fallback: [80, 96, 48] }, artEdits);
  }
  {
    const regionId = "plateau_southwest";
    const oldRing = artTrue.regions.find((entry) => (
      entry.regionId === regionId)).geometry.rings[0];
    const newRing = v3.regions.find((entry) => (
      entry.regionId === regionId)).geometry.rings[0];
    repaintVacated(art, regionId, toPxRing(oldRing), toPxRing(newRing),
      { isGround, fallback: [80, 96, 48] }, artEdits);
  }
  writeFileSync(ART_V2, PNG.sync.write(art));
  const artV2Hash = sha256(readFileSync(ART_V2));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/brood-war/fighting-spirit-display-v3.png",
    sha256: artV2Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_tabletop_redesign_v1",
    ambiguities: [...(v3.review?.ambiguities || []),
      "r8-8 redesign (user-authorized 2026-09-25): the r8-5 proposal geometry "
      + "(river_southwest_3 junction +90 norm east; plateau_southwest SE rim "
      + "bulge (-20,+40) norm) becomes v3 with the art edited in sync — the "
      + "river-junction art piece is pasted at its new position, the leftover "
      + "strip and the vacated bulge strip are repainted grass in "
      + "fighting-spirit-display-v3.png. art-true v2 binding/art remain "
      + "immutable history. No clearance, gate-width, base-collision or "
      + "fairness standard was lowered."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-8 — Fighting Spirit semantic geometry v3\n"
    + "// (tabletop redesign, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-8-fighting-spirit-redesign-v1.mjs\n"
    + "// from the art-true v2 binding + the verified r8-5 proposal geometry.\n"
    + "// Do not edit by hand; regenerate. v2 stays as immutable history.\n\n"
    + "export const FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\nexport default FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3;\n");

  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === v3.seedId));
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_8_fs_redesign_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    sourceProposal: "fighting-spirit-tabletop-adjustments-v1.mjs "
      + "(hard fails 1 -> 0 under the final instrument, r8-5 re-verified)",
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
    `// Ticket 24 / Slice 254-R8-8 — Fighting Spirit tabletop REDESIGN ledger.
// Records the edit actually applied to BOTH the art
// (fighting-spirit-display-v3.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Geometry identical to the verified r8-5
// proposal (fighting-spirit-tabletop-adjustments-v1.mjs). Any widening not
// listed here is forbidden.

export const FIGHTING_SPIRIT_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_fighting_spirit_1_4_v1",
  supersedes: "fighting-spirit-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "r8-5 proposal evidence (final-instrument re-verification 1c1ae2cf) + this generator's report",
  edits: ${JSON.stringify({
    geometry: "river_southwest_3 whole piece +90 norm (3.24in) east; plateau_southwest SE rim bulge (norm x 190-250, y 100-170) (-20,+40) norm",
    art: { assetV2: "fighting-spirit-display-v2.png",
      assetV3: "fighting-spirit-display-v3.png", sha256V3: artV2Hash,
      textureTransfer: artEdits },
  }, null, 2)},
  trainingTruth: false,
});
export default FIGHTING_SPIRIT_TABLETOP_REDESIGN_LEDGER_V1;
`);

  // Before/after SW strip crops (art px 180-760 x, 800-1024 y).
  for (const [variantId, artPath] of [["v2", ART_V1], ["v3", ART_V2]]) {
    const source = PNG.sync.read(readFileSync(artPath));
    const crop = new PNG({ width: 580, height: 224 });
    PNG.bitblt(source, crop, 180, 800, 580, 224, 0, 0);
    writeFileSync(path.join(OUT_DIR,
      `${SLUG}-${variantId}-sw-strip-crop.png`), PNG.sync.write(crop));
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
