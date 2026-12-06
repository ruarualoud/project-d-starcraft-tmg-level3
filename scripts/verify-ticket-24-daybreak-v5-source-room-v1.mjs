#!/usr/bin/env node

// Focused frozen-official Standard Room factory probe for the art-corrected
// Daybreak source. This does not persist a Room or pretend to prove UI/Ramp
// actions. On failure, it preserves the full per-base reachability matrix.
import { createHash } from "node:crypto";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DAYBREAK_SEMANTIC_GEOMETRY_V5 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v5.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { hashStarcraftTmgContract,
  createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgAuthoritativeEngine } from
  "../packages/authoritative-engine/transition-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from
  "../packages/product-composition/official-current-product-match-runtime-v1.mjs";
import { SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_ROOT = process.argv.find((arg) => arg.startsWith("--source-root="))
  ?.slice("--source-root=".length) || ROOT;
const OUTPUT_ROOT = path.join(ROOT,
  "build/ticket-24-daybreak-v5-source-room-v1");
const REPORT_FILE = path.join(OUTPUT_ROOT, "source-room-report.json");
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: SOURCE_ROOT });
const serverSeatPlan = ["player1", "player2"].map((sideKey) => ({
  label: `${sideKey}Supervisor`, seatKey: sideKey,
  roleMode: "supervisor", principalType: "human" }));
const report = { gate: "ticket-24-daybreak-v5-source-room-v1",
  seedId: binding.seedId, bindingHash: binding.bindingHash,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2,
  providerCalls: 0, trainingTruth: false,
  persistedRoomCreated: false };
