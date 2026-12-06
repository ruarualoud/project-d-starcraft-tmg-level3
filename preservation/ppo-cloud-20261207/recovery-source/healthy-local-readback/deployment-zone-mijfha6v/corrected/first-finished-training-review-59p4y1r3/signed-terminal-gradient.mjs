import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {setTimeout as wait} from 'node:timers/promises';

const [work,local,review]=process.argv.slice(2);
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const {advantages,evaluate,verifyPolicy,lossAndGradient}=await import(pathToFileURL(join(work,'packages/ppo/actor-critic-v1.mjs')));
const {hashStarcraftTmgContract:hash}=await import(pathToFileURL(join(work,'packages/authoritative-engine/referee-crypto-v1.mjs')));
const {inspectEpisodeGradient}=await import('./full-episode-gradient.mjs');

// Combine equal-weight per-step gradients of the original objective without retaining all observations.
function accumulate(policy,count) {
 const gradients={actor:policy.actor.weights.map(()=>0),critic:policy.critic.weights.map(()=>0)};
 const sums={loss:0,kl:0,valueLoss:0,policyLoss:0};let seen=0;
 return {
  add(rows){
   if(!rows.length)return;
   const out=lossAndGradient(policy,rows,{entropyWeight:0}),scale=rows.length/count;
   for(const kind of ['actor','critic'])for(const [i,dy] of out.gradients[kind].entries())gradients[kind][i]+=dy*scale;
   for(const k of Object.keys(sums))sums[k]+=out[k]*scale;
   seen+=rows.length;
  },
  finish(){
   assert.equal(seen,count);
   const norm=g=>Math.sqrt(g.reduce((v,x)=>v+x*x,0));
   const result={...sums,actorGradientNorm:norm(gradients.actor),criticGradientNorm:norm(gradients.critic)};
   assert.ok(Object.values(result).every(Number.isFinite) && Math.abs(result.kl)<1e-10);return result;
  }
 };
}
function normalized(steps){
 const scored=advantages(steps),count=scored.length;
 const mean=scored.reduce((v,s)=>v+s.advantage,0)/count;
 const deviation=Math.sqrt(scored.reduce((v,s)=>v+(s.advantage-mean)**2,0)/count);
 assert.ok(Number.isFinite(deviation)&&scored.every(s=>Number.isFinite(s.returnTarget)));
 return {deviation,rows:scored.map(s=>({...s,advantage:(s.advantage-mean)/(deviation+1e-8)}))};
}
if(process.argv.includes('--calibrate')) {
 const d=join(work,'build/ppo-v31/collection-07'),[entry]=(await read(join(d,'collection.public.json'))).results;
 const policy=await read(join(d,'behavior-checkpoint.json')),rollout=await read(join(d,entry.episodeId,'rollout.json'));verifyPolicy(policy);
 const full=inspectEpisodeGradient({policy,steps:rollout.steps,advantages,evaluate,lossAndGradient});
 const {rows}=normalized(rollout.steps),stream=accumulate(policy,rows.length);
 for(let i=0;i<rows.length;i+=3)stream.add(rows.slice(i,i+3));
 const chunked=stream.finish();for(const k of ['actorGradientNorm','criticGradientNorm','loss','valueLoss','policyLoss'])assert.ok(Math.abs(chunked[k]-full[k])<1e-12);
 console.log('complete and chunked gradients match on all',rows.length,'actual collection-07 decisions');process.exit(0);
}
let pre;
while(!pre){try{pre=await read(join(review,'first-terminal-preliminary-signal.public.json'));}catch(e){if(e.code!=='ENOENT')throw e;await wait(10000);}}
const job=(await read(join(local,'live-collectors.public.json'))).find(j=>j.room===pre.room);
const d=join(local,'campaign-games-active',job.job,job.room),policy=await read(join(d,'behavior-checkpoint.json'));verifyPolicy(policy);
async function eachSample(visit){
 const digest=createHash('sha256');let i=0;
 for await(const line of createInterface({input:createReadStream(join(d,'samples.ndjson')),crlfDelay:Infinity})){
  if(!line.length)throw new Error('empty sample');digest.update(line+'\n');
  const s=JSON.parse(line);assert.equal(s.stateRevision,i);assert.equal(s.policyId,policy.policyId);
  visit(s,i++);
 }
 assert.equal(i,pre.decisions);assert.equal(digest.digest('hex'),pre.samplePrefixSha256);
}
const labels=[],bySeat={player1:{forced:0,multiChoice:0},player2:{forced:0,multiChoice:0}};
await eachSample((s,i)=>{
 const terminated=i===pre.decisions-1,reward=terminated?pre.terminalReward:0;
 bySeat[s.toPlay][s.candidateOrder.length===1?'forced':'multiChoice']++;
 labels.push({oldValue:s.oldValue,toPlay:s.toPlay,terminated,truncated:false,reward});
});
const {rows,deviation}=normalized(labels);assert.equal(deviation,pre.advantageStd);
const target=accumulate(policy,rows.length);let buffer=[];
await eachSample((s,i)=>{
 assert.equal(hash(s.observation),s.observationHash);
 const out=evaluate(policy,s.observation);
 assert.ok(Math.abs(out.logProbabilities[s.actionIndex]-s.oldLogProb)<1e-10);
 assert.ok(Math.abs(out.value-s.oldValue)<1e-10);buffer.push({...s,...rows[i]});
 if(buffer.length===8){target.add(buffer);buffer=[];}
});
target.add(buffer);
const measured=target.finish();verifyPolicy(policy);
const result={stage:'natural_terminal_read_only_ppo_objective_before_cold_replay',room:pre.room,mode:job.mode,decisions:pre.decisions,terminal:pre.terminal,
 finalReceiptHash:pre.finalReceiptHash,samplePrefixSha256:pre.samplePrefixSha256,policyId:policy.policyId,
 bySeat,actualMultiChoice:pre.multiChoice,terminalReward:pre.terminalReward,globalAdvantageStd:deviation,lossAndGradients:measured,
 observationsHashed:rows.length,oldLogProbabilitiesAndValuesChecked:rows.length,entropyWeightInDiagnostic:0,
 independentGames:1,weightsUpdated:false,competitiveStrengthMeasured:false,trainingTruth:false};
await fs.writeFile(join(review,'signed-terminal-gradient.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));