import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openPpoV31Room,loadPpoV31Inputs,enumeratePpoCandidates,knowledgeAtEnvelope,verifyPpoSignedProposal} from './support/starcraft-ppo-v31-host-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {projectOfficialFriendlyLostSupplyV1} from '../packages/rule-atoms/official-friendly-lost-supply-threshold-v1.mjs';
import {resolveStarcraftTmgEffectiveActingSideV1} from '../packages/online-agent-session/effective-acting-side-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {evaluate,replaySampledDecision,seatSamplingStreams} from '../packages/ppo/actor-critic-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),[roomArg,outputArg]=process.argv.slice(2);
const directory=path.resolve(roomArg),roomId=path.basename(directory),jobId=path.basename(path.dirname(directory));
const campaign=path.dirname(path.dirname(path.dirname(directory))),read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const job=(await read(path.join(campaign,'explore.json'))).find(j=>j.id===jobId);
const old=await read(path.join(directory,'failure.public.json')),policy=await read(path.join(directory,'behavior-checkpoint.json'));
const rejection=JSON.parse(old.message.slice('HOST_DRIVE_REJECTED:'.length));
assert.equal(rejection.reason,'FRIENDLY_LOST_SUPPLY_NEW_UNIT_BASELINE_REQUIRED');
assert.equal(old.infrastructureFailure,true);assert.equal(policy.freeze.rosterPairHash,job.pairHash);
const steps=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').map(JSON.parse);
const loaded=await loadPpoV31Inputs(root),host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',
  readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
function view(envelope,seat){
  const roomProjection={viewer:{seatKey:seat},room:{stateHash:envelope.stateHash,stateRevision:envelope.stateRevision},state:project(envelope.state,seat)};
  return {roomProjection,knowledge:knowledgeAtEnvelope(envelope,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion)};
}
function decision(envelope,seat){
  const legalSpace=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:seat});
  const menu=enumeratePpoCandidates(host.rulePort,envelope,legalSpace,policy.freeze.candidateVersion);
  const obs=encodeVisibleDecision({...view(envelope,seat),freeze:policy.freeze,legalSpace,candidates:menu.candidates});
  return {legalSpace,menu,obs};
}
try{
  const b=await host.native.store.loadReplayBundle(roomId),head=b.currentAggregate.envelope;
  const journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
  assert.equal(head.stateRevision,old.sampledDecisions);assert.equal(journal.length,steps.length);assert.equal(journal.length,head.stateRevision);
  const progress=await read(path.join(directory,'progress.public.json'));
  assert.equal(progress.revision,head.stateRevision);assert.equal(progress.replayMatches,true);assert.equal(progress.stateHash,head.stateHash);
  assert.equal(progress.receiptHash,journal.at(-1).journalHash);
  const born=head.state.pieces.filter(p=>p.isMorphed && p.officialUnitRecordKey==='army_units:ravager');
  assert.ok(born.length);const checked=[];
  for(const p of born){
    const loss=projectOfficialFriendlyLostSupplyV1({state:head.state,sideKey:p.sideKey}).units.find(u=>u.pieceId===p.id);
    assert.ok(loss && loss.initialSupply===1 && loss.lostSupply===loss.initialSupply-loss.currentSupply);
    for(const seat of ['player1','player2']){
      const {knowledge}=view(head,seat);
      assert.ok(knowledge.refs.has(p.id) && p.models.every(m=>knowledge.refs.has(m.id)));
      assert.equal(knowledge.observation.sides.self.lostSupply,projectOfficialFriendlyLostSupplyV1({state:head.state,sideKey:seat}).totalLostSupply);
      assert.equal(knowledge.observation.sides.opponent.lostSupply,null);
    }
    checked.push({initialSupply:loss.initialSupply,currentSupply:loss.currentSupply,lostSupply:loss.lostSupply});
  }
  const seat=resolveStarcraftTmgEffectiveActingSideV1(head.state).sideKey;
  const next=decision(head,seat);assert.ok(next.menu.coverage.every(r=>r.accepted>0 && !r.unsampledChoices?.length));
  assert.ok(evaluate(policy,next.obs).probabilities.every(p=>p>0 && Number.isFinite(p)));
  console.log(JSON.stringify({revision:head.stateRevision,bothViewsRecovered:true,checked,options:next.menu.candidates.length}));
  let envelope=b.initialEnvelope;const streams=seatSamplingStreams(job.seed);
  for(const [i,step] of steps.entries()){
    const receipt=journal[i],{legalSpace,menu,obs}=decision(envelope,step.toPlay);
    assert.equal(step.policyId,policy.policyId);assert.equal(step.legalSpaceHash,legalSpace.legalSpaceHash);
    assert.equal(receipt.applyingSeatKey,step.toPlay);verifyPpoSignedProposal(host,envelope,step,receipt,legalSpace);
    assert.deepEqual(menu.candidates.map(c=>c.proposal),step.candidateProposals);
    assert.equal(hash(obs),step.observationHash);assert.deepEqual(obs,step.observation);
    replaySampledDecision(policy,obs,streams[step.toPlay],step);
    const r=host.native.engine.replay({initialEnvelope:envelope,journal:[receipt]});assert.ok(r.ok,r.reason);envelope=r.envelope;
    console.log(JSON.stringify({verified:i+1}));
  }
  assert.equal(envelope.stateHash,head.stateHash);assert.equal(envelope.journalHeadHash,head.journalHeadHash);
  const proof={kind:'verified_morph_supply_projection_recovery_v1',jobId,roomId,previousFailureHash:hash(old),revision:head.stateRevision,
    stateHash:head.stateHash,receiptHash:progress.receiptHash,verifiedPrefixSteps:steps.length,allDomainsRepresented:true,
    bothSeatProjectionsVerified:true,checked,successorChoices:next.menu.candidates.length,trainingTruth:false};
  await atomicWrite(path.resolve(outputArg),JSON.stringify(proof,null,2)+'\n');
}finally{host.native.close();}
