#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8 — Destination tabletop-adjusted proposal evidence:
 * before/after Rules overlays + base-aware routes overlays on the SAME art,
 * plus the fairness numbers, for human review of the proposal (which stays
 * proposal_pending_user_review; display default stays art-true).
 *
 * No Provider calls, no credentials, no Room mutation.
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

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
const OUT_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-5-destination-adjusted-v1");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function fairnessOf(binding) {
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => entry.seedId === binding.seedId);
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
  return { geometry, targets, topology };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const artTrue = (await import(
    "../../content/competitive-map-semantic-geometry/r8-maps/destination-semantic-geometry-v2.mjs"))
    .DESTINATION_SEMANTIC_GEOMETRY_V2;
  const adjusted = (await import(
    "../../content/competitive-map-semantic-geometry/r8-maps/destination-semantic-geometry-v2-tabletop-adjusted.mjs"))
    .DESTINATION_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED;

  const artBytes = readFileSync(path.join(ROOT,
    "assets/client/battlefield/maps/brood-war/destination-display-v2.png"));
  const art = PNG.sync.read(artBytes);

  const report = { schema: "starcraft_tmg_ticket_24_r8_destination_proposal_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    proposalStatus: "proposal_pending_user_review",
    variants: {} };
  for (const [variantId, raw] of [["art-true", artTrue],
    ["tabletop-adjusted-proposal", adjusted]]) {
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
    const { targets, topology } = fairnessOf(binding);
    const fair = topology.fairnessSignature;
    const rulesPath = path.join(OUT_DIR, `destination-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `destination-${variantId}-routes.png`);
    renderOverlay(art, binding.regions, "layerB", rulesPath);
    renderRoutesOverlay(art, binding, { targets, topology }, routesPath);
    report.variants[variantId] = {
      bindingHash: binding.bindingHash,
      hardFails: fair.asymmetricAccessHardFailures,
      symmetricAbsence: fair.symmetricAbsenceDiagnostics,
      advisoryEvaluation: fair.advisoryEvaluation,
      entryCapacityRatio: fair.entryCapacityRatio,
      shots: { rules: path.basename(rulesPath), routes: path.basename(routesPath) },
      sha256: { rules: sha256(readFileSync(rulesPath)),
        routes: sha256(readFileSync(routesPath)) },
    };
    console.log(`ok [${variantId}] hardFails=${fair.asymmetricAccessHardFailures.length} `
      + `shots=2`);
  }
  const reportPath = path.join(OUT_DIR, "proposal-evidence.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(readFileSync(reportPath))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
