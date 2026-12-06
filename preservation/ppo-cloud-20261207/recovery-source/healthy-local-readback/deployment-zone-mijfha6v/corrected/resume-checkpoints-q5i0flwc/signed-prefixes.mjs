import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const [root,d,...sources]=process.argv.slice(2),imp=f=>import(pathToFileURL(path.join(root,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {openPpoV31Room,loadPpoV31Inputs}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {resumeSampleReceipts}=await imp('scripts/support/starcraft-ppo-signed-history.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const loaded=await loadPpoV31Inputs(root),results=[];
for(const source of sources){
 const restore=await read(source),directory=restore.restoredRoom,roomId=restore.room,policy=await read(path.join(directory,'behavior-checkpoint.json'));
 const host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
 try{
  const b=await host.native.store.loadOwnedReplayBundle(roomId), latest=b.latestCheckpoint, end=latest.stateRevision;
  const receipts=b.privateJournal.filter(x=>x.payload.type==='accepted_transition').map(x=>x.payload.payload.receipt);
  const prefix=receipts.slice(0,end);
  const samples=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(samples.length,receipts.length);assert.equal(receipts.length,restore.revision);assert.equal(b.currentAggregate.envelope.journalHeadHash,restore.receiptHash);
  const revisions=await host.native.store.listCheckpointRevisions(roomId,end);
  assert.equal(revisions.at(-1),end);assert.deepEqual(await host.native.store.listCheckpointRevisions(roomId,end-1),revisions.slice(0,-1));
  const verify=(j,cp=latest)=>host.native.engine.verifyCheckpointHistory({initialEnvelope:b.initialEnvelope,checkpoint:cp,journal:j});
  assert.ok(verify(prefix).ok);assert.ok(!verify(prefix.slice(1)).ok);
  const changed=[...prefix];changed[0]={...changed[0],proposal:{kind:'finite',actionKey:'changed'}};assert.ok(!verify(changed).ok);
  assert.ok(!verify(prefix,{...latest,stateHash:'0'.repeat(64)}).ok);
  const stop=new Error('end of signature-only probe');let progress;
  await assert.rejects(()=>resumeSampleReceipts(host,b,samples,r=>{progress=r;throw stop;}),err=>err===stop);
  assert.deepEqual(progress,{checkpointRevision:end,samplesBound:0,totalSamples:receipts.length,reexecuted:0});
  const altered=samples.map((s,i)=>i===0?{...s,legalSpaceHash:'f'.repeat(64)}:s);
  await assert.rejects(()=>resumeSampleReceipts(host,b,altered,()=>{throw stop;}),err=>err!==stop && err.code==='ERR_ASSERTION');
  for(let i=0;i<receipts.length;i++){const r=receipts[i],s=samples[i];assert.equal(r.preStateHash,s.stateHash);assert.equal(r.applyingSeatKey,s.toPlay);assert.equal(r.proposalHash,hash(r.proposal));}
  results.push({room:roomId,revision:receipts.length,checkpoint:end,signedPrefix:prefix.length,tail:receipts.length-end,archiveSha256:restore.archiveSha256,wrongProposalRejected:true,wrongCheckpointRejected:true,wrongLegalMenuRejected:true,anchoredCheckpointList:true});
 }finally{host.native.close();}
}
await fs.writeFile(path.join(d,'signed-prefixes.public.json'),JSON.stringify({results,verificationScope:'signatures, revision bounds and policy-to-receipt identity; no native actions in this probe',trainingTruth:false},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(results));