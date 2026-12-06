// Concrete v999 defect: natural-language authorization has no machine-readable
// proof scope. Historical artifacts are read-only; injected claims are NOT facts.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterDecisionInvestigationErrorV1,rosterDecisionInquiryDispatchV1,
  projectRosterWorkflowFactInquiryV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {ROSTER_WORKFLOW_STRATEGY_DECISION_CONTRACT_V1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c01-'));
const files=['latest-request.json','latest-reply.json'];
const source=path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence');
const bytes=await Promise.all(files.map(f=>fs.readFile(path.join(source,f))));
const [request,reply]=bytes.map(b=>JSON.parse(b));
const checks=[];
try{
  const projected=projectRosterAuthorCommandV1({request,output:reply.output});
  assert.deepEqual(projected.errors,[]);
  const original=projected.output.decisions[0];
  assert.equal(rosterDecisionInvestigationErrorV1(original),null,'Historical contract remains interpretable');
  // RED on old code: the same proposal is admitted even when the caller requires
  // a decision-relevant, scoped proof obligation for the new protocol.
  assert.equal(rosterDecisionInvestigationErrorV1(original,{requiredProofContractVersion:1})?.code,
    'investigation_proof_contract_required','New requests must not admit an unspecified proof scope');
  checks.push('historical_v999_missing_proof_rejected_only_under_new_contract');
  const q=original.nextInvestigation.questionNumbers[0];
  const updated=structuredClone(original);
  updated.nextInvestigation.proofContract={version:1,obligations:[{
    questionNumber:q,planClaimPath:'/plan/deploymentConcept',
    observation:'arrival_round',proofRequirement:'conditional_witness',
    conditions:['OFFLINE INJECTION: same map and army; opposing positions fixed, no promised future score'],
    roundScope:{kind:'bounded_rounds',throughRound:2},
    ifSupported:'Support the conditional arrival route, subject to recorded interference assumptions.',
    ifRefuted:'Change the route, arrival target or assigned unit; do not invent a result.'
  }]};
  assert.equal(rosterDecisionInvestigationErrorV1(updated,{requiredProofContractVersion:1}),null);
  const schema=ROSTER_WORKFLOW_STRATEGY_DECISION_CONTRACT_V1.providerSchema;
  const envelope={action:'finish',publicReason:'Offline concrete bug reproduction',reads:[],catalogueQueries:[],decisions:[updated]};
  assert.equal(validate(schema,envelope).ok,true,'Producer schema and semantic validator must agree');
  assert.equal(validate(schema,{...envelope,decisions:[original]}).ok,false,'New schema requires proofContract');
  checks.push('new_schema_and_validator_agree');
  const invalid=(change,code)=>{const d=structuredClone(updated);change(d.nextInvestigation.proofContract);
    assert.equal(rosterDecisionInvestigationErrorV1(d,{requiredProofContractVersion:1})?.code,code);};
  invalid(c=>c.version=2,'investigation_proof_contract_invalid');
  invalid(c=>c.obligations.push(structuredClone(c.obligations[0])),'investigation_proof_question_coverage');
  invalid(c=>c.obligations[0].questionNumber=1,'investigation_proof_question_coverage');
  invalid(c=>c.obligations[0].proofRequirement='source_fact','investigation_proof_requirement_mismatch');
  invalid(c=>c.obligations[0].roundScope={kind:'current_state',throughRound:null},'investigation_arrival_scope_required');
  checks.push('wrong_version_duplicate_wrong_question_and_unanswerable_shape_rejected');
  const noInvestigation={...structuredClone(original),disposition:'retain',nextInvestigation:null};
  assert.equal(rosterDecisionInvestigationErrorV1(noInvestigation,{requiredProofContractVersion:1}),null);
  assert.equal(rosterDecisionInquiryDispatchV1(noInvestigation).dispatch,false);
  assert.equal(rosterDecisionInquiryDispatchV1(updated).dispatch,true);
  checks.push('retain_does_not_force_an_inquiry_or_grant_acceptance');
  const inputs=await projectRosterWorkflowFactInquiryV1({work:{role:'roster_workflow_experiment_planner',
    investigationFor:'offline-c01',inputs:{decision:{source:'literal',value:{decisions:[updated]}}}},
    state:{evidence:[]},readArtifact:async()=>{throw Error('No extra history should be needed');}});
  assert.deepEqual(inputs.question.value.authorization.proofContract,updated.nextInvestigation.proofContract);
  assert.deepEqual(inputs.question.value.necessaryQuestions,[original.dataQuestions[q-1].question]);
  checks.push('actual_fact_input_projection_preserves_exact_question_and_proof_contract');
  for(let i=0;i<files.length;i++)assert.deepEqual(await fs.readFile(path.join(source,files[i])),bytes[i]);
  const result={status:'passed',checks,sourceHashes:Object.fromEntries(files.map((f,i)=>[f,createHash('sha256').update(bytes[i]).digest('hex')])),
    fixture:'v999 historical reply plus explicitly injected new protocol proposal',modelCalls:0,nativeActions:0,
    sourceWrites:0,productionCheckpointWrites:0,trainingTruth:false,canAffectRules:false,
    limitations:['No proof of bounded arrival execution','No real model use or final Plan convergence','Tool-scope admission belongs to C02']};
  await fs.writeFile(path.join(dir,'result.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({dir,...result},null,2));
}catch(error){
  await fs.writeFile(path.join(dir,'result.json'),JSON.stringify({status:'failed',checks,error:error.message,modelCalls:0,nativeActions:0,productionCheckpointWrites:0},null,2)+'\n');
  console.error(JSON.stringify({dir,status:'failed',error:error.message}));throw error;
}
