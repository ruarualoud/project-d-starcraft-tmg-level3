import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {resumeSampleReceipts} from './signed-history-pilot.mjs';
const [root,d,old]=process.argv.slice(2);
const fullCase=process.argv.includes('--full-archive');
const load=f=>import(pathToFileURL(path.join(root,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {loadPpoV31Inputs,openPpoV31Room}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {seatSamplingStreams,replaySampledDecision}=await load('packages/ppo/actor-critic-v1.mjs');
const source=await read(path.join(old,'restore.public.json'));
const directory=source.restoredRoom,roomId=source.room,policy=await read(path.join(directory,'behavior-checkpoint.json'));
const host=await openPpoV31Room({loaded:await loadPpoV31Inputs(root),directory,roomId,readOnly:true,matchId:roomId+'-chance',candidateVersion:policy.freeze.candidateVersion,sceneKind:policy.freeze.scenario});
try {
  const bundle=await host.native.store.loadOwnedReplayBundle(roomId),engine=host.native.engine,cp=bundle.latestCheckpoint;
  const all=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition');
  assert.equal(cp.stateRevision,32);assert.equal(all.length,34);
  const authenticatedHead=engine.replay({initialEnvelope:bundle.initialEnvelope,checkpoint:cp,journal:[],reuseVerifiedPrefix:false});
  assert.ok(authenticatedHead.ok,authenticatedHead.reason);
  const short={...bundle,privateJournal:all.slice(0,32),currentAggregate:{envelope:authenticatedHead.envelope}};
  const samples=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').map(JSON.parse);
  // Strip previous derived links so each reported link comes from the pilot.
  for(const s of samples){delete s.signedProposal;delete s.receiptHash;delete s.postStateHash;}
  const requested=fullCase?34:32;
  const before=performance.now(),progress=[];
  const restored=await resumeSampleReceipts(host,fullCase?bundle:short,samples.slice(0,requested),p=>progress.push(p));
  const elapsedMs=Math.round(performance.now()-before);
  assert.equal(restored.reexecuted,fullCase?2:0);assert.equal(restored.checkpointRevision,32);
  assert.equal(restored.envelope.stateHash,fullCase?source.stateHash:cp.stateHash);assert.equal(restored.envelope.journalHeadHash,fullCase?source.receiptHash:cp.journalHeadHash);
  const links=[],rng=seatSamplingStreams(2102);let defaulted=0;
  for(const [i,s] of samples.entries()){
    const rec=all[i].payload.payload.receipt;
    replaySampledDecision(policy,s.observation,rng[s.toPlay],s);
    let proposal=rec.proposal;
    if(i<requested){
      assert.equal(s.receiptHash,rec.journalHash);assert.equal(s.postStateHash,rec.postStateHash);
      proposal=s.signedProposal??s.proposal;assert.deepEqual(proposal,rec.proposal);
      if(i<32 && s.signedProposal)defaulted++;
    }
    links.push([s.toPlay,s.stateHash,rec.postStateHash,rec.journalHash,proposal,s.actionIndex,s.rngAfter]);
  }
  const full=await read(path.join(old,'full-replay.public.json'));assert.equal(hash(links),full.linkedHash);
  assert.ok(defaulted>0);
  const changed=structuredClone(short.privateJournal[5]);changed.payload.payload.receipt.proposalHash='0'.repeat(64);
  const bad=short.privateJournal.slice();bad[5]=changed;
  await assert.rejects(resumeSampleReceipts(host,{...short,privateJournal:bad},samples.slice(0,32)),/signed history/);
  const earlier=progress.map(x=>[x.samplesBound,x.reexecuted]);
  const result={room:roomId,seed:2102,revision:requested,sourceArchive:source.archiveSha256,authenticatedPrefix:32,defaulted,reexecuted:restored.reexecuted,originalDraws:34,hashWithOriginalSuffix:hash(links),independentFull34Hash:full.linkedHash,signedCheckpoint:cp.journalHeadHash,elapsedMs,earlier,tamperedPrefixRejected:true,verifiedTailReexecutions:fullCase,fullNativeSteps:full.steps,finalStateHash:restored.envelope.stateHash,finalJournalHash:restored.envelope.journalHeadHash,changesToLiveRooms:0,trainingTruth:false};
  await fs.writeFile(path.join(d,fullCase?'native-empty-fields.public.json':'integrated-prefix-r32.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
}finally{host.native.store.close();}