try {
  const factory = createOfficialStandardRoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot, serverSeatPlan,
    mapConfiguration: { seedId: binding.seedId, semanticTerrain: {
      binding: raw, bindingHash: binding.bindingHash,
      overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 } },
    roomId: "ticket24-daybreak-v5-source-only" });
  const freeze = factory.state.officialCompetitiveMapRoomFreeze;
  report.status = "factory_accepted";
  report.mapRoomFreezeHash = freeze?.mapRoomFreezeHash || null;
  report.previewCertificationPolicy = freeze?.semanticTerrainCertificate
    ?.previewCertificationPolicy || null;
  report.baseProfiles = freeze?.missionSpatialReachabilityAudit
    ?.baseProfileAudits.map((profile) => ({ baseId: profile.baseId,
      connected: profile.opposingSidesConnected,
      reachable: profile.reachable,
      sideAudits: profile.sideAudits.map((side) => ({ sideId: side.sideId,
        targetsReachable: side.allRequiredTargetsReachable })) })) || [];
  const roomState = structuredClone(factory.state);
  roomState.phase = "start_of_round";
  roomState.stage = "mission_start_of_round";
  roomState.activeSideKey = roomState.firstPlayerSideKey;
  roomState.phaseFirstActorByRound = {};
  delete roomState.officialRoundSupplyState;
  const roomId = "ticket24-daybreak-v5-exact-source-room";
  const dbPath = path.join(OUTPUT_ROOT, "room-daybreak-v5.sqlite");
  assert.equal(existsSync(dbPath), false,
    "candidate verifier never overwrites an earlier persisted Room");
  let tick = 0;
  const now = () => new Date(Date.parse("2026-10-01T00:00:00Z")
    + tick++ * 1000).toISOString();
  const keyPair = generateKeyPairSync("ed25519");
  const refereeCrypto = createStarcraftTmgRefereeCrypto({
    privateKey: keyPair.privateKey.export({ type: "pkcs8", format: "pem" })
      .toString(),
    publicKey: keyPair.publicKey.export({ type: "spki", format: "pem" })
      .toString(),
    hmacSecret: randomBytes(32).toString("base64url"),
    keyId: "ticket24-daybreak-v5-referee",
    trustLevel: "development_ephemeral_pilot" });
  const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
    dataset: source.dataset, state: structuredClone(roomState) });
  const authorityEngine = createStarcraftTmgAuthoritativeEngine({
    rulesRuntime, now, refereeCrypto });
  const privatePayloadCodec = createStarcraftTmgPrivatePayloadCodec({
    key: randomBytes(32).toString("base64"),
    keyId: "ticket24-daybreak-v5-store",
    trustLevel: "development_ephemeral_pilot" });
  await mkdir(OUTPUT_ROOT, { recursive: true });
  const roomStore = createSqliteStarcraftTmgRoomStore({
    filename: dbPath, privatePayloadCodec, now });
  const roomRuntime = createStarcraftTmgRoomRuntime({
    authorityEngine, roomStore, now, checkpointInterval: 16 });
  const authority = {
    schema: "starcraft_tmg_r8_11_semantic_acceptance_authority_v1",
    version: "1.0.0", source: "server_factory",
    setupId: factory.state.setupId
      || "official-standard-2000-hold-gauntlet-v1",
    state: roomState, dataVersion: factory.dataVersion,
    dependencies: structuredClone(factory.dependencies),
    compositionEvidence: structuredClone(factory.compositionEvidence),
    trainingTruth: false };
  const created = await roomRuntime.createRoom({ roomId,
    title: "Daybreak v5 exact-source diagnostic Room",
    gameId: "starcraft-tmg", surfaceMode: "deterministic_product_preflight",
    initialStateAuthority: { ...authority,
      receiptHash: hashStarcraftTmgContract(authority) }, serverSeatPlan });
  const seatToken = created.credentials?.player1Supervisor?.seatToken;
  assert.ok(seatToken, "factory Room grants player1 supervisor");
  const legal = await roomRuntime.legalSpace({ roomId, seatToken });
  assert.equal(legal.ok, true);
  const finite = legal.legalSpace.finiteActions?.find((entry) => (
    entry.action.actionType === "resolve_mission_start_of_round"));
  assert.ok(finite, "Room must begin with Rules-owned mission start");
  const preview = await roomRuntime.previewAction({ roomId, seatToken,
    proposal: { kind: "finite", actionKey: finite.actionKey },
    occurredAt: now() });
  assert.equal(preview.ok, true);
  const confirmed = await roomRuntime.confirmPreview({ roomId, seatToken,
    previewId: preview.preview.previewId,
    previewToken: preview.preview.previewToken,
    previewContentHash: preview.preview.previewSeal.contentHash,
    occurredAt: now() });
  assert.equal(confirmed.ok, true);
  const claimed = await roomRuntime.claimControl({ roomId, seatToken,
    sessionId: "ticket24-daybreak-v5-source-room" });
  assert.equal(claimed.ok, true);
  const applied = await roomRuntime.applyAction({ roomId, seatToken,
    previewId: preview.preview.previewId,
    confirmationId: confirmed.confirmation.confirmationId,
    leaseId: claimed.controlLease.leaseId,
    leaseFence: claimed.controlLease.leaseFence,
    expectedStateRevision: 0,
    idempotencyKey: "ticket24-daybreak-v5-start",
    occurredAt: now() });
  assert.equal(applied.ok, true);
  assert.equal(applied.room.stateRevision, 1);
  const replayed = await roomRuntime.replayRoom({ roomId });
  assert.equal(replayed.ok, true);
  assert.equal(replayed.matchesCurrent, true);
  assert.equal(replayed.receiptCount, 1);
  const persisted = await roomStore.loadRoom(roomId);
  assert.equal(persisted.envelope.state.board.battlefieldMapManifest
    .mapRoomFreezeHash, freeze.roomFreezeHash);
  report.mapRoomFreezeHash = freeze.roomFreezeHash;
  report.signedRoomAction = { roomId, actionType: finite.action.actionType,
    stateRevision: applied.room.stateRevision,
    receiptHash: hashStarcraftTmgContract(applied.receipt),
    replayMatchesCurrent: replayed.matchesCurrent,
    replayReceiptCount: replayed.receiptCount };
  report.persistedRoomCreated = true;
  report.status = "signed_room_replayed";
} catch (error) {
  report.status = report.status === "factory_accepted"
    ? "signed_room_rejected" : "factory_rejected";
  report.failure = String(error.message);
  report.reachabilityAudit = error?.reachabilityAudit || null;
}
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await mkdir(OUTPUT_ROOT, { recursive: true });
await writeFile(REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ status: report.status,
  failure: report.failure || null,
  reportFile: path.relative(ROOT, REPORT_FILE),
  reportHash: report.reportHash, providerCalls: 0 }));
if (report.status !== "signed_room_replayed") process.exitCode = 1;
