import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {verifiedEquippedStep,equippedReplayStatus} from './poland-equipped-history.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const port=Number(process.argv[2]??18946),revision=Number(process.argv[3]??11);
const origin='http://127.0.0.1:'+port;
assert.ok(revision>0&&revision<equippedReplayStatus().revision);
async function api(path,body,status=200){
  const response=await fetch(origin+'/desk-api/'+path,{method:'POST',headers:{origin,'content-type':'application/json'},
    body:JSON.stringify(body)});
  const data=await response.json();
  if(path==='prepare'&&response.status===202&&data.preparing)return data;
  assert.equal(response.status,status,JSON.stringify(data.error??data.reason));return data;
}
const {scene}=await api('replay',{scene:'equipped',revision});
while((await api('prepare',{scene})).preparing)await wait(1000);
const table=await api('state',{scene}),before=verifiedEquippedStep(revision),after=verifiedEquippedStep(revision+1);
assert.equal(table.revision,0);
assert.equal(table.stateHash,before.receipt.postStateHash);
assert.equal(table.origin.journal,before.receipt.journalHash);
assert.equal(table.origin.next.receipt,after.receipt.journalHash);
assert.equal(table.origin.next.sourceProposal,after.receipt.proposalHash);
assert.equal(table.origin.next.actionHash,hash(after.receipt.action));
assert.equal(table.origin.next.side,after.public.side);
assert(table.jobs.some(row=>row.hash===table.origin.next.hash));
const exported=await (await fetch(origin+'/equipped-receipts/'+revision+'.json')).json();
assert.deepEqual(exported,before.receipt);
await api('replay',{scene,revision:9999},409);
await api('search',{scene,pre:'stale',action:after.receipt.proposalHash,budget:1},409);
const report={scene,sourceRevision:revision,sourceState:table.stateHash,sourceJournal:exported.journalHash,
  sourceBinding:exported.matchBindingHash,recordedAction:after.public.type,recordedActor:after.public.actor,
  recordedSide:after.public.side,recordedProposal:after.receipt.proposalHash,studyProposal:table.origin.next.hash,
  ruleActionHash:table.origin.next.actionHash,recordedNextJournal:after.receipt.journalHash,onlyChoice:table.onlyChoice,
  availableThrough:table.verifiedThrough,probability:{terran:table.interval,protoss:table.protossInterval},
  futureRevisionRejected:true,staleSearchRejected:true,trainingTruth:false};
writeJson(new URL('equipped-match/study-'+revision+'.public.json',directory),report);
console.log(JSON.stringify(report));
