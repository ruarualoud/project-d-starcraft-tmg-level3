#!/usr/bin/env node

// Focused regression for the concrete V3.1 bug: a model centre is not enough
// to claim an elevated surface, and old frozen room versions retain their
// previous support semantics.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createOfficialPhysicalFootprintV1 } from
  "../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";
import { deriveOfficialSemanticSurfaceSupportV1 } from
  "../packages/rule-atoms/official-semantic-surface-support-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rect = (xMin, xMax, yMin, yMax) => ({ xMin, xMax, yMin, yMax });
const state = {
  officialDeploymentGeometryBinding: { bindingHash: "frozen-binding" },
  officialTerrainHeightTierLedger: { ledgerHash: "frozen-ledger",
    deploymentGeometryBindingHash: "frozen-binding" },
  officialCompetitiveMapRoomFreeze: {
    overlayReceipt: { overlayCompilerVersion: "local_ramp_corridor_v3_1" },
    terrainHeightTierLedgerHash: "frozen-ledger",
    semanticTerrainCertificateHash: "frozen-certificate",
    semanticTerrainCertificate: { heightTierLedgerRows: [
      { heightTier: "high_ground", impassable: false,
        footprint: rect(0, 1, 0, 2) },
      { heightTier: "high_ground", impassable: false,
        footprint: rect(1, 2, 0, 2) },
    ] },
  },
  board: { terrain: [] },
};
const circle = (id, x, y, diameter) => createOfficialPhysicalFootprintV1({
  objectId: id, kind: "model_base", shape: "round",
  center: { xMilliInches: x, yMilliInches: y },
  widthMilliInches: diameter, depthMilliInches: diameter,
});
const rectangle = (id, x, y, width, depth, angle) => (
  createOfficialPhysicalFootprintV1({ objectId: id, kind: "model_base",
    shape: "rectangle", center: { xMilliInches: x, yMilliInches: y },
    widthMilliInches: width, depthMilliInches: depth,
    rotationDegrees: angle }));
const cases = [
  { name: "circle_wholly_inside_two_cell_union", expected: "high",
    footprint: circle("interior", 1000, 1000, 1260) },
  { name: "centre_inside_but_base_crosses_boundary", expected: "ground",
    footprint: circle("edge", 200, 1000, 1260) },
  { name: "rotated_rectangle_wholly_inside_union", expected: "high",
    footprint: rectangle("rectangle", 1000, 1000, 1000, 500, 45) },
  { name: "rectangle_centre_inside_but_corner_crosses_boundary",
    expected: "ground",
    footprint: rectangle("rectangle-edge", 200, 1000, 1000, 500, 45) },
];
const results = cases.map(({ name, expected, footprint }) => {
  const result = deriveOfficialSemanticSurfaceSupportV1(state, footprint);
  assert.equal(result.elevation, expected, name);
  assert.equal(result.fullModelBaseChecked, true, name);
  assert.deepEqual(result.supportTerrainIds, [], name);
  return { name, expected, actual: result.elevation };
});
const oldState = structuredClone(state);
oldState.officialCompetitiveMapRoomFreeze.overlayReceipt.overlayCompilerVersion =
  "exact_gate_cells_v2";
assert.equal(deriveOfficialSemanticSurfaceSupportV1(oldState,
  cases[0].footprint), null);
const driftedState = structuredClone(state);
driftedState.officialTerrainHeightTierLedger.ledgerHash = "drifted";
assert.throws(() => deriveOfficialSemanticSurfaceSupportV1(driftedState,
  cases[0].footprint), /SEMANTIC_SURFACE_FROZEN_LEDGER_MISMATCH/u);
const report = { schema: "ticket24_semantic_surface_support_regression_v1",
  cases: results, legacyVersionReturnsNull: true,
  mismatchedLedgerRejected: true, productMoveProbeRequiredSeparately: true,
  signedRoomCreated: false, providerCalls: 0, trainingTruth: false };
const directory = path.join(root, "build/ticket-24-semantic-surface-support-v1");
await mkdir(directory, { recursive: true });
await writeFile(path.join(directory, "report.json"),
  `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report));
