#!/usr/bin/env node
// Concrete integration bug: the auditor emitted 2.1.0 but its public verifier
// still rejected that version. Narrow API repro, not whole-map acceptance.
import assert from "node:assert/strict";
import { auditOfficialCompetitiveMapSpatialReachabilityV1,
  verifyOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
  seedId: "whole-quarter-contract-repro", auditAuthority: "official_task_geometry",
  battlefield: { widthInches: 36, heightInches: 36 },
  baseProfiles: [{ baseId: "round_32mm", shape: "round", widthMm: 32, depthMm: 32 }],
  terrainPieces: [], exactSemanticTargets: true, exactHighGroundRegions: [],
  entryAnchorsBySide: { player1: { x: 2, y: 2 }, player2: { x: 34, y: 34 } },
  missionMarkers: [], areaTargets: [{ targetId: "mission-quarter-south_west",
    targetKind: "mission_quarter", coordinate: { x: 9, y: 9 },
    areaFootprint: { xMin: 0, xMax: 18, yMin: 0, yMax: 18 } }],
});
assert.equal(audit.version, "2.1.0");
assert.equal(verifyOfficialCompetitiveMapSpatialReachabilityV1(audit), true);
for (const side of audit.baseProfileAudits[0].sideAudits) {
  const target = side.targetAudits[0];
  assert.equal(target.reachable, true);
  assert.equal(target.witness.accessMode, "whole_base_quarter_area");
  const { x, y } = target.witness.coordinate;
  assert.ok(x >= .63 && x <= 17.37 && y >= .63 && y <= 17.37);
}
console.log(JSON.stringify({ status: "passed", auditVersion: audit.version,
  scope: "auditor_to_public_verifier_contract_only", trainingTruth: false }));
