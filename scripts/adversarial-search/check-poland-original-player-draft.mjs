import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalChoiceRequest} from './poland-original-choice-requests.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {originalReplyLine} from './poland-original-reply-replay.mjs';
import {openQueue,requestedDraft,unpack} from './poland-long-jobs.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const scene='e101',base='http://127.0.0.1:18947',folder=new URL('equipped-match/',directory);
const file=new URL('original-player-draft-check.public.json',folder);
const fixed=JSON.parse(fs.readFileSync(new URL('steps/102.json',folder))).receipt;
function request(route,input){
  return new Promise((resolve,reject)=>{
    const req=http.request(base+'/desk-api/'+route,{method:'POST',agent:false,headers:{origin:base,'content-type':'application/json'}},res=>{
      let body='';res.setEncoding('utf8');res.on('data',s=>{body+=s;});res.on('error',reject);
      res.on('end',()=>{try{resolve({status:res.statusCode,data:JSON.parse(body)});}catch(e){reject(e);}});
    });
    req.on('error',reject);req.end(JSON.stringify({scene,...input}));
  });
}
async function api(route,input={}){
  for(let attempt=0;;attempt++){
    try{return await request(route,input);}
    catch(error){
      if(!['state','prepare','original-draft'].includes(route)||!['ECONNRESET','EPIPE','ECONNREFUSED'].includes(error.code)||attempt>=4)throw error;
      await wait(Math.min(1000*(2**attempt),8000));
    }
  }
}
async function originalDraft(input){
  let r=await api('original-draft',input);
  while(r.status===202){assert(r.data.pending);await wait(2000);r=await api('original-draft',input);}
  return r;
}
let prepared=await api('prepare');
while(prepared.status===202){await wait(4000);prepared=await api('prepare');}
assert.equal(prepared.status,200);
const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
let state,candidate,nearbyBatches=0;
const desired=process.argv[2]??previous?.desk?.proposalHash;
if(desired)assert(/^[a-f0-9]{64}$/.test(desired));
const graph=originalGraph(),parent=graph.rows.get(fixed.previousJournalHash);
while(!candidate){
  const response=await api('state');assert.equal(response.status,200);state=response.data;
  assert.equal(state.revision,0);assert.equal(state.stateHash,fixed.preStateHash);
  assert.equal(state.originalAnchor.parent,parent.journal);assert.equal(state.originalAnchor.root,graph.data.root);
  candidate=state.jobs.find(j=>j.kind==='move'&&j.unit===fixed.action.pieceId&&
    (desired?j.hash===desired:!!j.choiceKey&&!state.originalAnchor.choices.some(c=>c.choiceKey===j.choiceKey)));
  if(candidate)break;
  if(!state.busy){
    assert(!desired,'The requested action has no saved preview in this room');
    assert(nearbyBatches<3,'The completed native searches produced no new legal movement');
    const main=state.originalAnchor.choices.find(c=>c.action===fixed.proposalHash);
    const base=state.jobs.find(j=>j.choiceKey===main?.choiceKey);assert(base);
    const started=await api('search',{near:true,budget:1,action:base.hash,pre:state.stateHash});
    assert.equal(started.status,200);nearbyBatches++;
  }
  await wait(4000);
}
assert(candidate,'No matching native desk preview available');
const payload={root:graph.data.root,parent:parent.journal,pre:state.stateHash,action:candidate.hash};
for(const field of ['parent','pre','root','action']){
  const bad=await originalDraft({...payload,[field]:'0'.repeat(64)});assert.equal(bad.status,409);
}
console.log('Replaying player movement',candidate.unit,candidate.point,candidate.hash);
const verified=await originalDraft(payload);assert.equal(verified.status,200,JSON.stringify(verified.data));
const q=verified.data;assert.equal(q.status,'verified');assert.equal(q.parent,parent.journal);assert.equal(q.hand,102);
const duplicate=await originalDraft(payload);assert.equal(duplicate.status,200);assert.equal(duplicate.data.receipt,q.receipt);assert.equal(duplicate.data.line.task,q.line.task);
const req=originalChoiceRequest(q.line.task),r=req.receipt,checkpoint=checkedEndingCheckpoint(r);assert(checkpoint);
const db=openQueue();let raw;
try{
  const job=db.prepare('SELECT root FROM job WHERE id=?').get(candidate.job);
  const env=unpack(db.prepare('SELECT envelope FROM root WHERE id=?').get(job.root).envelope);
  const saved=requestedDraft(db,env,candidate.hash);assert(saved);assert.equal(env.roomId,'poland-r1-equipped-e101');
  assert.equal(env.stateHash,parent.state);raw=JSON.parse(saved.params);assert.equal(hash(raw),candidate.hash);
  assert.deepEqual(raw.parameters,r.proposal.parameters);assert.equal(hash(r.action),candidate.ruleActionHash);
}finally{db.close();}
assert.equal(q.checkpoint,checkpoint.checkpoint);assert.equal(q.receipt,r.journalHash);assert.equal(q.action,r.proposalHash);
const path=originalReplyLine(q.line.task,q.receipt);
assert.equal(path.rootJournal,graph.data.root);assert.equal(path.steps.at(-2).journal,parent.journal);
assert.equal(path.steps.at(-1).journal,q.receipt);
const result=await api('state');assert.equal(result.status,200);const row=result.data.nativeDrafts[candidate.hash];
assert.equal(row.receipt,q.receipt);
const same=previous?.line===q.line.task&&previous?.receipt===q.receipt;
const branch=same?previous.scene:(await api('branch',{job:q.line.task,receipt:q.receipt})).data.scene;
assert(/^b[a-f0-9]{12}$/.test(branch));
const evidence={asOf:new Date().toISOString(),scene:branch,sourceScene:scene,root:graph.data.root,parent:parent.journal,hand:102,
  desk:{job:candidate.job,proposalHash:candidate.hash,proposal:raw},unit:r.action.pieceId,nativeProposal:r.proposalHash,
  receipt:r.journalHash,checkpoint:q.checkpoint,line:q.line.task,wholePath:path.steps.length,comparedSourceParameters:true,
  bounds:row.bounds??{player1:['0/1','1/1'],player2:['0/1','1/1']},refusedMismatches:['parent','pre','root','action'],duplicateMatched:true,trainingTruth:false};
writeJson(file,evidence);console.log(JSON.stringify({scene:branch,unit:evidence.unit,point:candidate.point,receipt:evidence.receipt,task:evidence.line}));
