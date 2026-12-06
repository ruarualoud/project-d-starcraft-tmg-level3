import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';

const [work, dir, evidence, variant] = process.argv.slice(2);
const read = p => fs.readFile(p, 'utf8').then(JSON.parse);
const moduleUrl = rel => pathToFileURL(path.join(work,rel)).href;
const historyUrl=moduleUrl('scripts/support/starcraft-ppo-signed-history.mjs');
const engineUrl=moduleUrl('packages/authoritative-engine/transition-v1.mjs');
const before=await fs.readFile(path.join(dir,'history-before.mjs'),'utf8'),trial=await fs.readFile(path.join(dir,'history-trial.mjs'),'utf8');
assert.ok(['before','trial','product'].includes(variant));
assert.equal(await fs.readFile(new URL(historyUrl),'utf8'),variant==='product'?trial:before);
globalThis.__replayVisits=[];
registerHooks({load(url,ctx,next){
 const loaded=next(url,ctx);
 if(url===historyUrl && variant==='trial')return {...loaded,source:trial};
 if(url===engineUrl){
  const original=String(loaded.source),target='        const core = verifyReceipt(receipt, envelope);';
  assert.equal(original.split(target).length,2);
  return {...loaded,source:original.replace(target,'        globalThis.__replayVisits.push(receipt.postStateRevision);\n'+target)};
 }
 return loaded;
}});
const {loadPpoV31Inputs,openPpoV31Room}=await import(moduleUrl('scripts/support/starcraft-ppo-v31-host-v1.mjs'));
const {resumeSampleReceipts}=await import(historyUrl);
const source=await read(evidence),room=source.room;
const policy=await read(path.join(source.restoredRoom,'behavior-checkpoint.json'));
const host=await openPpoV31Room({loaded:await loadPpoV31Inputs(work),directory:source.restoredRoom,roomId:room,matchId:room+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const {store,engine}=host.native,bundle=await store.loadOwnedReplayBundle(room);
 assert.equal(bundle.currentAggregate.envelope.stateHash,source.stateHash);
 const entries=bundle.privateJournal.filter(r=>r.payload?.type==='accepted_transition');
 const receipts=entries.map(r=>r.payload.payload.receipt);
 assert.equal(receipts.length,source.revision);
 const samples=[],sourceTail=[];
 for await(const line of createInterface({input:createReadStream(path.join(source.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
  const row=JSON.parse(line);if(row.stateRevision<50)samples.push(row);
  if(row.stateRevision>=416){
   const r=receipts[row.stateRevision];
   assert.equal(r.preStateHash,row.stateHash);assert.equal(r.legalSpaceHash,row.legalSpaceHash);
   sourceTail.push({revision:r.postStateRevision,proposalMatches:isDeepStrictEqual(row.proposal,r.proposal)});
  }
 }
 const checkpoint=await store.loadCheckpointAtRevision(room,48);
 const head=i=>({stateRevision:i,stateHash:receipts[i-1].postStateHash,journalHeadHash:receipts[i-1].journalHash});
 const window={...bundle,latestCheckpoint:checkpoint,privateJournal:entries.slice(0,50),currentAggregate:{envelope:head(50)}};
 function begin(){globalThis.__replayVisits=[];return {cpu:process.cpuUsage(),time:performance.now()};}
 function finish(start){const cpu=process.cpuUsage(start.cpu);return {visited:[...globalThis.__replayVisits],cpuMs:(cpu.user+cpu.system)/1000,elapsedMs:performance.now()-start.time};}
 let start=begin();
 const resumed=await resumeSampleReceipts(host,window,samples);
 assert.equal(resumed.envelope.stateHash,head(50).stateHash);assert.equal(resumed.envelope.journalHeadHash,head(50).journalHeadHash);
 const recovery=finish(start);
 const basis={initialEnvelope:bundle.initialEnvelope,checkpoint:structuredClone(checkpoint),journal:receipts.slice(48,51)};
 start=begin();const live=engine.replay(basis);assert.ok(live.ok,live.reason);
 assert.equal(live.envelope.stateHash,head(51).stateHash);assert.equal(live.envelope.journalHeadHash,head(51).journalHeadHash);
 const firstLiveReplay=finish(start);
 assert.deepEqual(firstLiveReplay.visited,variant==='before'?[49,50,51]:[51]);
 assert.deepEqual(recovery.visited.slice(-2),[49,50]);
 start=begin();const cold=engine.replay({...basis,reuseVerifiedPrefix:false});assert.ok(cold.ok,cold.reason);
 assert.equal(cold.envelope.stateHash,live.envelope.stateHash);assert.equal(cold.envelope.journalHeadHash,live.envelope.journalHeadHash);
 const coldReplay=finish(start);assert.deepEqual(coldReplay.visited,[49,50,51]);
 const forged=structuredClone(basis.journal);forged[0].postStateHash='unauthenticated';
 const rejected=engine.replay({...basis,journal:forged});assert.equal(rejected.ok,false);
 assert.equal(rejected.reason,'SIGNATURE_INVALID');
 const result={variant,room,originalRevision:source.revision,checkpoint:48,resumedAt:50,firstFollowingStep:51,
  originalStateHashAt51:head(51).stateHash,originalReceiptAt51:head(51).journalHeadHash,
  sourceTail,recovery,firstLiveReplay,coldReplay,modifiedPrefixRejected:rejected.reason,
  moduleSha256:createHash('sha256').update(variant==='before'?before:trial).digest('hex'),trainingTruth:false};
 await fs.writeFile(path.join(dir,variant+'.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({variant,sourceTail,visits:firstLiveReplay.visited,cold:coldReplay.visited}));
}finally{host.native.store.close();}
