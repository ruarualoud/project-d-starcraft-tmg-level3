#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createTicket20AgentAgentDemoFixtureV1 } from
  "./support/ticket20-human-agent-demo-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_RUN = path.join(ROOT,
  "build/ticket-23-slice-248-standard-2000-aa-live-v1/20260922172710914");
const runArgument = process.argv.find((value) => value.startsWith("--run-directory="));
const runDirectory = path.resolve(ROOT, runArgument
  ? runArgument.slice("--run-directory=".length) : DEFAULT_RUN);
const runId = path.basename(runDirectory);
const privateState = JSON.parse(await readFile(
  path.join(runDirectory, "runner-private.json"), "utf8"));
const codec = createStarcraftTmgPrivatePayloadCodec({
  key: privateState.storeEncryptionKeyBase64,
  keyId: `ticket23-slice248-room-store-${runId}`,
  trustLevel: "development_persistent",
});
const roomStore = createSqliteStarcraftTmgRoomStore({
  filename: path.join(runDirectory, "room.sqlite"),
  privatePayloadCodec: codec,
});
const database = new DatabaseSync(path.join(runDirectory, "room.sqlite"), {
  readOnly: true,
});

function sourceDomain(value) {
  return value?.sourceDomain || value;
}

try {
  const bundle = await roomStore.loadReplayBundle(privateState.roomId);
  const checkpointRow = database.prepare(`
    SELECT state_revision, checkpoint_cipher
      FROM sc_checkpoints
      WHERE room_id = ? AND state_revision <= 53
      ORDER BY state_revision DESC LIMIT 1
  `).get(privateState.roomId);
  assert(checkpointRow, "a checkpoint at or before revision 53 is required");
  const checkpoint = codec.decode(checkpointRow.checkpoint_cipher,
    `room:${privateState.roomId}:checkpoint:${checkpointRow.state_revision}`);
  const receipts = bundle.privateJournal
    .filter((entry) => entry.payload?.type === "accepted_transition")
    .map((entry) => entry.payload.payload.receipt)
    .filter((receipt) => Number(receipt.postStateRevision)
      > Number(checkpoint.stateRevision)
      && Number(receipt.postStateRevision) <= 53)
    .sort((left, right) => Number(left.postStateRevision)
      - Number(right.postStateRevision));
  const fixture = await createTicket20AgentAgentDemoFixtureV1({
    root: ROOT,
    roomId: privateState.roomId,
    roomProfile: "standard_2000_live",
    mapConfiguration: { seedId: "sc1_lost_temple_v1",
      elementSelections: [], passageSelections: [] },
    maxAppliedActions: 180,
    enableSpatialPreexecution: false,
    autoDrive: false,
    attachBot: false,
    issueHumanRecovery: false,
    roomStore,
    refereeCrypto: createStarcraftTmgRefereeCrypto({
      privateKey: privateState.refereePrivateKeyPem,
      publicKey: privateState.refereePublicKeyPem,
      hmacSecret: privateState.refereeHmacSecret,
      keyId: `ticket23-slice248-referee-${runId}`,
      trustLevel: "development_persistent",
    }),
    resumeRoom: true,
    resumeCredentials: privateState.resumeCredentials,
    botDecisionPort: { async decide() {
      throw new Error("GLOBAL_SUPPLY_GATE_MUST_NOT_CALL_PROVIDER");
    } },
    player1DecisionPort: { async decide() {
      throw new Error("GLOBAL_SUPPLY_GATE_MUST_NOT_CALL_PROVIDER");
    } },
  });
  const replay = fixture.authorityEngine.replay({
    initialEnvelope: bundle.initialEnvelope,
    checkpoint,
    journal: receipts,
  });
  assert.equal(replay.ok, true, replay.reason || "revision-53 replay failed");
  assert.equal(replay.envelope.stateRevision, 53);
  const state = replay.envelope.state;
  const queen = state.pieces.find((piece) => piece.id === "player2-queen");
  assert(queen?.isInReserves === true && Number(queen.currentSupply) === 1,
    "revision 53 must keep the Queen at Supply 1 in Reserves");
  const onTableSupply = state.pieces.filter((piece) => piece.sideKey === "player2"
    && piece.isOnField === true && piece.isDestroyed !== true
    && Number(piece.currentModels || 0) > 0)
    .reduce((sum, piece) => sum + Number(piece.currentSupply), 0);
  assert.equal(onTableSupply, 8,
    "revision 53 must already fill the round-two global Supply Pool");
  assert.equal(state.officialRoundSupplyState.supplyPoolBySide.player2, 8);
  const legal = fixture.rulesRuntime.enumerate(state, {
    sideKey: "player2", includeDisabled: false,
  });
  const illegalQueenOmega = legal.parameterDomains.find((entry) => {
    const domain = sourceDomain(entry);
    return domain.effectKind === "omega_network_deploy"
      && domain.pieceId === queen.id;
  });
  assert.equal(illegalQueenOmega, undefined,
    "Omega Network must not expose a reserve deployment when global Supply is full");
  process.stdout.write(`${JSON.stringify({
    schema: "ticket23_slice248_global_supply_routing_v1",
    ok: true,
    stateRevision: 53,
    player2OnTableSupply: onTableSupply,
    player2SupplyPool: state.officialRoundSupplyState.supplyPoolBySide.player2,
    queenOmegaDomainExposed: false,
    providerCalls: 0,
    trainingTruth: false,
  }, null, 2)}\n`);
} finally {
  database.close();
  roomStore.close();
}

