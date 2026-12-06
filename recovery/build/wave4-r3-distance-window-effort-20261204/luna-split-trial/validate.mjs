import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read,hash,c,first,loadFrame} from '../../fixture.mjs';
import {projectStarcraftTmgSubmittedPlanningV1 as project,normalizeTest} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {assemble,checkSelection,refMap,base} from './split.mjs';
const folder=import.meta.dirname+'/';
function verifiedReceipts(p) {
 const seen=[];
 for(const m of p.agentLoop.continuationMessages.filter(m=>m.role==='tool')){
  const r=JSON.parse(m.content);
  if(!r.queryReceiptHash)continue;
  assert(p.receipt.queryReceiptHashes.includes(r.queryReceiptHash));
  const durableFiles=[folder+'full-first.query.json',folder+'../query-bound/receipt.public.json'];
  let durable=r;
  for(const file of durableFiles){
   if(!fs.existsSync(file))continue;
   const candidate=read(file);
   if(candidate.queryReceiptHash===r.queryReceiptHash){
    const {queryReceiptHash,...body}=candidate;assert.equal(hash(body),queryReceiptHash);
    assert.equal(candidate.authority.stateHash,p.receipt.stateHash);
    durable=candidate;break;
   }
  }
  seen.push(durable);
 }
 return seen;
}
export function judge(raw,p) {
 const {input}=loadFrame(first);
 try{
  const actual=normalizeTest(project(raw,input,{terminal:true}),input,verifiedReceipts(p));
  const action=c.actionIndex.find(a=>a.id===actual.recommendedCandidateId);
  return {accepted:true,ref:raw.actionSelection.ref,canonicalId:actual.recommendedCandidateId,action:action.action.actionType,unit:action.action.pieceId??null,choice:refMap.get(raw.actionSelection.ref),reason:actual.reserveComparison?.choiceReason??actual.assessment?.currentGoal,actual};
 }catch(err){return {accepted:false,code:err.code??null,reason:err.message,fields:err.reserveRepairFields??[err.reserveRepairField].filter(Boolean)};}
}
if(process.argv[2]==='regress'){
 const a=read(folder+'../responses-low/turn-2.response.json').output.providerTurn.toolCalls[0].arguments;
 const corr=read(folder+'../responses-low/turn-13.response.json').output.providerTurn.toolCalls[0].arguments;
 const accepted=read(folder+'../full-path-low/result.public.json').plan.reserveComparison;
 const s={selectedRef:a.actionSelection.ref,alternativeRef:accepted.otherPlacements[0].ref,tradeoff:accepted.choiceReason};
 assert.throws(()=>checkSelection({...s,alternativeRef:s.selectedRef}));
 const orig=structuredClone(a);orig.reserveComparison.otherPlacements=accepted.otherPlacements;
 const {choiceReason,...reserveEvidence}=orig.reserveComparison;
 const dp={reviseSelection:null,reserveEvidence,currentGoal:a.plan.currentGoal,strategicDelta:a.plan,assessment:a.assessment,informationNeeds:a.informationNeeds,candidateComparisons:a.candidateComparisons,publicPlanSummary:a.publicPlanSummary,followUp:{plannedFollowUpActions:a.lifecycleAssessment.plannedFollowUpActions,successorEvidenceRef:a.lifecycleAssessment.successorEvidenceRef,opportunityCostSummary:a.lifecycleAssessment.opportunityCostSummary},formationIntent:null,assetIntent:null};
 const restored=assemble(s,dp);
 assert.equal(judge(restored,base).accepted,true,JSON.stringify(judge(restored,base)).slice(0,480));
 for(const key of ['plan','assessment','informationNeeds','candidateComparisons','publicPlanSummary','lifecycleAssessment'])assert.deepEqual(restored[key],orig[key]);
 const pass=[...refMap.values()].find(r=>r.action==='pass');const seed=assemble(s,{...dp,reviseSelection:{selectedRef:pass.ref,alternativeRef:s.selectedRef,tradeoff:'Wait for the opponent.'}});
 assert.equal(seed.actionSelection.ref,pass.ref);assert.deepEqual(new Set(seed.lifecycleAssessment.forfeitedCurrentActionTypes),new Set(['deploy','resolve_relocation_ability']));assert.equal(judge(seed,base).accepted,false);
 console.log('Native accepted known deployment, preserved strategy/lifecycle fields, rejected unsupported Pass and retained revision option.');
}
