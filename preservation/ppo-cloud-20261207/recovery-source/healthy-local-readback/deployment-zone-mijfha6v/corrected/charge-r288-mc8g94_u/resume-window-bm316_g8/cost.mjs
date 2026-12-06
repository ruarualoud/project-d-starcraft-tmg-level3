import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {replayMemoPlainData} from './memo-check.mjs';
const [root,out,...rooms]=process.argv.slice(2);
const {openWave3EngineeringStoreV1}=await import(pathToFileURL(path.join(root,'scripts/support/wave3-room-boundary-fixture-v1.mjs')));
const {hashStarcraftTmgContract:hash}=await import(pathToFileURL(path.join(root,'packages/authoritative-engine/referee-crypto-v1.mjs')));
function time(fn){const c=process.cpuUsage(),t=performance.now();fn();const delta=process.cpuUsage(c);return {wallMs:Math.round(performance.now()-t),cpuMs:Math.round((delta.user+delta.system)/1000)}}
const results=[];
for(const directory of rooms){
 const roomId=path.basename(directory),store=openWave3EngineeringStoreV1({directory,filename:'room.sqlite',readOnly:true});
 const sampled=[];const stream=createReadStream(path.join(directory,'samples.ndjson'),{encoding:'utf8'});
 for await(const line of createInterface({input:stream,crlfDelay:Infinity}))sampled.push(hash(JSON.parse(line).proposal));
 const receipts=[],ends=[];
 for(let seq=1;receipts.length<sampled.length;seq++){
  const row=await store.loadPrivateJournalEntryAt(roomId,seq);assert.ok(row);
  if(row.payload.type!=='accepted_transition')continue;
  const receipt=row.payload.payload.receipt,i=receipts.length;
  assert.equal(receipt.preStateRevision,i);
  if(sampled[i]!==receipt.proposalHash&&i>0)ends.push(i);
  receipts.push(receipt);
 }
 store.close();ends.push(receipts.length);
 const prefixCount=ends.reduce((a,b)=>a+b,0);let checks=0;let prior=[];
 const cost=time(()=>{
  for(const until of ends){
   const journal=receipts.slice(0,until);assert.ok(replayMemoPlainData(journal));const sums=journal.map(x=>hash(x));
   assert.ok(prior.every((x,i)=>x===sums[i]));checks+=sums.length;prior=sums;
  }
 });
 assert.equal(checks,prefixCount);
 results.push({roomId,signed:receipts.length,segments:ends.length,repeated:prefixCount-receipts.length,visited:prefixCount,receiptMemoOnly:cost});
 console.log(JSON.stringify(results.at(-1)));
}
await fs.writeFile(path.join(out,'fingerprint-cost.public.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'});