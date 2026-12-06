#!/usr/bin/env node

// Focused repro/repair gate for the former unconditional V3 Room rejection.
// The saved grid report supplies only candidate paths. The real factory
// independently checks each path through official Rules before freezing.
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/fighting-spirit-semantic-geometry-v3.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from
  "../packages/product-composition/official-current-product-match-runtime-v1.mjs";
import { createStarcraftTmgAuthoritativeEngine } from
  "../packages/authoritative-engine/transition-v1.mjs";
import { createStarcraftTmgRefereeCrypto,
  hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createInMemoryStarcraftTmgRoomStore } from
  "../packages/room-store/room-store-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { deriveOfficialModelSurfacePlacementV2 } from
  "../packages/rule-atoms/official-engagement-graph-v2.mjs";
import { evaluateOfficialCoherencyPlacementV1 } from
  "../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";
import { verifyOfficialCompetitiveMapSemanticRoomFreezeV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const signedMove = process.argv.includes("--signed-move");
const profileMedic = process.argv.includes("--profile-medic");
const profileSettlement = process.argv.includes("--profile-settlement");
const profileSingle = profileMedic || profileSettlement;
const sqlite = process.argv.includes("--sqlite");
const allGates = process.argv.includes("--all-gates");
assert.ok(!profileMedic || (signedMove && !sqlite && !allGates),
  "Medic stage profile requires one in-memory signed Move");
assert.ok(!profileSettlement || (!signedMove && !profileMedic && !sqlite && !allGates),
  "Settlement stage profile is independent of the passed ramp Move");
assert.ok(!sqlite || signedMove, "SQLite acceptance requires signed Move");
assert.ok(!allGates || signedMove, "all-gates acceptance requires signed Move");
const defaultOutputDir = path.join(ROOT, profileSettlement
  ? "build/ticket-24-settlement-stage-profile-v1"
  : profileMedic
  ? "build/ticket-24-medic-signed-room-stage-profile-v1"
  : sqlite
  ? allGates ? "build/ticket-24-fighting-spirit-v3-all-gates-sqlite-v1"
    : "build/ticket-24-fighting-spirit-v3-sqlite-v1"
  : "build/ticket-24-fighting-spirit-v3-admission-v1");
const outputDir = path.resolve(ROOT, process.argv.find(arg => arg.startsWith("--output-dir="))
  ?.slice("--output-dir=".length) || defaultOutputDir);
assert.ok(outputDir.startsWith(`${ROOT}${path.sep}`), "evidence must stay inside worktree");
const stageTimings = [];
const startedAt = Date.now();
async function stage(label, action) {
  const begin = performance.now();
  const result = await action();
  const row = { stage: label, startOffsetMs: Math.round(begin),
    elapsedMs: Math.round(performance.now() - begin) };
  stageTimings.push(row);
  if (profileSingle) {
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "stage-checkpoint.json"),
      `${JSON.stringify({ stageTimings, elapsedMs: Date.now() - startedAt,
        providerCalls: 0, trainingTruth: false }, null, 2)}\n`);
    console.log(JSON.stringify(row));
  }
  return result;
}
if (sqlite) await mkdir(outputDir, { recursive: true });
const sqliteRunDir = sqlite ? await mkdtemp(path.join(outputDir, "rooms-")) : null;
const sourceRoot = process.argv.find((arg) => arg.startsWith("--source-root="))
  ?.slice("--source-root=".length) || path.resolve(ROOT, "../..");
const prior = JSON.parse(await readFile(path.join(ROOT,
  "build/ticket-24-fighting-spirit-shortest-base-aware-v1/"
    + "ramp-clearance-report.json"), "utf8"));
const { reportHash, ...priorBody } = prior;
assert.equal(reportHash, createHash("sha256")
  .update(JSON.stringify(priorBody)).digest("hex"));
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const map = prior.maps.find((entry) => entry.slug === "fighting-spirit");
assert.equal(map.bindingHash, binding.bindingHash);
assert.equal(map.ramps.length, 4);
const candidateRoutes = {
  schema: "starcraft_tmg_semantic_ramp_candidate_routes_v1",
  bindingHash: binding.bindingHash, overlayHash: map.overlayHash,
  routes: map.ramps.map((ramp) => {
    assert.equal(ramp.route?.rulesPlanPointDenominatorSupported, true);
    return { accessPointId: ramp.accessPointId,
      path: ramp.route.proposedPath,
      transitionIndex: ramp.route.transitionIndex };
  }),
};
const source = await stage("load_frozen_source", () =>
  loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: sourceRoot }));
