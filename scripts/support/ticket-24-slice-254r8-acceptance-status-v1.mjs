#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8 — machine-readable per-map acceptance status.
 *
 * Recomputes the base-aware topology fairness signature per classic map
 * (deterministic, offline, no browser) from the committed bindings and the
 * tabletop adapter zones, then derives a fail-closed status:
 *   isolated_hard_fail     — asymmetric access hard failure recorded (the map
 *                            is NOT certified for formal play; isolated until
 *                            an art/mission ruling lands)
 *   preview_passed_with_advisories — no hard fail, but advisory range(s) out
 *   preview_passed         — no hard fail, advisories within range
 *
 * "Preview" is explicit: gate PASS / wiring PASS is not product acceptance.
 * Official rulebook layouts keep a separate namespace and are marked
 * calibration_blocked_on_contract (the product binding factory requires
 * in-repo art; rulebook scans stay out of assets/ — Codex decision).
 *
 * No Provider calls, no credentials, no Room mutation.
 */

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CONTENT_R8MAPS = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const CONTENT_POC = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-poc");
const OUT_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-acceptance-v1");
const OUT_CONTENT = path.join(CONTENT_R8MAPS, "acceptance-status-v1.mjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function loadBinding(contentDir, file) {
  const module_ = await import(path.join(contentDir, file));
  const slug = file.replace(/-semantic-geometry-v\d+(?:-tabletop-adjusted)?\.mjs$/, "");
  const constName = Object.keys(module_).find((key) => (
    /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
  return { slug, binding: createOfficialCompetitiveMapSemanticGeometryBindingV1(
    module_[constName]) };
}

function evaluateMap(binding, adapter) {
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const deploymentZones = adapter.zones.filter((entry) => (
    entry.role === "deployment"));
  const snap = (centre, openRadiusInches = 0) =>
    snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches }).coordinate;
  const anchors = Object.fromEntries(deploymentZones.map((entry) => [
    entry.zoneId, snap(entry.centre, 1)]));
  const areaTargets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    coordinate: snap(entry.centre), accessDistanceInches: 3 }));
  const topology = evaluateBaseAwareTopology(geometry, { anchors,
    targets: areaTargets });
  return topology.fairnessSignature;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
  const findAdapter = (seedId) => adapterCatalogue.adapters.find((entry) => (
    entry.seedId === seedId));

  const maps = [];
  const dirs = [[CONTENT_POC, "poc"], [CONTENT_R8MAPS, "r8-4"]];
  for (const [dir, corpus] of dirs) {
    // Highest binding version per slug wins (r8-7 redesigns register v3;
    // superseded v2 files stay on disk as immutable art-true history).
    const files = new Map();
    for (const file of readdirSync(dir)) {
      const match = file.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u);
      if (!match) continue;
      const prior = files.get(match[1]);
      if (!prior || Number(match[2]) > prior.version) {
        files.set(match[1], { file, version: Number(match[2]) });
      }
    }
    for (const { file } of files.values()) {
      const { slug, binding } = await loadBinding(dir, file);
      const adapter = findAdapter(binding.seedId);
      if (!adapter) throw new Error(`no tabletop adapter for ${binding.seedId}`);
      const fair = evaluateMap(binding, adapter);
      const hardFails = fair.asymmetricAccessHardFailures;
      const advisory = fair.advisoryEvaluation;
      const advisoryOut = Object.entries(advisory)
        .filter(([, ok]) => !ok).map(([key]) => key);
      const status = hardFails.length > 0 ? "isolated_hard_fail"
        : advisoryOut.length > 0 ? "preview_passed_with_advisories"
        : "preview_passed";
      maps.push({ slug, seedId: binding.seedId, corpus, status,
        bindingHash: binding.bindingHash,
        hardFails, symmetricAbsence: fair.symmetricAbsenceDiagnostics,
        advisoryOut,
        entryCapacityRatio: fair.entryCapacityRatio });
      console.log(`ok [${slug}] ${status} hardFails=${hardFails.length} `
        + `advisoryOut=${advisoryOut.length}`);
    }
  }

  const statusDoc = `// Ticket 24 / Slice 254-R8 — machine-readable acceptance status (generated).
// Fail-closed: maps with asymmetric access hard failures are ISOLATED from
// formal play until an art/mission ruling lands. Preview/wiring gates passing
// is NOT product acceptance. Official rulebook layouts live in a separate
// namespace (calibration, blocked on the binding contract — Codex decision).
// Source: scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs
// Status report: build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json

export const R8_MAP_ACCEPTANCE_STATUS_V1 = Object.freeze(${JSON.stringify(
    Object.fromEntries(maps.map((map) => [map.slug, Object.freeze({
      seedId: map.seedId, corpus: map.corpus, status: map.status,
      bindingHash: map.bindingHash, hardFails: map.hardFails,
      symmetricAbsence: map.symmetricAbsence, advisoryOut: map.advisoryOut,
      entryCapacityRatio: map.entryCapacityRatio })])), null, 2)});

export const R8_MAP_ACCEPTANCE_VERSION_V1 = "1.0.0";
export const R8_MAP_ACCEPTANCE_FAIL_CLOSED_V1 = true;
`;

  const report = { schema: "starcraft_tmg_ticket_24_r8_acceptance_status_v1",
    version: "1.0.0", generatedBy:
      "scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs",
    trainingTruth: false, providerCalls: 0, maps };
  const reportPath = path.join(OUT_DIR, "acceptance-status-v1.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  writeFileSync(OUT_CONTENT, statusDoc);
  console.log(`\nwrote ${path.relative(ROOT, OUT_CONTENT)}`);
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(readFileSync(reportPath))}`);
  console.log(`status counts: ${JSON.stringify(maps.reduce((acc, map) => {
    acc[map.status] = (acc[map.status] || 0) + 1; return acc; }, {}))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
