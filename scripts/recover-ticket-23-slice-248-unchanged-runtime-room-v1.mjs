// Versioned storage epoch of the SAME game. No prefix replay, model call,
// roster/map/Plan generation, source writer, or arbitrary geometry repair.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { hashStarcraftTmgContract as hash, createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgAuthoritativeEngine } from
  "../packages/authoritative-engine/transition-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV6,
  projectOfficialSingletonIdentityStateV6 } from
  "../packages/product-composition/official-current-product-match-runtime-v6.mjs";
import { summarizeStarcraftTmgAppliedOutcomeV1 } from
  "../packages/online-agent-session/hosted-bot-seat-runtime-v1.mjs";
import { createTicket20HumanAgentDemoFixtureV1, registerResumedMatchDependencies } from
  "./support/ticket20-human-agent-demo-fixture-v1.mjs";
import { resolveOfficialDevelopmentTrancheFixtureRootV1, loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { loadPregameResumeDraftV1 } from
  "../packages/roster-planning-workspace/pregame-resume-draft-v1.mjs";
import { OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1,
  OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";

import {createOfficialStandardRoomInitialStateAuthorityV1} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {UNCHANGED_RUNTIME_CONTINUATION_SCHEMA,UNCHANGED_RUNTIME_CONTINUATION_KIND,isOfficialUnchangedRuntimeContinuationV1} from '../packages/room-runtime/unchanged-runtime-continuation-v1.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const liveRoot = path.join(root, "build/ticket-23-slice-248-standard-2000-aa-live-v1");
const forkRoot = path.join(root, "build/ticket-23-slice-248-versioned-charge-room-forks-v1");
const sourceDirectory = path.resolve(process.argv[2] || "");
const targetDirectory = path.resolve(process.argv[3] || "");
const trusted = directory => directory.startsWith(liveRoot + path.sep)
  || directory.startsWith(forkRoot + path.sep);
assert(process.argv[2] && process.argv[3] && trusted(sourceDirectory));
assert(targetDirectory.startsWith(forkRoot + path.sep)
  && targetDirectory !== sourceDirectory);
let credentialDirectory = sourceDirectory;
let expectedRoomId = null;
let sourceCredentials = null;
const seen = new Set();
for (let depth = 0; ; depth += 1) {
  assert(depth < 8 && trusted(credentialDirectory) && !seen.has(credentialDirectory));
  seen.add(credentialDirectory);
  const fork = await readFile(path.join(credentialDirectory, "fork-private.json"), "utf8")
    .then(JSON.parse, error => { if (error.code === "ENOENT") return null; throw error; });
  if (!fork) break;
  assert(!expectedRoomId || fork.targetRoomId === expectedRoomId);
  sourceCredentials ||= fork.resumeCredentials;
  expectedRoomId = fork.sourceRoomId;
  credentialDirectory = path.resolve(fork.sourceDirectory);
}
const sourcePrivate = JSON.parse(await readFile(path.join(credentialDirectory,
  "runner-private.json"), "utf8"));
assert(!expectedRoomId || sourcePrivate.roomId === expectedRoomId);
const roomId = sourcePrivate.roomId;
sourceCredentials ||= sourcePrivate.resumeCredentials;
const runId = path.basename(credentialDirectory);
const codec = createStarcraftTmgPrivatePayloadCodec({
  key: sourcePrivate.storeEncryptionKeyBase64,
  keyId: `ticket23-slice248-room-store-${runId}`, trustLevel: "development_persistent" });
const refereeCrypto = createStarcraftTmgRefereeCrypto({
  privateKey: sourcePrivate.refereePrivateKeyPem,
  publicKey: sourcePrivate.refereePublicKeyPem,
  hmacSecret: sourcePrivate.refereeHmacSecret,
  keyId: `ticket23-slice248-referee-${runId}`, trustLevel: "development_persistent" });
const sourceDb = new DatabaseSync(path.join(sourceDirectory, "room.sqlite"), { readOnly: true });
let sourceAggregate, sourceEnvelope, sourceCipher, boundaryReceipt;
const boundaryArgument = process.argv.find(value => value.startsWith("--accepted-boundary-file="));
const selectedBoundaryFile = boundaryArgument ? path.resolve(boundaryArgument.split("=").slice(1).join("=")) : null;
assert(!selectedBoundaryFile || selectedBoundaryFile.startsWith(path.join(root, "build") + path.sep));
const savedBoundary = selectedBoundaryFile ? JSON.parse(zlib.gunzipSync(await readFile(selectedBoundaryFile))) : null;
const selectedRevision = savedBoundary?.state?.gameClock?.transition;
if(savedBoundary) assert(Number.isSafeInteger(selectedRevision) && selectedRevision > 0);
const excludedReceiptHashes = [];
try {
  const row = sourceDb.prepare("SELECT aggregate_cipher,initial_envelope_cipher "
    + "FROM sc_rooms WHERE room_id=?").get(roomId);
  assert(row);
  sourceCipher = row.aggregate_cipher;
  sourceAggregate = codec.decode(row.aggregate_cipher, `room:${roomId}:aggregate`);
  sourceEnvelope = codec.decode(row.initial_envelope_cipher, `room:${roomId}:initial-envelope`);
  for (const row of sourceDb.prepare("SELECT sequence,payload_cipher FROM "
    + "sc_private_journal WHERE room_id=? ORDER BY sequence DESC").all(roomId)) {
    const event = codec.decode(row.payload_cipher, `room:${roomId}:private:${row.sequence}`);
    if (event.type === "accepted_transition") {
      const receipt = event.payload.receipt;
      if (savedBoundary && receipt.postStateRevision > selectedRevision) { excludedReceiptHashes.unshift(receipt.journalHash); continue; }
      boundaryReceipt = receipt; break;
    }
  }
} finally { sourceDb.close(); }
assert(sourceAggregate.stateRevision > 0 && boundaryReceipt);
const { journalHash, refereeSignature, audit: ignoredAudit, ...signedBoundary } = boundaryReceipt;
assert(refereeCrypto.verify(signedBoundary, refereeSignature, "accepted_receipt"));
assert.equal(journalHash, hash({ receipt: signedBoundary, refereeSignature }));
const acceptedRevision = savedBoundary ? selectedRevision : sourceAggregate.stateRevision;
const acceptedState = savedBoundary ? savedBoundary.state : sourceAggregate.envelope.state;
assert.equal(boundaryReceipt.postStateRevision, acceptedRevision);
assert.equal(hash(acceptedState), boundaryReceipt.postStateHash);
if (savedBoundary) {
  assert(acceptedRevision < sourceAggregate.stateRevision);
  assert.equal(excludedReceiptHashes.length, sourceAggregate.stateRevision - acceptedRevision);
  assert.equal(savedBoundary.matchBinding.bindingHash, sourceEnvelope.matchBindingHash);
} else {
  assert.equal(boundaryReceipt.postStateHash, sourceAggregate.envelope.stateHash);
  assert.equal(journalHash, sourceAggregate.envelope.journalHeadHash);
}
assert.equal(boundaryReceipt.matchBindingHash, sourceEnvelope.matchBindingHash);

// No in-flight paid request may be silently replaced by a new Provider session.
const providerStatuses = {};
for (const side of ["player1", "player2"]) {
  const db = new DatabaseSync(path.join(sourceDirectory, "seats", side,
    "provider/provider-attempts.sqlite"), { readOnly: true });
  try {
    const pending = db.prepare("SELECT attempt_id,status FROM sc_provider_attempts "
      + "WHERE status IN ('reserved','dispatched')").all();
    assert.equal(pending.length, 0, "preserve unresolved paid attempts before version continuation");
    providerStatuses[side] = db.prepare("SELECT status,count(*) count FROM "
      + "sc_provider_attempts GROUP BY status").all();
  } finally { db.close(); }
}
let recipe = null;
let selectedRoster = null;
if (sourcePrivate.plannedMode === 'decision_workflow') {
  const accepted=JSON.parse(await readFile(path.join(credentialDirectory,'decision-pregame-snapshot.json'),'utf8'));
  assert.equal(accepted.plan.planHash,sourcePrivate.plannedPlanHash);
  assert.equal(accepted.workflowId,sourcePrivate.plannedSessionId);
  assert.equal(accepted.draftRevision,sourcePrivate.decisionDraftRevision);
  selectedRoster=accepted.candidateInput;
} else if (sourcePrivate.plannedMode === "agent_selected_teach") {
  const snapshot = JSON.parse(await readFile(path.join(credentialDirectory,
    "agent-selected-pregame-snapshot.json"), "utf8"));
  assert.equal(snapshot.plan.planHash, sourcePrivate.plannedPlanHash);
  selectedRoster = snapshot.selectedCandidateInput;
} else if (sourcePrivate.plannedSessionId) {
  const argument = process.argv.find(value => value.startsWith("--roster-plan-data-directory="));
  assert(argument, "fixed-plan continuation needs its original plan workspace");
  const dataDirectory = path.resolve(argument.slice("--roster-plan-data-directory=".length));
  assert(dataDirectory.startsWith(path.join(root, "build") + path.sep));
  const session = await loadPregameResumeDraftV1({ dataDirectory,
    sessionId: sourcePrivate.plannedSessionId, expectedPlanHash: sourcePrivate.plannedPlanHash });
  selectedRoster = session.candidates.find(entry => entry.candidate.candidateId
    === session.plan.rosterCandidate.candidateId)?.candidateInput;
  assert(selectedRoster);
}
if (selectedRoster) {
  const selected = selectedRoster;
  recipe = { factionRecordKey: selected.factionRecordKey,
    tacticalCardRecordKeys: selected.tacticalCardRecordKeys,
    units: selected.units.map(unit => ({ unitInstanceId: unit.unitInstanceId,
      recordKey: unit.recordKey, compositionKind: unit.compositionKind,
      upgradeNames: unit.upgrades.map(upgrade => upgrade.upgradeName) })) };
}
// Reuse the actual Web factory, including its dataSnapshot adapter; the lower
// standard-room factory intentionally has a different artifact identity.
const fixture=await createTicket20HumanAgentDemoFixtureV1({
 root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root}),roomId,
 roomProfile:'standard_2000_live',currentProductRuntimeVariant:'singleton_identity_v6',
 mapConfiguration:sourcePrivate.mapConfiguration,
 standard2000Recipes:{...sourcePrivate.referenceArmyRecipes,...(recipe?{player1:recipe}:{})},
 armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,
 attachBot:false,autoDrive:false,issueHumanRecovery:false});