const factory = await stage("semantic_room_factory", () =>
  createOfficialStandardRoomInitialStateAuthorityV1({
  dataset: source.dataset, snapshot: source.snapshot,
  serverSeatPlan: ["player1", "player2"].map((seatKey) => ({
    label: seatKey, seatKey, roleMode: "supervisor",
    principalType: "human" })),
  mapConfiguration: { seedId: binding.seedId, semanticTerrain: {
    binding: raw, bindingHash: binding.bindingHash,
    overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3,
    rampAdmissionRoutes: candidateRoutes } },
  roomId: "ticket24-fighting-spirit-v3-admission-pilot",
}));
const freeze = factory.state.officialCompetitiveMapRoomFreeze;
verifyOfficialCompetitiveMapSemanticRoomFreezeV1(freeze, {
  deploymentGeometryBinding: factory.state.officialDeploymentGeometryBinding,
  deploymentGeometryDataBundle:
    factory.state.officialDeploymentGeometryDataBundle });
assert.equal(freeze.semanticBindingHash, binding.bindingHash);
assert.equal(freeze.overlayReceipt.overlayHash, map.overlayHash);
assert.equal(freeze.semanticRampAdmission.gateCount, 4);
assert.equal(freeze.semanticRampAdmission.directionCount, 8);
assert.equal(freeze.semanticRampAdmission.signedRoomActionProved, false);
assert.equal(factory.state.board.battlefieldMapManifest.mapRoomFreezeHash,
  freeze.roomFreezeHash);
const signedMoves = [];
const prefixEvidence = profileSettlement ? JSON.parse(await readFile(path.join(ROOT,
  "build/ticket-24-fighting-spirit-v3-legal-ramp-prefix-v3/acceptance-report.json"), "utf8"))
  .maps.find(entry => entry.slug === "fighting-spirit") : null;
if (profileSettlement) {
  assert.equal(prefixEvidence.bindingHash, binding.bindingHash);
  assert.equal(prefixEvidence.overlayHash, map.overlayHash);
}
const medicEvidence = profileMedic ? JSON.parse(await readFile(path.join(ROOT,
  "build/ticket-24-medic-path-formation-repair-v1/path-formation-report.json"), "utf8")) : null;
