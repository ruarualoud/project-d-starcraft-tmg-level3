import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {terminalCredit} from './terminal-credit-diagnostic.mjs';
const [work,local,dir]=process.argv.slice(2),read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const marker=path.join(dir,'first-native-terminal.public.json');
let committed;
while(!committed){
 try{committed=await read(marker);}catch(e){if(e.code!=='ENOENT')throw e;}
 if(!committed && process.argv.includes('--probe')){console.log('awaiting first native terminal');process.exit(0);}
 if(!committed)await delay(40000);
}
const jobs=await read(path.join(local,'live-collectors.public.json')),job=jobs.find(j=>j.room===committed.room);
assert.ok(job);const room=path.join(local,'campaign-games-active',job.job,job.room),load=rel=>import(pathToFileURL(path.join(work,rel)));
const {openWave3EngineeringStoreV1:open}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {nativeTerminalReward}=await load('packages/ppo/training-data-v1.mjs');
const {replaySampledDecision,verifyPolicy,seatSamplingStreams,advantages}=await load('packages/ppo/actor-critic-v1.mjs');
const store=open({directory:room,filename:'room.sqlite',readOnly:true});
let state,records;
try{
 const bundle=await store.loadOwnedReplayBundle(job.room),head=bundle.currentAggregate.envelope;
 assert.equal(head.stateHash,committed.stateHash);assert.equal(head.journalHeadHash,committed.receiptHash);
 assert.equal(head.stateRevision,committed.revision);
 assert.ok(head.state.terminal===true||head.state.gameOver===true);
 state={terminal:head.state.terminal,gameOver:head.state.gameOver,winner:head.state.winner,terminalReason:head.state.terminalReason,scores:head.state.scores};
 records=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition').map(row=>{const r=row.payload.payload.receipt;return {preStateHash:r.preStateHash,postStateHash:r.postStateHash,legalSpaceHash:r.legalSpaceHash,seat:r.applyingSeatKey};});
 assert.equal(records.length,committed.revision);
}finally{store.close();}
const policy=await read(path.join(room,'behavior-checkpoint.json'));verifyPolicy(policy);
const file=path.join(room,'samples.ndjson');
let result=null,previousSize=-1;
while(!result){
 const {size}=await fs.stat(file);
 if(size===previousSize){await delay(30000);continue;}
 previousSize=size;
 const rng=seatSamplingStreams(job.seed),prefix=createHash('sha256'),steps=[];let partial=false,strategic=0;
 for await(const line of createInterface({input:createReadStream(file),crlfDelay:Infinity})){
  let row;try{row=JSON.parse(line);}catch(error){if(steps.length===records.length-1){partial=true;break;}throw error;}
  const i=steps.length,r=records[i];assert.ok(r,'sample beyond signed terminal');
  assert.equal(row.stateRevision,i);assert.equal(row.policyId,policy.policyId);
  assert.equal(row.stateHash,r.preStateHash);assert.equal(row.legalSpaceHash,r.legalSpaceHash);assert.equal(row.toPlay,r.seat);
  if(i)assert.equal(records[i-1].postStateHash,r.preStateHash);
  replaySampledDecision(policy,row.observation,rng[row.toPlay],row);
  const n=row.candidateOrder.length;assert.ok(n);if(n>1)strategic++;
  prefix.update(line+'\n');
  steps.push({stateRevision:i,oldValue:row.oldValue,toPlay:row.toPlay,candidateOrder:row.candidateOrder,reward:0,terminated:false,truncated:false});
 }
 if(partial||steps.length<records.length){await delay(30000);continue;}
 const last=steps.at(-1);last.terminated=true;last.reward=nativeTerminalReward(state,last.toPlay);
 assert.equal(records.at(-1).postStateHash,committed.stateHash);
 const scored=advantages(steps),mean=scored.reduce((sum,x)=>sum+x.advantage,0)/scored.length;
 const std=Math.sqrt(scored.reduce((sum,x)=>sum+(x.advantage-mean)**2,0)/scored.length);
 assert.ok(Number.isFinite(std)&&scored.every(x=>Number.isFinite(x.returnTarget)));
 result={stage:'signed_terminal_preliminary_learning_signal',mode:job.mode,room:job.room,seed:job.seed,decisions:steps.length,multiChoice:strategic,forced:steps.length-strategic,
   terminal:{winner:state.winner,reason:state.terminalReason,scores:state.scores},finalActor:last.toPlay,terminalReward:last.reward,
   nativeFinalStateHash:committed.stateHash,finalReceiptHash:committed.receiptHash,samplePrefixSha256:prefix.digest('hex'),
   sampledDecisionsReproduced:steps.length,finiteValueTargets:scored.length,advantageStd:std,terminalCredit:terminalCredit(steps),
   independentColdReplayStatus:'see formal verifier',modelUpdated:false,trainingTruth:false};
}
const final=path.join(dir,'first-terminal-preliminary-signal.public.json');
await fs.writeFile(final,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({room:result.room,decisions:result.decisions,nativeOutcome:result.terminal}));
