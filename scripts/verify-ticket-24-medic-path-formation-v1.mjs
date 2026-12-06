#!/usr/bin/env node
// Reproduce the caller's ground-layout + high-path mismatch at the real
// selected-roster Move seam. The local fixture is deliberately unsigned.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/fighting-spirit-semantic-geometry-v3.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { enumerateOfficialSelectedRosterSpatialActionsV1,
  instantiateOfficialSelectedRosterSpatialActionV1,
  applyOfficialSelectedRosterSpatialActionV1 } from
  "../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs";
import { deriveOfficialModelSurfacePlacementV2 } from
  "../packages/rule-atoms/official-engagement-graph-v2.mjs";
import { searchStarcraftTmgLegalFormationOptionsV1 } from
  "../packages/online-agent-session/legal-formation-search-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.resolve(ROOT, process.argv.find(a => a.startsWith("--output-dir="))
  ?.slice(13) || "build/ticket-24-medic-path-formation-repro-v1");
assert.ok(output.startsWith(`${ROOT}${path.sep}`));
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: path.resolve(ROOT, "../..") });
const seed = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: source.dataset,
  snapshot: source.snapshot, serverSeatPlan: ["player1", "player2"].map(seatKey =>
    ({ label: seatKey, seatKey, roleMode: "supervisor", principalType: "human" })) });
const state = structuredClone(seed.state);
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
const saved = JSON.parse(await readFile(path.join(ROOT,
  "build/ticket-24-fighting-spirit-shortest-base-aware-v1/ramp-clearance-report.json"), "utf8"));
const map = saved.maps.find(m => m.slug === "fighting-spirit");
assert.equal(map.bindingHash, binding.bindingHash);
assert.equal(map.overlayHash, overlay.receipt.overlayHash);
const route = map.ramps.find(r => r.accessPointId === "semantic:ramp_nw_south");
state.board.terrain = structuredClone(overlay.rows);
state.board.specialTerrainAgreement = structuredClone(overlay.agreement);
state.board.accessPoints = overlay.agreement.terrainEntries.flatMap(e =>
  e.accessPoints.map(p => ({ ...p, terrainId: e.terrainId })));
state.officialTerrainHeightTierLedger = { ledgerHash: "unsigned-path-fixture",
  deploymentGeometryBindingHash: state.officialDeploymentGeometryBinding.bindingHash };
state.officialCompetitiveMapRoomFreeze = { overlayReceipt: overlay.receipt,
  terrainHeightTierLedgerHash: "unsigned-path-fixture",
  semanticTerrainCertificateHash: "unsigned-path-fixture",
  semanticTerrainCertificate: { heightTierLedgerRows: overlay.ledgerRows } };
state.phase = "movement"; state.stage = "movement"; state.round = 2; state.activeSideKey = "player1";
state.phaseFirstActorByRound = { "2:movement": { round: 2, phase: "movement",
  markerHolderSideKey: "player1", chosenFirstActorSideKey: "player1" } };
const actor = state.pieces.find(p => p.id === "player1-medic");
actor.isOnField = true; actor.isInReserves = false;
actor.activatedPhases = { movement: false, assault: false, combat: false };
const initial = [route.route.proposedPath[0],
  { xMilliInches: 9125, yMilliInches: 24750 },
  { xMilliInches: 12125, yMilliInches: 24750 }];
for (const [index, model] of actor.models.entries()) {
  model.xInches = initial[index].xMilliInches / 1000;
  model.yInches = initial[index].yMilliInches / 1000;
  model.isOnField = true; model.isDestroyed = false;
  const surface = deriveOfficialModelSurfacePlacementV2(state, { pieceId: actor.id, modelId: model.id });
  assert.equal(surface.elevation, "ground");
  Object.assign(model, { elevation: surface.elevation,
    supportTerrainIds: [...surface.supportTerrainIds],
    adjacentAccessPointIds: [...surface.adjacentAccessPointIds] });
}
const domain = enumerateOfficialSelectedRosterSpatialActionsV1(state, { sideKey: "player1" })
  .parameterDomains.find(d => d.actionType === "move" && d.pieceId === actor.id);
assert.ok(domain);
assert.equal(domain.constraints.maxDistanceMilliInches, 4000);
const request = { maximumOptions: 2, maximumCandidateAttempts: 4,
  preferredAnchor: route.route.proposedPath.at(-1),
  leadingPath: route.route.proposedPath.slice(1),
  formationElevation: "high",
  elevationTransitions: [{ segmentIndex: route.route.transitionIndex,
    accessPointId: route.accessPointId }],
  formationObjectives: [{ kind: "compact", weight: 1, targetIds: [] }] };
const started = performance.now();
const solved = searchStarcraftTmgLegalFormationOptionsV1({ state, domain, request,
  instantiate: instantiateOfficialSelectedRosterSpatialActionV1 });
const report = { bindingHash: binding.bindingHash, overlayHash: overlay.receipt.overlayHash,
  printedMoveMilliInches: domain.constraints.maxDistanceMilliInches,
  activeModelCount: actor.models.length, requestedPath: request.leadingPath,
  elapsedMs: Math.round(performance.now() - started), solved,
  providerCalls: 0, signedRoomCreated: false, trainingTruth: false };
await mkdir(output, { recursive: true });
await writeFile(path.join(output, "path-formation-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ output, optionCount: solved.optionCount, failures: solved.failureCounts,
  elapsedMs: report.elapsedMs }));
assert.ok(solved.optionCount > 0, "three-model path-bound ramp formation is missing");
for (const option of solved.formationOptions) {
  assert.deepEqual(option.canonicalParameters.path, request.leadingPath.map(p =>
    ({ ...p, supportTerrainIds: [], rotationDegrees: 0 })), "requested ramp path must be preserved");
  assert.ok(option.slots.every(s => s.position.elevation === "high"));
  const action = instantiateOfficialSelectedRosterSpatialActionV1(state, domain, option.canonicalParameters).action;
  const applied = applyOfficialSelectedRosterSpatialActionV1(state, action);
  assert.equal(applied.ok, true);
  for (const model of actor.models) assert.equal(deriveOfficialModelSurfacePlacementV2(applied.state,
    { pieceId: actor.id, modelId: model.id }).elevation, "high");
}
const noTransition = searchStarcraftTmgLegalFormationOptionsV1({ state, domain,
  request: { ...request, elevationTransitions: [] },
  instantiate: instantiateOfficialSelectedRosterSpatialActionV1 });
assert.equal(noTransition.optionCount, 0, "a supplied path cannot bypass the required access point");
report.appliedFormationCount = solved.optionCount;
report.missingAccessPointRejected = true;
report.harnessLoopUsed = true;
report.targetGames = ["starcraft-tmg"]; report.promptPackRoutes = [];
report.harnessToolsCalled = ["space.solve_formation", "official Move instantiate/apply", "full-base surface derivation"];
report.uiTraceEvidence = null; report.agentDecisionEvidence = null; report.memoryTraceEvidence = null;
report.trainingTraceCandidates = [];
report.rollbackOrDemotionRules = ["path discarded", "companion unsupported", "speed/Rule rejection"];
report.userVisibleChecks = ["local three-model ramp Apply only; legal deployment Room history remains pending"];
await writeFile(path.join(output, "path-formation-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(`passed ${solved.optionCount} complete Medic formations; missing access point rejected`);