if (profileMedic) {
  assert.equal(medicEvidence.bindingHash, binding.bindingHash);
  assert.equal(medicEvidence.overlayHash, map.overlayHash);
  assert.equal(medicEvidence.activeModelCount, 3);
  assert.equal(medicEvidence.appliedFormationCount, 2);
}
if (signedMove || profileSettlement) {
  for (const route of allGates ? candidateRoutes.routes
    : candidateRoutes.routes.slice(0, 1)) {
  const gateLabel = route.accessPointId.replaceAll(/[^a-z0-9]+/giu, "-");
  for (const reverse of profileSingle ? [false] : [false, true]) {
    const direction = profileSettlement ? "mission_control"
      : reverse ? "high_to_ground" : "ground_to_high";
    const state = structuredClone(factory.state);
    state.phase = profileSettlement ? "cleanup" : "movement";
    state.stage = state.phase;
    // Saved positions are geometry input only. Retain the factory's round
    // and matching supply/loss ledgers; this is not a restored round-4 room.
    state.activeSideKey = "player1";
    state.phaseFirstActorByRound = { "1:movement": {
      round: 1, phase: "movement", markerHolderSideKey: "player1",
      chosenFirstActorSideKey: "player1" } };
    const actor = state.pieces.find((piece) => piece.id ===
      (profileSingle ? "player1-medic" : "player1-marine-1"));
    assert.ok(actor);
    if (!profileSingle) {
    actor.currentModels = 1;
    actor.currentSupply = 0;
    actor.isOnField = true;
    actor.isInReserves = false;
    actor.activatedPhases = { movement: false, assault: false, combat: false };
    actor.models.slice(1).forEach((model) => {
      model.isDestroyed = true; model.isOnField = false;
      model.remainingWounds = 0;
    });
    actor.destroyedModelIds = actor.models.slice(1).map((model) => model.id);
    } else {
      actor.isOnField = true;
      actor.isInReserves = false;
      actor.activatedPhases = { movement: false, assault: false, combat: false };
    }
    const model = actor.models[0];
    const actionPath = reverse ? [...route.path].reverse() : route.path;
    const start = profileSettlement
      ? { xMilliInches: 19000, yMilliInches: 25375, elevation: "ground" }
      : actionPath[0];
    model.xInches = start.xMilliInches / 1000;
    model.yInches = start.yMilliInches / 1000;
    model.elevation = start.elevation;
    model.supportTerrainIds = [];
    model.isOnField = true;
    model.isDestroyed = false;
    const startSurface = deriveOfficialModelSurfacePlacementV2(state, {
      pieceId: actor.id, modelId: model.id });
    assert.equal(startSurface.elevation, start.elevation);
    model.supportTerrainIds = [...startSurface.supportTerrainIds];
    model.adjacentAccessPointIds = [...startSurface.adjacentAccessPointIds];
    if (profileSingle) {
      const companionStarts = profileSettlement
        ? [{ xMilliInches: 17500, yMilliInches: 24750 },
          { xMilliInches: 20500, yMilliInches: 24750 }]
        : [{ xMilliInches: 9125, yMilliInches: 24750 },
          { xMilliInches: 12125, yMilliInches: 24750 }];
      for (const [index, companion] of actor.models.slice(1).entries()) {
        companion.xInches = companionStarts[index].xMilliInches / 1000;
        companion.yInches = companionStarts[index].yMilliInches / 1000;
        companion.isOnField = true;
        companion.isDestroyed = false;
        const surface = deriveOfficialModelSurfacePlacementV2(state,
          { pieceId: actor.id, modelId: companion.id });
        assert.equal(surface.elevation, "ground");
        Object.assign(companion, { elevation: surface.elevation,
          supportTerrainIds: [...surface.supportTerrainIds],
          adjacentAccessPointIds: [...surface.adjacentAccessPointIds] });
      }
    }
    if (profileSettlement) {
      for (const current of actor.models) {
        const saved = prefixEvidence.signedRoomRampPrefix.finalModel.find(entry => entry.id === current.id);
        assert.ok(saved, "every model needs a saved prefix position");
        Object.assign(current, { xInches: saved.xInches, yInches: saved.yInches });
        const surface = deriveOfficialModelSurfacePlacementV2(state,
          { pieceId: actor.id, modelId: current.id });
        Object.assign(current, { elevation: surface.elevation,
          supportTerrainIds: [...surface.supportTerrainIds],
          adjacentAccessPointIds: [...surface.adjacentAccessPointIds] });
      }
      const projected = structuredClone(state);
      projected.board.terrain = projected.board.terrain.filter(entry => entry.terrainKind !== "grass");
      const coherency = evaluateOfficialCoherencyPlacementV1({ state: projected,
        actor: projected.pieces.find(entry => entry.id === actor.id),
        dataBundle: state.officialModelBaseGeometryDataBundle,
        coherencyRangeMilliInches: 4000,
        plan: { planId: "captured-prefix-medic-settlement", leadingModelId: actor.models[0].id,
          placements: actor.models.map(entry => ({ modelId: entry.id,
            xMilliInches: Math.round(entry.xInches * 1000), yMilliInches: Math.round(entry.yInches * 1000),
            elevation: entry.elevation, supportTerrainIds: entry.supportTerrainIds,
            rotationDegrees: entry.baseRotationDegrees || 0, outcome: "placed" })),
          currentlyEngagedEnemyUnitIds: [], closestLegalPlacementDenominatorComplete: false } });
      assert.equal(coherency.inCoherency, true);
      actor.coherencyStatus = { schemaVersion: "starcraft_tmg_unit_coherency_status_v1",
        status: "in_coherency", isOutOfCoherency: false, coherencyRangeMilliInches: 4000 };
    }
    let tick = 0;
    const now = () => new Date(Date.UTC(2026, 9, 1, 0, 0, tick++)).toISOString();
    const rulesRuntime = await stage(`${direction}:compose_match_runtime`, () =>
      createOfficialCurrentProductMatchRuntimeV1({
        dataset: source.dataset, state: structuredClone(state) }));
    const authorityEngine = createStarcraftTmgAuthoritativeEngine({
      rulesRuntime, now, refereeCrypto: createStarcraftTmgRefereeCrypto({
        keyId: `ticket24-fighting-spirit-${gateLabel}-${direction}` }) });
    const codec = sqlite ? createStarcraftTmgPrivatePayloadCodec({
      key: randomBytes(32).toString("base64"),
      keyId: `ticket24-fighting-spirit-${gateLabel}-${direction}-test-key`,
      trustLevel: "development_ephemeral_pilot" }) : null;
    const dbPath = sqlite ? path.join(sqliteRunDir,
      `${gateLabel}-${direction}.sqlite`) : null;
    const roomStore = sqlite ? createSqliteStarcraftTmgRoomStore({
      filename: dbPath, privatePayloadCodec: codec, now })
      : createInMemoryStarcraftTmgRoomStore();
    const roomRuntime = createStarcraftTmgRoomRuntime({ authorityEngine,
      roomStore, now });
    const authority = { schema: "ticket24_fighting_spirit_v3_pilot_authority_v1",
      version: "1.0.0", source: "server_factory",
      setupId: state.setupId || "official-standard-2000-hold-gauntlet-v1",
      state, dataVersion: factory.dataVersion,
      dependencies: structuredClone(factory.dependencies),
      compositionEvidence: structuredClone(factory.compositionEvidence),
      trainingTruth: false };
    const roomId = `ticket24-fighting-spirit-v3-${gateLabel}-${direction}`;
    const created = await stage(`${direction}:create_room`, () => roomRuntime.createRoom({ roomId,
      title: `Fighting Spirit ${direction} ramp pilot`, gameId: "starcraft-tmg",
      surfaceMode: "deterministic_product_preflight",
      initialStateAuthority: { ...authority,
        receiptHash: hashStarcraftTmgContract(authority) },
      serverSeatPlan: ["player1", "player2"].map((seatKey) => ({
        label: seatKey, seatKey, roleMode: "supervisor",
        principalType: "human" })) }));
    assert.equal(created.ok, true, `Room create ${direction}: ${created.reason}`);
    const seatToken = created.credentials.player1.seatToken;
    const legal = await stage(`${direction}:legal_space`, () =>
      roomRuntime.legalSpace({ roomId, seatToken }));
    assert.equal(legal.ok, true, `LegalSpace ${direction}: ${legal.reason}`);
    const domain = legal.legalSpace.parameterDomains.find((entry) => (
      entry.actionType === "move" && entry.pieceId === actor.id));
    assert.ok(profileSettlement || domain, `selected unit Move absent in ${direction} Room`);
    if (profileMedic) assert.equal(domain.sourceDomain.constraints.maxDistanceMilliInches, 4000);
    const transition = reverse
      ? actionPath.length - 2 - route.transitionIndex
      : route.transitionIndex;
    const parameters = profileMedic
      ? medicEvidence.solved.formationOptions[0].canonicalParameters
      : { leadingModelId: model.id,
      path: actionPath.slice(1).map((point) => ({
        ...point, supportTerrainIds: [], rotationDegrees: 0 })),
      placements: [], elevationTransitions: [{ segmentIndex: transition,
        accessPointId: route.accessPointId }] };
    const finite = profileSettlement ? legal.legalSpace.finiteActions.find(entry =>
      entry.action?.actionType === "determine_current_product_mission_marker_control") : null;
    assert.ok(!profileSettlement || finite, "mission-control action must exist");
    const proposal = profileSettlement ? { kind: "finite", actionKey: finite.actionKey }
      : { kind: "parameterized", domainId: domain.domainId, parameters };
    const preview = await stage(`${direction}:preview`, () => roomRuntime.previewAction({ roomId, seatToken,
      proposal, occurredAt: now() }));
    assert.equal(preview.ok, true, `Preview ${direction}: ${preview.reason}`);
    const confirmation = await stage(`${direction}:confirm`, () => roomRuntime.confirmPreview({ roomId, seatToken,
      previewId: preview.preview.previewId,
      previewToken: preview.preview.previewToken,
      previewContentHash: preview.preview.previewSeal.contentHash,
      occurredAt: now() }));
    assert.equal(confirmation.ok, true,
      `Confirm ${direction}: ${confirmation.reason}`);
    const lease = await stage(`${direction}:claim_control`, () => roomRuntime.claimControl({ roomId, seatToken,
      sessionId: `ticket24-${gateLabel}-${direction}` }));
    assert.equal(lease.ok, true, `ControlLease ${direction}: ${lease.reason}`);
    const applied = await stage(`${direction}:apply`, () => roomRuntime.applyAction({ roomId, seatToken,
      previewId: preview.preview.previewId,
      confirmationId: confirmation.confirmation.confirmationId,
      leaseId: lease.controlLease.leaseId,
      leaseFence: lease.controlLease.leaseFence,
      expectedStateRevision: 0,
      idempotencyKey: `ticket24-fighting-spirit-${gateLabel}-${direction}`,
      occurredAt: now() }));
    assert.equal(applied.ok, true, `Apply ${direction}: ${applied.reason}`);
    const replay = await stage(`${direction}:replay`, () => roomRuntime.replayRoom({ roomId }));
    assert.equal(replay.ok, true, `Replay ${direction}: ${replay.reason}`);
    assert.equal(replay.matchesCurrent, true);
    const persisted = await roomStore.loadRoom(roomId);
    const post = deriveOfficialModelSurfacePlacementV2(
      persisted.envelope.state, { pieceId: actor.id, modelId: model.id });
    assert.equal(post.elevation, profileSettlement || reverse ? "ground" : "high");
    if (profileMedic) for (const companion of actor.models) assert.equal(
      deriveOfficialModelSurfacePlacementV2(persisted.envelope.state,
        { pieceId: actor.id, modelId: companion.id }).elevation, "high");
    if (sqlite) {
      roomStore.close();
      const reopenedStore = createSqliteStarcraftTmgRoomStore({
        filename: dbPath, privatePayloadCodec: codec, now });
      const reopened = await reopenedStore.loadRoom(roomId);
      assert.equal(reopened.envelope.stateHash, persisted.envelope.stateHash);
      const reopenedRuntime = createStarcraftTmgRoomRuntime({
        authorityEngine, roomStore: reopenedStore, now });
      const diskReplay = await reopenedRuntime.replayRoom({ roomId });
      assert.equal(diskReplay.ok, true);
      assert.equal(diskReplay.matchesCurrent, true);
      reopenedStore.close();
    }
    signedMoves.push({ direction, accessPointId: route.accessPointId,
      roomId, roomFreezeHash: freeze.roomFreezeHash,
      stateRevision: persisted.stateRevision,
      receiptHash: hashStarcraftTmgContract(applied.receipt),
      refereeSignatureAlgorithm: applied.receipt.refereeSignature.signatureAlgorithm,
      replayMatchesCurrent: replay.matchesCurrent,
      sqliteReopenReplayMatched: sqlite ? true : null,
      modelCount: profileSingle ? actor.models.length : 1,
      actionType: applied.receipt.action.actionType,
      postElevation: post.elevation });
  }
  }
}
await mkdir(outputDir, { recursive: true });
const report = { schema: "ticket24_fighting_spirit_v3_admission_report_v1",
  roomId: freeze.roomId, seedId: freeze.seedId,
  bindingHash: binding.bindingHash, overlayHash: map.overlayHash,
  roomFreezeHash: freeze.roomFreezeHash,
  admissionHash: freeze.semanticRampAdmission.admissionHash,
  gateCount: freeze.semanticRampAdmission.gateCount,
  directionCount: freeze.semanticRampAdmission.directionCount,
  receipts: freeze.semanticRampAdmission.receipts,
  factoryAccepted: true, signedRoomCreated: signedMoves.length > 0,
  signedRampMoveReplayed: !profileSettlement && signedMoves.length
    === (profileMedic ? 1 : allGates ? candidateRoutes.routes.length * 2 : 2),
  signedRampScope: profileSettlement ? "not_a_ramp_probe"
    : allGates ? "all_declared_gates" : "northwest_gate_only",
  signedSettlementReplayed: profileSettlement && signedMoves.length === 1,
  roomStoreKind: sqlite ? "sqlite_reopened" : "in_memory",
  signedMoves,
  stageTimings, elapsedMs: Date.now() - startedAt,
  legalDeploymentHistoryProved: false,
  ...(profileSingle ? { harnessLoopUsed: true, targetGames: ["starcraft-tmg"],
    promptPackRoutes: [], harnessToolsCalled: ["Room LegalSpace", "Preview", "Confirm", "Apply", "Replay"],
    uiTraceEvidence: null, agentDecisionEvidence: null, memoryTraceEvidence: null,
    trainingTraceCandidates: [], rollbackOrDemotionRules: ["Rules rejection", "companion surface invalid", "Replay mismatch"],
    userVisibleChecks: [profileSettlement
      ? "signed staged mission-control action; no long journal or live-room evidence"
      : "signed staged 3-model ramp action, not legal deployment history or Web acceptance"] } : {}),
  providerCalls: 0, trainingTruth: false };
await writeFile(path.join(outputDir, "admission-report.json"),
  `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ outputDir: path.relative(ROOT, outputDir),
  factoryAccepted: true, gateCount: report.gateCount,
  directionCount: report.directionCount,
  admissionHash: report.admissionHash,
  signedRoomCreated: report.signedRoomCreated,
  signedRampMoveReplayed: report.signedRampMoveReplayed,
  signedSettlementReplayed: report.signedSettlementReplayed,
  roomStoreKind: report.roomStoreKind,
  providerCalls: 0 }));
