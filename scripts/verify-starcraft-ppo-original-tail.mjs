import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate, replaySampledDecision, seatSamplingStreams, verifyPolicy } from '../packages/ppo/actor-critic-v1.mjs';
import { projectStarcraftTmgStateForViewerV3 as project } from '../packages/room-runtime/in-memory-room-v1.mjs';
import { encodeVisibleDecision } from '../packages/ppo/decision-port-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, knowledgeAtEnvelope,
  verifyPpoSignedProposal } from './support/starcraft-ppo-v31-host-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const [archiveFile, campaignDir] = process.argv.slice(2);
assert.ok(campaignDir);
const read = async file => JSON.parse(await fs.readFile(file,'utf8'));
const lines = async file => (await fs.readFile(file,'utf8')).trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const proof = await read(archiveFile), dir = path.dirname(archiveFile), directory = proof.baseSnapshot;
const roomId = proof.room, policy = await read(path.join(directory,'behavior-checkpoint.json'));
verifyPolicy(policy);
const jobs = await read(path.join(campaignDir,'explore.json'));
const job = jobs.find(j => j.id === proof.job);
assert.equal(policy.freeze.rosterPairHash,job.pairHash);
const streams = seatSamplingStreams(job.seed);
const prior = await lines(path.join(directory,'samples.ndjson'));
const tail = await lines(path.join(dir,'samples-tail.private.ndjson'));
assert.equal(prior.length,proof.baseRevision);
assert.equal(tail.length,proof.accepted.length + proof.pendingSamples);
for (const [i,s] of [...prior,...tail].entries()) {
  assert.equal(s.stateRevision,i); assert.equal(s.policyId,policy.policyId);
  assert.equal(hash(s.observation),s.observationHash);
  replaySampledDecision(policy,s.observation,streams[s.toPlay],s);
}
const rows = (await lines(path.join(dir,'original-rows.private.ndjson'))).filter(r => r.receipt);
assert.equal(rows.length,proof.accepted.length);
const loaded = await loadPpoV31Inputs(fileURLToPath(new URL('../',import.meta.url)));
const host = await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try {
  const {engine,store} = host.native;
  let {envelope} = await store.loadOwnedRoom(roomId);
  assert.equal(envelope.stateRevision,proof.baseRevision);
  for (const [i,{sequence,receipt}] of rows.entries()) {
    const sample = tail[i], link = proof.accepted[i];
    assert.equal(sequence,link.sequence);
    assert.equal(envelope.stateHash,sample.stateHash);
    assert.equal(receipt.applyingSeatKey,sample.toPlay);
    verifyPpoSignedProposal(host,envelope,sample,receipt);
    const result = engine.replay({initialEnvelope:envelope,journal:[receipt],reuseVerifiedPrefix:false});
    assert.ok(result.ok,result.reason);
    envelope = result.envelope;
    assert.equal(envelope.stateRevision,link.revision);
    assert.equal(envelope.stateHash,link.stateHash);
    assert.equal(envelope.journalHeadHash,link.receiptHash);
  }
  let pending = null;
  if (proof.pendingSamples) {
    assert.equal(proof.pendingSamples,1);
    const s = tail.at(-1);
    assert.equal(s.stateRevision,envelope.stateRevision); assert.equal(s.stateHash,envelope.stateHash);
    const space = engine.legalSpace(envelope,{sideKey:s.toPlay,internalServerAuthority:true});
    assert.equal(space.legalSpaceHash,s.legalSpaceHash);
    const menu = enumeratePpoCandidates(host.rulePort,envelope,space,policy.freeze.candidateVersion);
    assert.deepEqual(menu.candidates.map(x=>x.key),s.candidateOrder);
    assert.deepEqual(menu.candidates.map(x=>x.proposal),s.candidateProposals);
    const projection = {viewer:{seatKey:s.toPlay},room:{stateRevision:s.stateRevision,stateHash:s.stateHash},
      state:project(envelope.state,s.toPlay)};
    const obs = encodeVisibleDecision({roomProjection:projection,legalSpace:space,candidates:menu.candidates,
      freeze:policy.freeze,knowledge:knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,policy.freeze.candidateVersion)});
    assert.deepEqual(obs,s.observation);
    const output = evaluate(policy,obs);
    assert.ok(Math.abs(output.value-s.oldValue)<1e-10);
    assert.ok(Math.abs(output.logProbabilities[s.actionIndex]-s.oldLogProb)<1e-10);
    pending = {revision:s.stateRevision,seat:s.toPlay,decision:s.semantic.actionType,
      candidateCount:menu.candidates.length,observationHash:s.observationHash,proposalHash:hash(s.proposal)};
  }
  const report = {room:roomId,job:job.id,seed:job.seed,policyId:policy.policyId,baseRevision:proof.baseRevision,
    replayedOriginalReceipts:rows.length,through:envelope.stateRevision,stateHash:envelope.stateHash,
    receiptHash:envelope.journalHeadHash,validatedSamplingDraws:prior.length+tail.length,pending,
    fullRoomRecovered:false,trainingTruth:false};
  await atomicWrite(path.join(dir,'native-replay.public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
} finally {host.native.close();}
