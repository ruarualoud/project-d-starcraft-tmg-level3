import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {firstDeploymentFactsVersion,readFirstDeploymentFacts,renderDeploymentEvidence} from '../wave4-r23-deployment-first-plan-20261204/cross-831bf110/runtime/packages/online-agent-session/deployment-first-plan-facts-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-r23-deployment-first-plan-20261204/cross-831bf110/runtime/packages/authoritative-engine/referee-crypto-v1.mjs';
const dir=import.meta.dirname;
const json=f=>JSON.parse(fs.readFileSync(path.resolve(dir,f)));
const current=json('single-live/result.public.json'),previous=json('../wave4-r23-deployment-reachability-20261204/Gate-planning/result.public.json');
const prompt=JSON.parse(gunzipSync(fs.readFileSync(path.join(dir,'single-live/prompt.private.gz'))));
const node=id=>prompt.nodes.find(n=>n.nodeId===id)?.content;
const {placements,observation}=node('deployment-choice-review'),table={version:firstDeploymentFactsVersion,placements,observation};
const raw=current.submissions[0].arguments,old=previous.submissions[0].arguments,error=(code,msg)=>Object.assign(Error(msg),{code});
const review=readFirstDeploymentFacts(raw,table,raw.recommendedCandidateId,error);
const oldNode=placements.find(r=>r.candidateId===old.recommendedCandidateId);
assert.equal(review.selectedCandidateId,oldNode.candidateId);
assert.equal(review.priority.kind,'remaining_supply'); assert.equal(review.priority.value,0);
assert.equal(review.alternative.kind,'remaining_supply'); assert.equal(review.alternative.value,1);
assert(raw.assessment.evidenceAgainst.includes(observation.observedFactRef));
const facts=node('candidate-evidence-facts').facts;
const input={firstDeploymentFacts:table,candidateEvidenceFacts:facts};
assert.throws(()=>renderDeploymentEvidence(raw,input,review,error),{code:'PLANNER_DEPLOYMENT_UNVERIFIED_FACT_TEXT'});
const allowed=new Set([observation.observedFactRef,...placements.flatMap(r=>r.facts.map(f=>f.factRef)),...facts.map(f=>f.factId)]);
const receipts=node('current-query-receipts');
const invalid=[];
function inspect(where,values){
  for(const [i,v] of values.entries())if(!allowed.has(v)){
    const receipt=receipts.find(r=>r.queryReceiptHash===v);
    invalid.push({field:where+'['+i+']',value:v,kind:receipt?'query_receipt':'uncited_text',queryKind:receipt?.queryKind});
  }
}
for(const k of ['evidenceFor','evidenceAgainst'])inspect('assessment.'+k,raw.assessment[k]);
for(const k of ['visibleFacts','calculations'])inspect('publicPlanSummary.'+k,raw.publicPlanSummary[k]);
for(const c of raw.candidateComparisons){
  const row=placements.find(r=>r.candidateId===c.candidateId);
  if(row)inspect('candidateComparisons.'+row.unitName+'.evaluation',[c.evaluation]);
}
assert.equal(invalid[0].field,'assessment.evidenceFor[0]');assert.equal(invalid[0].kind,'query_receipt');
assert(!current.boundary.accepted && current.exactReplay===null && !current.finalPlanner);
assert.equal(current.finalStage,'planning');assert.equal(current.roomActions,0);
const allAttempts={};
for(const name of fs.readdirSync(dir)){
  const file=path.join(dir,name,'provider-attempts.sqlite');
  if(!fs.existsSync(file))continue;
  const db=new DatabaseSync(file,{readOnly:true});
  try {allAttempts[name]=db.prepare('select count(*) as n from sc_provider_attempts').get().n;}finally{db.close();}
}
assert.equal(Object.values(allAttempts).reduce((a,b)=>a+b,0),1);assert.equal(allAttempts['single-live'],1);
assert.equal(current.attempts[0].prompt_assembly_hash,prompt.promptArtifactHash);
const {promptArtifactHash,...body}=prompt;assert.equal(hash(body),promptArtifactHash);
assert.equal(current.attempts[0].status,'completed');assert.equal(current.attempts[0].usage_known,1);
function times(x){const a=x.attempts[0];return {decisionMs:x.decideMs,providerReservedToSettledMs:Date.parse(a.settled_at)-Date.parse(a.reserved_at),
  providerDispatchedToSettledMs:Date.parse(a.settled_at)-Date.parse(a.dispatched_at),providerInput:a.reported_input_units,providerOutput:a.reported_output_units};}
const summary={commit:json('loading.public.json').commit,room:current.room,board:current.board,promptArtifactHash,
  decisionBasis:review,chosen:oldNode.unitName,newRow:oldNode.ref,oldRow:old.deploymentChoiceReview.selectedRow,oldAccepted:previous.acceptedDuringRun,newAccepted:current.boundary.accepted,
  coldReplay:current.exactReplay,acceptedStructuredFields:true,observationInEvidenceAgainst:true,invalid,
  options:placements.map(r=>({unit:r.unitName,ref:r.ref,models:r.modelCount,supply:r.supplyCost,remaining:r.remainingSupply,placementReceiptKind:receipts.find(q=>q.queryReceiptHash===r.receiptRef).queryKind})),
  previous:times(previous),current:times(current),firstVerdictMs:current.boundary.elapsedMs,attemptCounts:allAttempts,roomActions:0};
fs.writeFileSync(path.join(dir,'comparison.public.json'),JSON.stringify(summary,null,2)+'\n');console.log(invalid.length,summary.previous,summary.current);
