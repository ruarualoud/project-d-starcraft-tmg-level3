// Reproduce actual198: a pre-design review demanded its own future measurement
// while accepting contradictory cost prose. Synthetic replies are protocol
// injections, never strategy evidence. Original workflow/artifacts stay read-only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterWorkflowAcceptanceStageV1,projectRosterReviewDataQuestionsV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {createRosterComparisonValueReviewWorkV1,assessRosterComparisonValueReviewV1,ROSTER_COMPARISON_VALUE_OBLIGATIONS_V1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonPremisesV1} from '../packages/roster-strategist/roster-comparison-premises-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const out=await fs.mkdtemp(root+'/build/slice272-value-review-stage-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const saved=JSON.parse(await fs.readFile(base+'/result-196.json','utf8'));
  const source=await resolveRosterComparisonDesignRequestV1({state,cycle:saved.cycle,readArtifact});
  const draft=await readArtifact(state.draftRef);
  const request=JSON.parse(await fs.readFile(base+'/request-196.json','utf8')).request;
  const ref=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentToolCapabilities.artifactRef;
  const work=createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue:await readArtifact(ref)});
  const stage=rosterWorkflowAcceptanceStageV1(work);
  report.actualStage=stage.stage;
  assert.equal(stage.stage,'comparison_question_admission','pre-design value review must not inherit final Plan proof obligations');
  assert.equal(stage.currentAuthorizedMeasurementsRequired,false);
  assert.equal(stage.wholePlanAcceptance,false);
  report.checks.push('specific pre-design stage, not adopted-outcome certification');
  const {prepareRosterComparisonValueReviewRequestV1}=await import('../packages/roster-strategist/roster-comparison-value-review-v1.mjs');
  const {ROSTER_WORKFLOW_CLASSIFIED_REVIEW_CONTRACT_V1}=await import('../packages/roster-strategist/roster-workflow-read-role-v1.mjs');
  const prepared=prepareRosterComparisonValueReviewRequestV1({inputs:work.inputs,
    request:{userMessage:'GENERIC_FINAL_REVIEW_SENTINEL',responseFormat:{schema:ROSTER_WORKFLOW_CLASSIFIED_REVIEW_CONTRACT_V1.providerSchema}}});
  assert.ok(!prepared.userMessage.includes('GENERIC_FINAL_REVIEW_SENTINEL'));
  const question={question:'The declared comparison outcome is not measured yet.',classification:'experiment_measurement',
    targetPath:'/decisionPolicy/observableRelevance',publicReason:'Synthetic: due only after executing this declared comparison.',evidenceNumbers:[]};
  const checks=ROSTER_COMPARISON_VALUE_OBLIGATIONS_V1.map(o=>({checkId:o.checkId,verdict:'supported',
    publicReason:'Synthetic protocol injection, not a substantive approval.',evidenceNumbers:[14],conditions:[],dataQuestions:[]}));
  checks[0].dataQuestions=[question];
  const premiseContract=work.inputs.comparisonPremises.value;
  assert.ok(premiseContract.premises.some(p=>p.text.includes('Medpack reaction')),'actual false prose must be exposed verbatim, not replaced by correct rule fields');
  const audit={version:1,rows:premiseContract.premises.map(p=>({premiseId:p.premiseId,verdict:'supported',
    publicReason:'Synthetic meaning verdict.',evidenceNumbers:[14],numericAssertions:[],sourceAssertions:[]})),
    tradeoff:{verdict:'supported',retainedComponentQuotes:[premiseContract.premises[0].text],
      foregoneBenefitQuotes:[premiseContract.premises[0].text],publicReason:'Synthetic local preference.'}};
  const payload={action:'finish',publicReason:'Synthetic.',reads:[],checks,premiseAudit:audit};
  assert.equal(validate(prepared.responseFormat.schema,payload).ok,true);
  assert.equal(validate(ROSTER_WORKFLOW_CLASSIFIED_REVIEW_CONTRACT_V1.providerSchema,payload).ok,false,
    'experiment_measurement must not become a general final-release escape');
  const projected=projectRosterReviewDataQuestionsV1(checks[0],{allowExperimentMeasurement:true});
  assert.deepEqual(projected.requiredData,[]);assert.deepEqual(projected.pendingMeasurements,[question]);
  assert.throws(()=>projectRosterReviewDataQuestionsV1(checks[0]),/INVALID/);
  report.checks.push('pending measurement preserved explicitly, admitted only in this stage, never answered or final-approved');
  const original=JSON.parse(await fs.readFile(base+'/reply-198.json','utf8')).output;
  assert.equal(validate(prepared.responseFormat.schema,original).ok,false,'old aggregate-only reply must not silently pass new per-premise checks');
  const facts=premiseContract.ruleFacts;
  const medpack=facts.find(f=>f.abilityName==='Medpack');assert.ok(medpack);
  const bad=structuredClone(audit);
  const index=premiseContract.premises.findIndex(p=>p.text.includes('Medpack reaction'));
  bad.rows[index].sourceAssertions=[{factKey:medpack.factKey,field:'activationKind',claimedValue:'reaction'}];
  assert.ok(assessRosterComparisonPremisesV1({contract:premiseContract,audit:bad,checks}).errors
    .some(e=>e.code==='comparison_premise_rule_contradiction'));
  bad.rows[index].verdict='requires_revision';
  const rejectedChecks=structuredClone(checks);rejectedChecks[1].verdict='requires_revision';
  assert.deepEqual(assessRosterComparisonPremisesV1({contract:premiseContract,audit:bad,checks:rejectedChecks}).errors,[],
    'honest semantic rejection returns to author, not endless reviewer formatting repair');
  report.checks.push('false prose remains visible; extracted source contradiction cannot pass; honest rejection is valid');
  const fakeRef='injected-value-review-stage-result';
  let result={value:{checks:checks.map(c=>({...projectRosterReviewDataQuestionsV1(c,{allowExperimentMeasurement:true}),
    evidenceRefs:[{id:'source:synthetic',artifactRef:'not-real-evidence'}]})),premiseAudit:audit}};
  const completed={...state,work:[...state.work,{...work,status:'evidence_ready',resultRef:fakeRef}]};
  const read=ref=>ref===fakeRef?Promise.resolve(result):readArtifact(ref);
  const accepted=await assessRosterComparisonValueReviewV1({state:completed,draft,source,readArtifact:read});
  assert.equal(accepted.status,'accepted');assert.equal(accepted.approval.planApproved,false);
  assert.deepEqual(accepted.approval.pendingMeasurements,[question]);
  result.value.premiseAudit=bad;result.value.checks[1].verdict='requires_revision';
  assert.equal((await assessRosterComparisonValueReviewV1({state:completed,draft,source,readArtifact:read})).status,'rejected');
  result.value.premiseAudit=audit;result.value.checks[1].verdict='supported';
  result.value.checks[0].dataQuestions=[{question:'Missing rule trigger.',classification:'necessary_fact',publicReason:'Synthetic unresolved prerequisite.',evidenceNumbers:[]}];
  assert.equal((await assessRosterComparisonValueReviewV1({state:completed,draft,source,readArtifact:read})).status,'rejected');
  report.checks.push('same product gate preserves pending measurement but blocks actual prerequisite or rejected premise');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