const initialStateAuthority=fixture.initialStateAuthority;
for(const kind of ['sourceSnapshot','dataSnapshot','geometryArtifact']) {
 const dep=initialStateAuthority.dependencies[kind],old=sourceEnvelope.matchBinding.dependencies[kind];
 assert.equal(dep.artifactId,old.artifactId,'same frozen '+kind);
 assert.equal(hash(dep.content),old.contentHash,'same frozen content '+kind);
}
const targetRulesRuntime=fixture.rulesRuntime;
assert.notEqual(targetRulesRuntime.descriptor.runtimeHash,sourceEnvelope.matchBinding.rulesRuntimeBinding.runtimeHash);
const projected={state:structuredClone(acceptedState),repairs:[]};
const live = state => state.pieces.filter(piece => piece.isOnField === true
  && piece.isDestroyed !== true && Number(piece.currentModels || 0) > 0);
assert.deepEqual(live(projected.state), live(acceptedState));
const boundaryOutcome = summarizeStarcraftTmgAppliedOutcomeV1({ receipt: boundaryReceipt,
  candidateId: boundaryReceipt.proposal?.domainId || null });
const proof = {
  schemaVersion: UNCHANGED_RUNTIME_CONTINUATION_SCHEMA,
  recoveryKind: UNCHANGED_RUNTIME_CONTINUATION_KIND, sourceRoomId: roomId,
  sourceCurrentStateRevision: sourceAggregate.stateRevision,
  sourceStateRevision: acceptedRevision,
  sourceStateHash: boundaryReceipt.postStateHash,
  ...(savedBoundary ? { boundarySelection: "signed_historical_revision_v1",
    excludedFirstStateRevision: acceptedRevision + 1, excludedReceiptHashes,
    savedBoundaryFileHash: hash(savedBoundary) } : {}),
  sourceJournalHeadHash: journalHash, sourceMatchBindingHash: sourceEnvelope.matchBindingHash,
  sourceApplyingSeatKey: boundaryReceipt.applyingSeatKey,
  sourceBoundaryOutcome: { resultSummary: boundaryOutcome.resultSummary,
    observedSignals: boundaryOutcome.observedSignals,
    unitIntentResults: boundaryOutcome.unitIntentResults },
  sourceAcceptedReceiptCount: acceptedRevision,
  oldRulesRuntimeHash: sourceEnvelope.matchBinding.rulesRuntimeBinding.runtimeHash,
  newRulesRuntimeHash: targetRulesRuntime.descriptor.runtimeHash,
  entireGameStateUnchanged: true,
  sourceLivePiecesHash: hash(live(acceptedState)),
  targetLivePiecesHash: hash(live(projected.state)), physicalLiveBoardUnchanged: true,
  projectedStateHash: hash(projected.state), originalAcceptedHistoryPreserved: true,
  ...(sourceAggregate.envelope.state.officialRulesVersionFork ? {
    sourceForkProvenance: sourceAggregate.envelope.state.officialRulesVersionFork } : {}),
  sameLogicalRoomId: true, oldJournalCopied: false, oldHistoryEdited: false,
  replayedReceiptCount: 0, providerCalls: 0,
  rosterRegenerated: false, planRegenerated: false, mapRegenerated: false, trainingTruth: false,
};
const state = { ...projected.state, officialRulesVersionFork: proof };
const authorityBody = { ...initialStateAuthority, state,
  setupId: `${initialStateAuthority.setupId}:unchanged-runtime-continuation`,
  compositionEvidence: { unchangedRuntimeContinuation: proof }, trainingTruth: false };
