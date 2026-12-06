import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {writeJson} from './poland-budget-root.mjs';
import {photonFolder,photonRevisionReceipt} from './poland-photon-source-evidence.mjs';
import {readOpeningInput} from './poland-photon-opening-inputs.mjs';

const base='http://127.0.0.1:18947',scene='q2';
async function api(route,payload={}){
  const r=await fetch(base+'/desk-api/'+route,{method:'POST',headers:{origin:base,'content-type':'application/json'},
    body:JSON.stringify({scene,...payload})});
  const data=await r.json();return {status:r.status,data};
}
async function submit(payload){
  for(;;){
    const r=await api('photon-opening',payload);
    if(r.status!==202)return r;
    assert(r.data.pending);await wait(1500);
  }
}
const file=new URL('player-opening-check.public.json',photonFolder);
const done=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
const point=row=>Array.isArray(row.point)?row.point:[row.point.x,row.point.y];
let s,third,batches=0;
while(!third){
  const current=await api('state');assert.equal(current.status,200,JSON.stringify(current.data?.error));
  s=current.data;assert.equal(s.revision,0);assert.equal(s.sourceRevision,2);
  const known=s.origin.photonChoices;
  const seeded=[null,'ownentry'].map(label=>known.find(choice=>choice.label===label));
  for(const [i,choice] of seeded.entries()){
    assert(choice?.hash,'missing seeded deployment');
    assert.equal(choice.receipt,photonRevisionReceipt(3,i?'ownentry':null).journalHash);
  }
  assert.notEqual(seeded[0].hash,seeded[1].hash);
  third=s.jobs.find(j=>j.kind==='deploy'&&j.unit==='raven-8'&&j.point&&
    (done?j.hash===done.deskAction:!known.some(c=>c.hash===j.hash)&&![[3,18],[9,33]].some(([x,y])=>point(j)[0]===x&&point(j)[1]===y)));
  if(third)break;
  assert(!done,'Saved desk candidate is missing');
  if(!s.busy){
    assert(batches<6,'The tested neighbourhood did not produce another legal deployment');
    const own=known.find(c=>c.label==='ownentry'),started=await api('search',{near:true,budget:1,action:own.hash,pre:s.stateHash});
    assert.equal(started.status,200,JSON.stringify(started.data));batches++;
  }
  await wait(2500);
}
const payload={root:s.origin.journal,parent:s.origin.journal,pre:s.stateHash,action:third.hash};
const stale=await submit({...payload,parent:'0'.repeat(64)});assert.equal(stale.status,409);
let r=await submit(payload);assert.equal(r.status,200,JSON.stringify(r.data));
const label=r.data.label;assert(label);
console.log('requested',third.unit,third.point,label);
while(!r.data.scene||r.data.hand<4){
  await wait(3000);
  const current=await api('state');assert.equal(current.status,200);
  const head=current.data.photonInputs[third.hash];assert.equal(head.label,label);r={status:200,data:head};
}
const again=await submit(payload);assert.equal(again.data.label,label);assert.equal(again.data.receipt,r.data.receipt);
const req=readOpeningInput(label),first=photonRevisionReceipt(3,label),next=photonRevisionReceipt(4,label);
assert.equal(first.previousJournalHash,payload.parent);assert.equal(next.previousJournalHash,first.journalHash);
assert.deepEqual(first.proposal,req.proposal);assert.equal(first.postStateHash,req.after);
const xy=req.proposal.parameters.path.at(-1);
assert.deepEqual(point(third),[xy.xMilliInches/1000,xy.yMilliInches/1000]);
const response=await fetch(base+'/equipped-receipts/photon-source/'+label+'/3.json');assert.equal(response.status,200);
assert.equal((await response.json()).journalHash,first.journalHash);
const open=await api('replay',{scene:r.data.scene,revision:4});assert.equal(open.status,200);assert(open.data.scene.startsWith('q'+label+'4'));
const result={binding:req.binding,parent:req.parent,deskAction:third.hash,unit:req.unit,input:req.proposal.parameters,
  ruleAction:req.ruleAction,label,scene:r.data.scene,receipt:first.journalHash,next:next.journalHash,
  fromRegisteredNearbyPreview:true,duplicateMatched:true,staleParentRejected:true,trainingTruth:false};
writeJson(file,result,{flush:true});console.log('verified',r.data.scene,third.point,r.data.hand);
