import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as m from '../packages/roster-strategist/roster-builder-inquiry-v1.mjs';
const out=process.argv[2],red=process.argv.includes('--red'),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const req=await read(dir+'/artifacts/'+c.requestRef+'.json'),state=await read(dir+'/workflow.json');
const w=state.work.find(w=>w.id===c.workId),step=w.operationState.correction.errors[0].repeatedFailure.order.steps[0];
const authority=req.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.builderCandidateAuthority.value;
if(red){assert.throws(()=>m.projectRosterBuilderInquiryStepV1(step,authority),{code:'ROSTER_WORKFLOW_BUILDER_CANDIDATE_AUTHOR_OWNERSHIP'});await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',error:'empty candidateEdits rejected despite no changed army',step,authority},null,2));console.log('RED actual empty-edit rejection');}
else{
 const original=JSON.stringify(step),p=m.projectRosterBuilderInquiryStepV1(step,authority);
 const args=JSON.parse(p.argumentsJson);assert.equal(JSON.stringify(step),original);assert.deepEqual(args.candidateEdits,{unitsToUpsert:[],unitIdsToRemove:[],tacticalCardEdits:{add:[],remove:[]}});assert.equal(args.maximumEvaluations,24);
 const nonempty=structuredClone(authority);nonempty.query.tacticalCardEdits.add=['tactical_cards:factory'];
 assert.deepEqual(JSON.parse(m.projectRosterBuilderInquiryStepV1(step,nonempty).argumentsJson).candidateEdits.tacticalCardEdits,{add:['tactical_cards:factory'],remove:[]});
 for(const edits of [{unitIdsToRemove:['marine']},{tacticalCardEdits:{add:['tactical_cards:factory'],remove:[]}},{unexpected:[]},{unitUpgradeEdits:[{}]}]){
  const bad={...step,argumentsJson:JSON.stringify({...JSON.parse(step.argumentsJson),candidateEdits:edits})};assert.throws(()=>m.projectRosterBuilderInquiryStepV1(bad,authority),{code:'ROSTER_WORKFLOW_BUILDER_CANDIDATE_AUTHOR_OWNERSHIP'});
 }
 const base={...step,argumentsJson:JSON.stringify({candidateInput:{units:[]}})};assert.throws(()=>m.projectRosterBuilderInquiryStepV1(base,authority));
 const bound={...step,bindings:[{argumentPointer:'/candidateInput',fromEvidenceNumber:295}]};assert.throws(()=>m.projectRosterBuilderInquiryStepV1(bound,authority));
 const a=req.promptNodes.find(n=>n.kind==='workflow_role_assignment');const projected=m.projectRosterBuilderMethodAssignmentV1(a);
 const contract=projected.inputs.builderMethodContract.value;assert.deepEqual(Object.keys(contract.inputSchema.properties).sort(),['generationPolicy','maximumEvaluations','maximumMutationDepth','startOffset']);assert(!projected.inputs.builderCandidateAuthority.value.instruction.includes('YOU own'));
 for(const x of projected.inputs.selectedMethodContracts.value.contracts){assert(!x.contract.argumentsShape.candidateEdits);assert(!x.contract.candidateRevision);assert(!x.contract.inputSchema.properties.candidateInput);}
 assert.equal(m.projectRosterBuilderMethodAssignmentV1({...a,role:'roster_workflow_strategy_decision'}).role,'roster_workflow_strategy_decision');
 await fs.writeFile(out+'/local.json',JSON.stringify({status:'passed',checks:['actual empty fields compile to exact author edits','nonempty author edits retained despite empty echo','different candidate mutations and bindings rejected','role-specific descriptor excludes author inputs'],realProviderCalls:0},null,2));console.log('GREEN 4 ownership boundaries');
}
