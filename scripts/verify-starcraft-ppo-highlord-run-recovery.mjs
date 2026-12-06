import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {evaluate, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {WRATH} from '../packages/source-data/official-alarak-source-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {enumeratePpoCandidates, knowledgeAtEnvelope, loadPpoV31Inputs, openPpoV31Room, verifyPpoSignedProposal} from './support/starcraft-ppo-v31-host-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [sourceArg, snapshotArg, outputArg, mode] = process.argv.slice(2);
assert.ok(mode === undefined || mode === '--rebuild-state' || mode === '--reuse-diagnostic-checkpoint');
assert.ok(sourceArg && snapshotArg && outputArg, 'supply original Room, snapshot Room and report path');
const source = path.resolve(sourceArg), directory = path.resolve(snapshotArg);
if (mode) assert.notEqual(directory, source, 'reconstruction requires a separate room directory');
const roomId = path.basename(source), jobId = path.basename(path.dirname(source));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
assert.equal(path.basename(directory), roomId);
const failure = await read(path.join(source, 'failure.public.json'));
const gap = await read(path.join(source, 'candidate-gap-r' + failure.sampledDecisions + '.public.json'));
const policy = await read(path.join(mode ? source : directory, 'behavior-checkpoint.json'));
const pair = await read(path.join(source, 'roster-pair.json'));
assert.deepEqual(policy, await read(path.join(source, 'behavior-checkpoint.json')));
assert.equal(failure.infrastructureFailure, true);
assert.equal(gap.revision, failure.sampledDecisions);
verifyPolicy(policy);
const loaded = await loadPpoV31Inputs(root);
const host = await openPpoV31Room({loaded, directory, roomId, matchId: roomId + '-chance', readOnly: mode !== '--rebuild-state',
  sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion, rosterPair: pair});
const {engine, store} = host.native;

// Recover a diagnostic state from the actual policy records when the old disk
// head cannot be opened. Only original receipts count as original signatures.
async function rebuild(aggregate) {
  assert.deepEqual(host.freeze, policy.freeze);
  const progress = await read(path.join(source, 'progress.public.json'));
  assert.equal(progress.stateHash, gap.stateHash);
  assert.equal(progress.revision, gap.revision);
  const records = (await fs.readFile(path.join(source, 'samples.ndjson'), 'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(records.length, gap.revision);
  const original = openWave3EngineeringStoreV1({directory: source, filename: 'room.sqlite', readOnly: true});
  const receipts = new Map();
  try {
    await assert.rejects(() => original.loadOwnedRoom(roomId), e => e.code === 'ERR_SQLITE_ERROR' && [10,11].includes(e.errcode & 255));
    const database = new DatabaseSync(path.join(source,'room.sqlite'),{readOnly:true});
    let head;
    try { head=database.prepare('SELECT state_revision,private_sequence FROM sc_rooms WHERE room_id=?').get(roomId); }
    finally { database.close(); }
    assert.equal(head.state_revision,gap.revision);
    for (let sequence=1;sequence<=head.private_sequence;sequence++) {
      let entry;
      try { entry = await original.loadPrivateJournalEntryAt(roomId, sequence); }
      catch (error) { if (error.code !== 'ERR_SQLITE_ERROR' || ![10,11].includes(error.errcode & 255)) throw error; continue; }
      if (!entry) continue;
      if (entry.payload.type === 'accepted_transition') {
        const r = entry.payload.payload.receipt;
        assert.ok(!receipts.has(r.preStateRevision));
        receipts.set(r.preStateRevision,r);
      }
    }
  } finally { original.close(); }
  let envelope=host.initial, originalSigned=0, recomputed=0;
  const detachedReceipts=[];
  for (const [i,step] of records.entries()) {
    assert.equal(step.policyId,policy.policyId);
    assert.equal(step.stateRevision,i);
    assert.equal(step.matchBindingHash,envelope.matchBindingHash);
    assert.equal(step.stateHash,envelope.stateHash);
    assert.equal(hash(step.observation),step.observationHash);
    assert.deepEqual(step.proposal,step.candidateProposals[step.actionIndex]);
    const r=receipts.get(i);
    if(r && r.previousJournalHash===envelope.journalHeadHash){
      assert.equal(r.applyingSeatKey,step.toPlay);
      verifyPpoSignedProposal(host,envelope,step,r);
      const result=engine.replay({initialEnvelope:envelope,journal:[r],reuseVerifiedPrefix:false});
      assert.ok(result.ok,result.reason);envelope=result.envelope;originalSigned++;
    } else {
      if(r){
        // A recomputed action has a new lease and receipt. Keep that chain
        // intact and replay the saved proposal instead of splicing the old signature.
        assert.ok(recomputed>0, 'original receipt chain broke before any missing receipt');
        assert.equal(r.preStateHash,step.stateHash);
        assert.equal(r.postStateHash,records[i+1]?.stateHash ?? gap.stateHash);
        detachedReceipts.push(i+1);
      }
      const legal=engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
      assert.equal(legal.legalSpaceHash,step.legalSpaceHash);
      envelope=applyAndReplayPpoBranch({engine,aggregate,start:envelope,legal,proposal:step.proposal,actor:step.toPlay,purpose:'rebuild-highlord-state'});
      recomputed++;
    }
    assert.equal(envelope.stateRevision,i+1);
    assert.equal(envelope.stateHash,records[i+1]?.stateHash ?? gap.stateHash,'reconstruction diverged after action '+(i+1));
    await atomicWrite(path.join(directory,'state-recovery-progress.public.json'),JSON.stringify({
      through:i+1,originalSigned,recomputed,detachedReceipts,stateHash:envelope.stateHash,trainingTruth:false})+'\n');
  }
  return {envelope, prefixRecovery:{originalSigned,recomputed,detachedReceipts,verifiedStateHashes:records.length,trainingTruth:false}};
}

function view(envelope, seat) {
  const roomProjection = {viewer: {seatKey: seat}, room: {roomId, stateHash: envelope.stateHash, stateRevision: envelope.stateRevision},
    matchBinding: {bindingHash: envelope.matchBindingHash}, state: project(envelope.state, seat)};
  const knowledge = knowledgeAtEnvelope(envelope, roomProjection, loaded.inputs.dataset, policy.freeze.candidateVersion);
  return {roomProjection, knowledge};
}
function decision(envelope, seat) {
  const legalSpace = engine.legalSpace(envelope, {internalServerAuthority: true, sideKey: seat});
  const menu = enumeratePpoCandidates(host.rulePort, envelope, legalSpace, policy.freeze.candidateVersion);
  const input = view(envelope, seat);
  let facts;
  const observation = encodeVisibleDecision({...input, legalSpace, candidates: menu.candidates, freeze: policy.freeze,
    onVisibleContext: value => { facts = value; }});
  assert.ok(menu.coverage.every(row => row.accepted > 0));
  return {...input, legalSpace, menu, observation, facts};
}
function verifyClosedRunVisibility(envelope, seat, observed) {
  const other = seat === 'player1' ? 'player2' : 'player1';
  assert.equal(observed.knowledge.observation.sides.opponent.availableSupply, null);
  assert.equal(observed.knowledge.observation.sides.opponent.lostSupply, null);
  const reserve = envelope.state.pieces.find(piece => piece.sideKey === other && piece.isInReserves
    && !piece.isOnField && piece.models?.length && !observed.knowledge.refs.has(piece.models[0].id));
  if (!reserve) return {opponentSupplyHidden: true, hiddenReservePresent: false};
  const state = structuredClone(envelope.state);
  const model = state.pieces.find(piece => piece.id === reserve.id).models[0];
  model.baseRotationDegrees = (Number(model.baseRotationDegrees || 0) + 90) % 360;
  const changed = {...envelope, state, stateHash: hash(state)};
  assert.notEqual(changed.stateHash, envelope.stateHash);
  const rebuilt = decision(changed, seat);
  assert.deepEqual(rebuilt.menu.candidates.map(c => c.proposal), observed.menu.candidates.map(c => c.proposal));
  assert.deepEqual(rebuilt.observation, observed.observation);
  const originalPolicy = evaluate(policy, observed.observation);
  const changedPolicy = evaluate(policy, rebuilt.observation);
  assert.deepEqual(changedPolicy.probabilities, originalPolicy.probabilities);
  assert.equal(changedPolicy.value, originalPolicy.value);
  assert.notDeepEqual(view(changed, other).knowledge.observation, view(envelope, other).knowledge.observation);
  return {opponentSupplyHidden: true, hiddenReservePresent: true, ownerObservationChanged: true,
    actingSeatMenuAndObservationIdentical: true, probabilitiesAndValueIdentical: true};
}
function applyAndReplay(envelope, legal, proposal, auth, lease, key) {
  const preview = engine.preview({envelope, proposal, seatAuthority: auth, expectedStateRevision: envelope.stateRevision,
    expectedStateHash: envelope.stateHash, expectedMatchBindingHash: envelope.matchBindingHash, expectedLegalSpaceHash: legal.legalSpaceHash});
  assert.ok(preview.ok, JSON.stringify(preview.rejection));
  const confirm = engine.confirmPreview({envelope, preview: preview.preview, seatAuthority: auth});
  assert.ok(confirm.ok);
  const result = engine.apply({envelope, preview: preview.preview, confirmation: confirm.confirmation, seatAuthority: auth,
    controlLease: lease, expectedStateRevision: envelope.stateRevision, idempotencyKey: key});
  assert.ok(result.ok, JSON.stringify(result.rejection));
  const replay = engine.replay({initialEnvelope: envelope, journal: [result.receipt]});
  assert.ok(replay.ok, replay.reason);
  assert.equal(replay.envelope.journalHeadHash, result.envelope.journalHeadHash);
  assert.equal(replay.envelope.stateHash, result.envelope.stateHash);
  return replay.envelope;
}

// Persist only the reconstructed branch position. The original Room and its
// signatures are never replaced. A checkpoint-only run cannot attest how
// many of the preceding transitions had their original signatures.
async function diagnosticBranchStart(aggregate) {
  const file = path.join(directory, 'reconstructed-highlord-checkpoint.private.json');
  let prefixRecovery;
  if (mode === '--rebuild-state') {
    const result = await rebuild(aggregate);
    prefixRecovery = result.prefixRecovery;
    const signed = engine.createCheckpoint(result.envelope);
    assert.ok(signed.ok, JSON.stringify(signed.rejection));
    await atomicWrite(file, JSON.stringify(signed.checkpoint) + '\n');
  }
  const checkpoint = await read(file);
  assert.equal(checkpoint.roomId, roomId);
  assert.equal(checkpoint.matchBindingHash, host.initial.matchBindingHash);
  assert.equal(checkpoint.stateRevision, gap.revision);
  assert.equal(checkpoint.stateHash, gap.stateHash);
  assert.deepEqual(host.freeze, policy.freeze);
  const restored = engine.replay({initialEnvelope: host.initial, checkpoint, journal: [], reuseVerifiedPrefix: false});
  assert.ok(restored.ok, JSON.stringify(restored.rejection ?? restored.reason));
  assert.equal(restored.envelope.journalHeadHash, checkpoint.journalHeadHash);
  return {envelope: restored.envelope, prefixRecovery, diagnosticCheckpointHash: checkpoint.checkpointHash};
}
try {
  const aggregate = await store.loadOwnedRoom(roomId), seat = gap.seat;
  const {envelope,prefixRecovery,diagnosticCheckpointHash} = mode ? await diagnosticBranchStart(aggregate) : aggregate;
  assert.equal(envelope.stateHash, gap.stateHash);
  assert.equal(envelope.stateRevision, gap.revision);
  const choice = decision(envelope, seat);
  const missing = gap.missing.find(row => row.definitionId === WRATH);
  assert.ok(missing);
  const domain = choice.legalSpace.parameterDomains.find(row => row.domainId === missing.domainId);
  assert.equal(domain.effectKind, 'grant_run');
  const options = choice.menu.candidates.filter(row => row.proposal.domainId === domain.domainId);
  const payments = domain.parameterSchema.friendlyDamagePayment.enum;
  assert.ok(payments.length);
  assert.deepEqual(options.map(row => row.proposal.parameters.friendlyDamagePayment).sort(), [...payments].sort());
  const auth = Object.values(aggregate.grants).find(row => row.authority.seatKey === seat).authority;
  const lease = engine.issueControlLease({seatAuthority: auth, sessionId: 'verify-highlord-run', leaseFence: 1});
  assert.throws(() => host.rulePort.instantiate(envelope.state, domain, {friendlyDamagePayment: 'unavailable donor'}, {matchBinding: envelope.matchBinding}));
  const outcomes = [], distances = new Set(), probabilities = evaluate(policy, choice.observation).probabilities;
  for (const option of options) {
    const [donorId, ...modelIds] = option.proposal.parameters.friendlyDamagePayment.split(' / ');
    const donor = choice.knowledge.refs.get(donorId);
    assert.ok(donor?.startsWith('self/unit/'));
    assert.ok(modelIds.every(id => choice.knowledge.refs.get(id)?.startsWith(donor + '/model/')));
    const after = applyAndReplay(envelope, choice.legalSpace, option.proposal, auth, lease, 'donor-' + outcomes.length);
    const grant = after.state.pendingOfficialHighlordRun;
    assert.equal(grant.pieceId, domain.pieceId);
    assert.equal(grant.round, after.state.round);
    assert.equal(grant.phase, after.state.phase);
    assert.ok([4, 6].includes(grant.distanceInches));
    const other = seat === 'player1' ? 'player2' : 'player1';
    assert.equal(view(after, other).knowledge.ownHighlordRunUnitId, undefined);
    const outcome = {donor, casualtyCount: modelIds.length, distanceInches: grant.distanceInches, postStateHash: after.stateHash,
      probability: probabilities[choice.menu.candidates.indexOf(option)]};
    if (!distances.has(grant.distanceInches)) {
      const run = decision(after, seat), actor = run.knowledge.refs.get(grant.pieceId);
      assert.equal(run.knowledge.ownHighlordRunUnitId, grant.pieceId);
      assert.deepEqual(run.facts.highlordRun, {unit: actor, maxDistanceMilliInches: grant.distanceInches * 1000});
      const moves = run.menu.candidates.filter(row => row.semantic.actionType === 'run');
      assert.ok(moves.length);
      const move = moves.find(row => row.proposal.parameters?.path?.length > 1) ?? moves[0];
      const final = applyAndReplay(after, run.legalSpace, move.proposal, auth, lease, 'consume-run-' + outcomes.length);
      assert.equal(final.state.pendingOfficialHighlordRun, undefined);
      outcome.followup = {encodedActor: actor, nativeOptions: moves.length, finalStateHash: final.stateHash};
      if (run.knowledge.observation.mode === 'closed') outcome.followup.visibility = verifyClosedRunVisibility(after, seat, run);
      distances.add(grant.distanceInches);
    }
    outcomes.push(outcome);
    console.log(JSON.stringify(outcome));
  }
  const proof = {jobId, roomId, revision: gap.revision, stateHash: gap.stateHash, previousFailureHash: hash(failure),
    previousGapHash: hash(gap), allDomainsRepresented: true, bothSeatVisibilityChecked: true, allNativePayments: payments.length,
    followupDistancesInches: [...distances], outcomes, ...(prefixRecovery ? {prefixRecovery} : {}),
    ...(diagnosticCheckpointHash ? {diagnosticCheckpointHash, usedReconstructedState: true} : {}), trainingTruth: false};
  await atomicWrite(path.resolve(outputArg), JSON.stringify(proof, null, 2) + '\n');
} finally { host.native.close(); }