delete authorityBody.receiptHash;
await mkdir(path.dirname(targetDirectory), { recursive: true });
await mkdir(targetDirectory, { mode: 0o700, recursive: true });
async function saveOnce(filename, value) {
  const prior = await readFile(filename, "utf8").then(JSON.parse, error => { if(error.code === "ENOENT") return null; throw error; });
  if (prior) { assert.equal(hash(prior), hash(value), "saved recovery artifact changed"); return; }
  await writeFile(filename, JSON.stringify(value), {mode:0o600, flag:"wx"});
}
const targetStore = createSqliteStarcraftTmgRoomStore({ filename: path.join(targetDirectory,
  "room.sqlite"), privatePayloadCodec: codec });
try {
  const targetEngine = createStarcraftTmgAuthoritativeEngine({rulesRuntime: targetRulesRuntime, refereeCrypto});
  const targetRoomRuntime = createStarcraftTmgRoomRuntime({
    authorityEngine: targetEngine, roomStore: targetStore, checkpointInterval: 8,
    characterReleaseChannel: "development_internal" });
  const existingPrivate = await readFile(path.join(targetDirectory,"fork-private.json"),"utf8").then(JSON.parse,error=>{if(error.code==="ENOENT")return null;throw error;});
  const created = existingPrivate ? {ok:true,credentials:existingPrivate.resumeCredentials} : await targetRoomRuntime.createRoom({ roomId,
    title: "StarCraft TMG · same-game runtime continuation",
    gameId: "starcraft-tmg", productionRoom: false,
    surfaceMode: "agent_agent_live_evidence", serverSeatPlan: authorityBody.serverSeatPlan,
    initialStateAuthority: { ...authorityBody, receiptHash: hash(authorityBody) } });
  assert(created.ok && created.credentials.human?.seatToken && created.credentials.bot?.seatToken);
  // Save partial credentials before any following admission failure. Never
  // manufacture another game or erase this target just to retry a consumer.
  const privateRecord = { sourceDirectory, sourceRoomId: roomId, targetRoomId: roomId,
    recoveryKind: proof.recoveryKind, resumeCredentials: created.credentials,
    storeEncryptionKeyBase64: sourcePrivate.storeEncryptionKeyBase64,
    refereePrivateKeyPem: sourcePrivate.refereePrivateKeyPem,
    refereePublicKeyPem: sourcePrivate.refereePublicKeyPem,
    refereeHmacSecret: sourcePrivate.refereeHmacSecret };
  await saveOnce(path.join(targetDirectory, "fork-private.json"), privateRecord);
  await saveOnce(path.join(targetDirectory, "source-boundary-receipt.private.json"), boundaryReceipt);
  await saveOnce(path.join(targetDirectory, "source-boundary-state.private.json"), acceptedState);
  const aggregate = await targetStore.loadRoom(roomId);
  assert.equal(aggregate.stateRevision, 0);
  assert.deepEqual(aggregate.envelope.state, state, "only unchanged state plus explicit version provenance is admissible");
  registerResumedMatchDependencies(targetEngine, aggregate.envelope.matchBinding, initialStateAuthority, targetRulesRuntime);
  const replay = await targetRoomRuntime.replayRoom({ roomId });
  assert(replay.ok && replay.matchesCurrent, JSON.stringify(replay.ok ? {matchesCurrent:replay.matchesCurrent} : replay));
  const token = created.credentials[state.activeSideKey === "player1" ? "human" : "bot"].seatToken;
  const legal = await targetRoomRuntime.legalSpace({ roomId, seatToken: token });
  assert(legal.ok, legal.reason);
  const candidate = legal.legalSpace.finiteActions[0];
  let previewed = false;
  if (candidate) {
    const preview = await targetRoomRuntime.previewAction({ roomId, seatToken: token,
      proposal: { kind: "finite", actionKey: candidate.actionKey },
       expectedLegalSpaceHash: legal.legalSpace.legalSpaceHash,
       expectedMatchBindingHash: aggregate.envelope.matchBindingHash,
       expectedStateRevision: aggregate.stateRevision, expectedStateHash: aggregate.envelope.stateHash });
    assert(preview.ok, preview.reason);
    previewed = true;
  }
  const progress = JSON.parse(await readFile(path.join(sourceDirectory, "progress.json"), "utf8"));
  const report = { ...proof, targetRoomId: roomId, targetStateRevision: 0,
    targetStateHash: aggregate.envelope.stateHash,
    targetMatchBindingHash: aggregate.envelope.matchBindingHash,
    targetRulesRuntimeHash: targetRulesRuntime.descriptor.runtimeHash,
    targetRulesRuntimeVariant: "singleton_identity_v6", targetReplayMatchesCurrent: true,
    finiteCandidateCount: legal.legalSpace.finiteActions.length,
    parameterDomainCount: legal.legalSpace.parameterDomains.length,
    previewedWithoutApply: previewed, targetGameActionsApplied: 0,
    frozenSourceEstimatedCostCny: progress.estimatedCostCny,
    providerStatuses, productionRoomEligible: false,
    memoryAndHostAdmissionPending: true };
  await writeFile(path.join(targetDirectory, "fork-receipt.json"), JSON.stringify(report, null, 2),
    { mode: 0o600, flag: "wx" });
  assert(isOfficialUnchangedRuntimeContinuationV1(report));
  if(sourcePrivate.plannedMode==='decision_workflow')await copyFile(path.join(credentialDirectory,'decision-pregame-snapshot.json'),path.join(targetDirectory,'decision-pregame-snapshot.json'));
  const finalDb=new DatabaseSync(path.join(sourceDirectory,'room.sqlite'),{readOnly:true});
  assert.equal(finalDb.prepare('select aggregate_cipher from sc_rooms where room_id=?').get(roomId).aggregate_cipher,sourceCipher);finalDb.close();
  console.log(JSON.stringify({status:'passed',targetDirectory,sourceStateRevision:report.sourceStateRevision,targetStateRevision:0,
    physicalLiveBoardUnchanged:true,entireGameStateUnchanged:true,originalWrites:0,providerCalls:0,memoryAndHostAdmissionPending:true}));
} catch(error) {
  await writeFile(path.join(targetDirectory,"recovery-failure-"+Date.now()+".json"), JSON.stringify({code:error.code||null,message:String(error.message).slice(0,5000),stack:String(error.stack).slice(0,7000)},null,2));
  throw error;
} finally { targetStore.close(); }
const unchanged = new DatabaseSync(path.join(sourceDirectory, "room.sqlite"), { readOnly: true });
try { assert.equal(unchanged.prepare("SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?")
  .get(roomId).aggregate_cipher, sourceCipher, "original accepted Room must not change"); }
finally { unchanged.close(); }
