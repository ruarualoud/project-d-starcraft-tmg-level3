import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {createHash,randomUUID} from 'node:crypto';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
export async function verifyResumePrefix(host,source,w,d){
 const relative='scripts/support/starcraft-ppo-signed-history.mjs',product=path.join(w,relative),base=await fs.readFile(path.join(d,'history-before.mjs'),'utf8'),trial=await fs.readFile(path.join(d,'history-trial.mjs'),'utf8');
 assert.equal(await fs.readFile(product,'utf8'),base);
 const comparisons=await read(path.join(d,'comparison.public.json'));
 const primary=comparisons.find(x=>x.revision===424);
 assert.equal(primary.originalTransitions,47);assert.equal(primary.projectedTransitions,8);assert.equal(primary.tamperChecks,68);
 // The isolated module uses precisely the same native runtime, rules and verifier imports.
 const isolated=trial.replace(/from '([.][^']+)'/g,(_m,spec)=>"from '"+new URL(spec,pathToFileURL(product)).href+"'");
 const {resumeSampleReceipts}=await import('data:text/javascript;base64,'+Buffer.from(isolated).toString('base64'));
 const bundle=await host.native.store.loadOwnedReplayBundle(source.room),end=bundle.latestCheckpoint.stateRevision;assert.equal(end,416);
 const nativeReceipts=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition'&&row.payload.payload.receipt.postStateRevision<=end);
 assert.equal(nativeReceipts.length,end);
 const history={...bundle,privateJournal:nativeReceipts,currentAggregate:{envelope:bundle.latestCheckpoint}};
 const steps=[];
 for await(const line of createInterface({input:createReadStream(path.join(source.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
  if(steps.length===end)break;steps.push(JSON.parse(line));
 }
 const result=await resumeSampleReceipts(host,history,steps);
 assert.equal(result.checkpointRevision,end);assert.equal(result.reexecuted,0);
 assert.equal(result.envelope.journalHeadHash,nativeReceipts.at(-1).payload.payload.receipt.journalHash);
 assert.equal(result.envelope.stateHash,nativeReceipts.at(-1).payload.payload.receipt.postStateHash);
 for(const [index,s] of steps.entries()){
  const receipt=nativeReceipts[index].payload.payload.receipt;
  assert.equal(s.receiptHash,receipt.journalHash);assert.equal(s.postStateHash,receipt.postStateHash);
  assert.deepEqual(s.signedProposal??s.proposal,receipt.proposal);
 }
 const beforeSha=createHash('sha256').update(base).digest('hex'),verifiedSha=createHash('sha256').update(trial).digest('hex');
 const evidence={room:source.room,signedRevision:424,verifiedPrefix:end,authenticatedReceiptLinks:steps.length,
   nativeRestoredStateHash:result.envelope.stateHash,nativeJournalHead:result.envelope.journalHeadHash,
   prefixNativeTransitions:result.reexecuted,previousVerifiedFullResumeTransitions:47,remainingNativeTail:424-end,
   previousDigest:beforeSha,promotedDigest:verifiedSha,trainingTruth:false};
 const temp=product+'.resume-'+randomUUID(),file=await fs.open(temp,'wx',(await fs.stat(product)).mode);
 try{await file.writeFile(trial);await file.sync();}finally{await file.close();}
 assert.equal(await fs.readFile(product,'utf8'),base);await fs.rename(temp,product);
 assert.equal(await fs.readFile(product,'utf8'),trial);
 await fs.writeFile(path.join(d,'native-prefix-and-integration.public.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
}
