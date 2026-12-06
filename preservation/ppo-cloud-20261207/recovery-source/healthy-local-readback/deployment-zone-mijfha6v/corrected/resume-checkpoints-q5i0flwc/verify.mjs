import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const [root,d]=process.argv.slice(2),imp=f=>import(pathToFileURL(path.join(root,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {resumeSampleReceipts,replaySampleReceipts}=await imp('scripts/support/starcraft-ppo-signed-history.mjs');
const {loadPpoV31Inputs,openPpoV31Room}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const {seatSamplingStreams,replaySampledDecision}=await imp('packages/ppo/actor-critic-v1.mjs');
const restore=await read(path.join(d,'restore.public.json')),directory=restore.restoredRoom,roomId=restore.room;
const policy=await read(path.join(directory,'behavior-checkpoint.json')),samplesFile=path.join(directory,'samples.ndjson');
const steps=async()=> (await fs.readFile(samplesFile,'utf8')).trim().split('\n').map(JSON.parse);
const host=await openPpoV31Room({loaded:await loadPpoV31Inputs(root),directory,roomId,readOnly:true,matchId:roomId+'-chance',candidateVersion:policy.freeze.candidateVersion,sceneKind:policy.freeze.scenario});
const write=(name,body)=>fs.writeFile(path.join(d,name+'.public.json'),JSON.stringify(body,null,2)+'\n');
try{
 const bundle=await host.native.store.loadOwnedReplayBundle(roomId),engine=host.native.engine,records=bundle.privateJournal.filter(x=>x.payload.type==='accepted_transition').map(x=>x.payload.payload.receipt);
 const {initialEnvelope,latestCheckpoint:checkpoint}=bundle;const prefix=records.slice(0,checkpoint.stateRevision);
 const chain=(journal,cp=checkpoint)=>engine.verifyCheckpointHistory({initialEnvelope,checkpoint:cp,journal});
 assert.equal(chain(prefix).ok,true);assert.equal(chain(prefix.slice(1)).ok,false);
 const changed=prefix.slice();changed[0]={...changed[0],eventsHash:'0'.repeat(64)};assert.equal(chain(changed).ok,false);
 assert.equal(chain([...prefix.slice(0,-2),...prefix.slice(-2).reverse()]).ok,false);
 assert.equal(chain(prefix,{...checkpoint,stateHash:'f'.repeat(64)}).ok,false);
 assert.equal(chain(records).ok,false);
 const rejects=['missingReceipt','editedSignedReceipt','reorderedReceipts','changedCheckpoint','wrongEndpoint'];
 const capture=async(f,label)=>{
  let count=0;const src=await steps();const native={...host.native,engine:{...engine,replay:input=>{assert.equal(input.reuseVerifiedPrefix,false);count+=input.journal.length;return engine.replay(input);}}};
  const started=Date.now(),out=await f({...host,native},bundle,src);
  assert.equal(out.reexecuted,count);assert.equal(out.envelope.stateHash,restore.stateHash);assert.equal(out.envelope.journalHeadHash,restore.receiptHash);assert.equal(out.envelope.stateRevision,restore.revision);
  const streams=seatSamplingStreams(2102);
  src.forEach((s,i)=>{assert.equal(hash(s.observation),s.observationHash);replaySampledDecision(policy,s.observation,streams[s.toPlay],s);assert.deepEqual(s.signedProposal??s.proposal,records[i].proposal);assert.equal(s.postStateHash,records[i].postStateHash);});
  const links=src.map(s=>[s.toPlay,s.stateHash,s.postStateHash,s.receiptHash,s.signedProposal??s.proposal,s.actionIndex,s.rngAfter]);
  const receipt={steps:count,elapsedSeconds:(Date.now()-started)/1000,normalized:src.filter(s=>s.signedProposal).length,stateHash:out.envelope.stateHash,receiptHash:out.envelope.journalHeadHash,linkedHash:hash(links),draws:src.length,checkpointRevision:out.checkpointRevision??null};
  await write(label,receipt);console.log(label,JSON.stringify(receipt));return receipt;
 };
 const fast=await capture(resumeSampleReceipts,'checkpoint-resume');
 const full=await capture(replaySampleReceipts,'full-replay');
 assert.equal(full.steps,restore.revision);assert.ok(fast.steps<full.steps && fast.normalized>0);assert.equal(fast.linkedHash,full.linkedHash);
 // An authentic receipt alone cannot approve a different sampled model placement.
 const invalid=await steps();const i=invalid.findIndex((s,i)=>hash(s.proposal)!==hash(records[i].proposal));
 assert.ok(i>=0);const s=invalid[i],proposal=structuredClone(s.proposal);proposal.parameters.placements[0].modelId='nonexistent-model';
 s.proposal=proposal;s.candidateProposals[s.actionIndex]=proposal;
 await assert.rejects(()=>resumeSampleReceipts(host,bundle,invalid));rejects.push('changedSampledModel');
 const wrong=await steps();wrong[0].legalSpaceHash='0'.repeat(64);
 await assert.rejects(()=>resumeSampleReceipts(host,bundle,wrong));rejects.push('changedSampledLegalSpace');
 const zero={...bundle,latestCheckpoint:null,privateJournal:[],currentAggregate:{envelope:initialEnvelope}};
 const fallback=await resumeSampleReceipts(host,zero,[]);assert.equal(fallback.envelope.stateHash,initialEnvelope.stateHash);
 await write('verification',{roomId,revision:restore.revision,archiveSha256:restore.archiveSha256,fast,full,verifiedFailures:rejects,noCheckpointFallback:true,trainingTruth:false});
}finally{host.native.store.close()}