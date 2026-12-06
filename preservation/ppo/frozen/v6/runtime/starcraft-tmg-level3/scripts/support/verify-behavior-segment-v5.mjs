import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {loadBehaviorSegment} from '../../packages/ppo/behavior-segment-v5.mjs';
import {seatSamplingStreams,replaySampledDecision} from '../../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision} from '../../packages/ppo/decision-port-v1.mjs';
import {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope,verifyPpoRecordedMenu} from './starcraft-ppo-v31-host-v1.mjs';
import {resumeSampleReceipts} from './starcraft-ppo-signed-history.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export async function verifySegmentedRoom({root,directory,seed,loaded}) {
  const policy=JSON.parse(await fs.readFile(path.join(directory,'behavior-checkpoint.json'))),segment=await loadBehaviorSegment(directory,policy);assert.ok(segment);
  loaded??=await loadPpoV31Inputs(root);const id=path.basename(directory);
  const host=await openPpoV31Room({loaded,directory,roomId:id,matchId:id+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
  try {
    const bundle=await host.native.store.loadOwnedReplayBundle(id),samples=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
    const receipts=bundle.privateJournal.filter(r=>r.payload?.type==='accepted_transition').map(r=>r.payload.payload.receipt);
    assert.equal(samples.length,receipts.length);assert.equal(samples.length,bundle.currentAggregate.stateRevision);
    const bound=await resumeSampleReceipts(host,bundle,structuredClone(samples));
    assert.equal(bound.envelope.stateHash,bundle.currentAggregate.envelope.stateHash);
    const streams=seatSamplingStreams(seed);
    for(const step of samples)replaySampledDecision(segment.policyForStep(step),step.observation,streams[step.toPlay],step);
    // Rebuild both sides of the version boundary and the latest signed sample.
    const rebuild=[256,257,269,270,samples.length-1].filter((x,i,a)=>x>=0&&x<samples.length&&a.indexOf(x)===i),checks=[];
    for(const index of rebuild) {
      const possible=await host.native.store.listCheckpointRevisions(id,index),revision=possible.at(-1);
      const checkpoint=revision?await host.native.store.loadCheckpointAtRevision(id,revision):undefined;
      const restored=host.native.engine.replay({initialEnvelope:bundle.initialEnvelope,checkpoint,journal:receipts.slice(revision??0,index)});assert.ok(restored.ok);
      const pre=restored.envelope,step=samples[index],selected=segment.policyForStep(step);
      const legalSpace=host.native.engine.legalSpace(pre,{internalServerAuthority:true,sideKey:step.toPlay});
      assert.equal(legalSpace.legalSpaceHash,step.legalSpaceHash);
      const candidates=enumeratePpoCandidates(host.rulePort,pre,legalSpace,policy.freeze.candidateVersion).candidates;verifyPpoRecordedMenu(candidates,step);
      const projection={room:{stateRevision:pre.stateRevision,stateHash:pre.stateHash},viewer:{seatKey:step.toPlay},state:project(pre.state,step.toPlay)};
      const knowledge=knowledgeAtEnvelope(pre,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,selected.encoderVersion,undefined,{rulePort:host.rulePort,legalSpace});
      const observation=encodeVisibleDecision({roomProjection:projection,legalSpace,candidates,freeze:selected.freeze,knowledge});
      assert.deepEqual(observation,step.observation);assert.equal(hash(observation),step.observationHash);
      checks.push({signedRevision:index+1,preRevision:index,encoderVersion:selected.encoderVersion,candidateCount:candidates.length,observationHash:step.observationHash,menuExact:true});
    }
    return {schema:'three_segment_cold_verification_v1',encoderVersion:policy.encoderVersion,room:id,revision:samples.length,signedSamples:samples.length,oldSamples:samples.filter(x=>x.stateRevision<257).length,v5Samples:samples.filter(x=>x.stateRevision>=257&&x.stateRevision<270).length,v6Samples:samples.filter(x=>x.stateRevision>=270).length,newSamples:samples.filter(x=>x.stateRevision>=257).length,historyPrefixVerified:true,allPolicyDrawsAndIdentitiesVerified:true,nativeCheckpointHistoryVerified:true,nativeTailVerificationReexecuted:bound.reexecuted,finalStateHash:bound.envelope.stateHash,finalJournalHash:bound.envelope.journalHeadHash,boundaryChecks:checks,segmentId:segment.manifest.segmentId,passed:true};
  } finally {host.native.close();}
}
