#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-8 — Ohana tabletop REDESIGN generator
 * (art + semantic geometry edited in sync; user-authorized 2026-09-25).
 *
 * Converts the verified r8-5 v2 proposal (3 ledgers, hard fails 2 -> 0 under
 * the final instrument) into a v3 redesign with the art edited in sync:
 * plateau_br west rim +25 norm, plateau_br southwest rim +27 norm,
 * plateau_west_mid east rim -30 norm; the vacated cliff-edge strips are
 * repainted with the tan dirt-ground texture via deterministic per-component
 * texture transfer.
 *
 * Quantitative basis (r8-5 choke diagnosis + r8-7 advisory evaluation):
 * p1's size3plus ground pocket was 17 cells with 1.5-1.8in chokes and the
 * centre/tower_w pocket's only ground corridor measured 1.0-2.12in (all
 * below the official 4.6 3.0in gate). The four residual advisory breaches
 * (entryCapacity + tower_e-driven route advisories) are map-identity and
 * were judged not improvable without distortion — recorded as-is. No
 * official standard is lowered; the v2 binding/art stay as immutable
 * history.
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
const SLUG = "ohana";
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-8-ohana-redesign-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const ART_V1 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/ohana-display-v1.png");
const ART_V2 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/ohana-display-v2.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "ohana-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "ohana-tabletop-redesign-ledger-v1.mjs");
const EDITED_REGIONS = ["plateau_br", "plateau_west_mid"];
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Tan dirt/tile ground (Ohana); dark cliff-edge browns and shadow are NOT
// ground (they are repainted when inside a vacated strip).
function isGround(r, g, b) {
  return r - b >= 32 && r >= g - 8 && r >= 120;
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
    "ohana-semantic-geometry-v2.mjs"));
  const artTrue = v2Module.OHANA_SEMANTIC_GEOMETRY_V2;
  const proposalModule = await import(path.join(CONTENT_DIR,
    "ohana-semantic-geometry-v2-tabletop-adjusted.mjs"));
  const proposal = proposalModule.OHANA_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED;
  const v3 = structuredClone(proposal);
  v3.version = "3.0.0";

  // ART: repaint the vacated rim strips (old ring minus new ring).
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
      { isGround, fallback: [176, 160, 128], speckle: 0.03 }, artEdits);
  }
  writeFileSync(ART_V2, PNG.sync.write(art));
  const artV2Hash = sha256(readFileSync(ART_V2));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/starcraft-2/ohana-display-v2.png",
    sha256: artV2Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_tabletop_redesign_v1",
    ambiguities: [...(v3.review?.ambiguities || []),
      "r8-8 redesign (user-authorized 2026-09-25): the verified r8-5 v2 "
      + "proposal geometry (plateau_br west rim +25 / southwest rim +27, "
      + "plateau_west_mid east rim -30 norm) becomes v3 with the art edited "
      + "in sync — the vacated cliff-edge strips are repainted tan dirt "
      + "ground in ohana-display-v2.png. art-true v2 binding/art remain "
      + "immutable history. The four residual advisory breaches are "
      + "map-identity (r8-7 evaluation: not improvable without distortion). "
      + "No clearance, gate-width, base-collision or fairness standard was "
      + "lowered."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-8 — Ohana semantic geometry v3\n"
    + "// (tabletop redesign, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-8-ohana-redesign-v1.mjs\n"
    + "// from the art-true v2 binding + the verified r8-5 v2 proposal geometry.\n"
    + "// Do not edit by hand; regenerate. v2 stays as immutable history.\n\n"
    + "export const OHANA_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\nexport default OHANA_SEMANTIC_GEOMETRY_V3;\n");

  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === v3.seedId));
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_8_ohana_redesign_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    sourceProposal: "ohana-tabletop-adjustments-v1.mjs (v2, choke-diagnosis "
      + "driven; hard fails 2 -> 0 under the final instrument, r8-5 re-verified)",
    residualAdvisories: "4 out (entryCapacity + tower_e-driven route "
      + "advisories); r8-7 evaluation c1131e54: not improvable without "
      + "distortion (map identity)",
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
    `// Ticket 24 / Slice 254-R8-8 — Ohana tabletop REDESIGN ledger.
// Records the edit actually applied to BOTH the art
// (ohana-display-v2.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Geometry identical to the verified r8-5 v2
// proposal (ohana-tabletop-adjustments-v1.mjs). Any widening not listed
// here is forbidden.

export const OHANA_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_ohana_v1",
  supersedes: "ohana-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "r8-5 v2 proposal evidence (609701e7) + r8-7 advisory evaluation (c1131e54) + this generator's report",
  edits: ${JSON.stringify({
    geometry: "plateau_br west rim (norm x 615-655, y 100-240) +25 norm; plateau_br southwest rim (norm x 615-700, y 19-99) +27 norm; plateau_west_mid east rim (norm x 330-360, y 380-475) -30 norm",
    art: { assetV1: "ohana-display-v1.png",
      assetV2: "ohana-display-v2.png", sha256V2: artV2Hash,
      textureTransfer: artEdits },
  }, null, 2)},
  trainingTruth: false,
});
export default OHANA_TABLETOP_REDESIGN_LEDGER_V1;
`);

  // Before/after crops: BR rim area + WM rim area.
  for (const [variantId, artPath] of [["v1", ART_V1], ["v2", ART_V2]]) {
    const source = PNG.sync.read(readFileSync(artPath));
    const crop = new PNG({ width: 240, height: 330 });
    PNG.bitblt(source, crop, 700, 900, 240, 330, 0, 0);
    writeFileSync(path.join(OUT_DIR,
      `${SLUG}-${variantId}-br-rim-crop.png`), PNG.sync.write(crop));
    const cropWm = new PNG({ width: 240, height: 220 });
    PNG.bitblt(source, cropWm, 340, 600, 240, 220, 0, 0);
    writeFileSync(path.join(OUT_DIR,
      `${SLUG}-${variantId}-wm-rim-crop.png`), PNG.sync.write(cropWm));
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
