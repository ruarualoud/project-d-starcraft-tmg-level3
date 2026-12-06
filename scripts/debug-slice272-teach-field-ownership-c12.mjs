// Actual B purpose:v2: four schema-owned parent fields were nested in decisionTest.
// Exercise both saved-reply eligibility and the normal product execution seam.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterProviderOutputReferencesV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {projectSchemaOwnedParentFieldsV1} from '../packages/structured-generation/schema-owned-field-projection-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=original.work.find(w=>w.id==='product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:purpose:v2');
const replyRef=work.operationState.correction.originalReplyRef;
const call=work.operationState.calls.find(c=>c.replyRef===replyRef);
const request=await read(call.requestRef),reply=await read(replyRef),before=JSON.stringify(reply);
const out=await fs.mkdtemp(root+'/build/slice272-teach-field-ownership-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const recover=(w=work,r=reply)=>projectRosterWorkflowSavedSchemaRevalidationV1({state:original,work:w,reply:r,request});
  const recovery=recover();
  assert.ok(recovery,'actual Teach nesting error has no lossless same-product recovery');
  assert.equal(recovery.originalReplyRef,replyRef);
  assert.equal(recovery.providerReplayed,false);assert.equal(recovery.finalApprovalGranted,false);
  assert.equal(recovery.fieldOwnershipProjection.length,4);
  assert.ok(recovery.fieldOwnershipProjection.every(p=>p.rule==='schema_owned_parent_field_relocation_v1'&&p.valuePreserved&&p.semanticApprovalGranted===false));
  assert.equal(recovery.revalidationKey,recover().revalidationKey);
  report.checks.push('actual saved reply gets stable one-time structural revalidation, not semantic approval');
  const conflicting=structuredClone(reply);
  conflicting.output.proposals[0].comparisonPurpose.mechanismSteps=['different existing owner'];
  assert.equal(recover(work,conflicting),null,'occupied owner must not be overwritten');
  const unknown=structuredClone(reply);unknown.output.proposals[0].comparisonPurpose.decisionTest.unknownInstruction='do not drop';
  assert.equal(recover(work,unknown),null,'unknown nonempty content must not disappear');
  const missing=structuredClone(reply);delete missing.output.proposals[0].comparisonPurpose.decisionTest.invalidIf;
  assert.equal(recover(work,missing),null,'missing value must not be invented');
  const forged=structuredClone(reply);forged.output.proposals[0].comparisonPurpose.decisionTest.decisionPolicy.contentHash='not-issued';
  assert.equal(recover(work,forged),null,'unissued request reference must not be expanded');
  for(const mutate of [w=>w.operationState.pending={requestRef:'pending'},w=>w.status='running',w=>w.operationState.correction.errors.push({code:'semantic_failure'})]){
    const changed=structuredClone(work);mutate(changed);assert.equal(recover(changed),null);
  }
  report.checks.push('conflict, unknown, missing, active call and mixed semantic failures stay rejected');
  let state=structuredClone(original);const memory=new Map();
  for(const w of state.work){
    if(w.id!==work.id){if(!w.resultRef){w.status='superseded';w.inputRef??='controlled-not-dispatchable';}continue;}
    w.status='ready';w.failure=null;w.operationState.revalidateReplyRef=replyRef;
  }
  const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},
    get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,structuredClone(value));return ref;}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:request.sessionId,
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
      restoreHypotheticalBranch:async()=>{},restoreFormationSelectionBranch:async()=>{},restoreProjectedScenarioBranch:async()=>{},restoreNativeActionBranch:async()=>{}},
    builderPort:{evaluateRosterCandidate:()=>{throw Error('NO_BUILDER_REQUERY');}},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER_REPURCHASE');}}});
  await run.advance({concurrency:1});
  const after=state.work.find(w=>w.id===work.id);
  assert.equal(after.operationState.calls.length,work.operationState.calls.length);
  assert.ok(after.operationState.revalidations?.some(r=>r.replyRef===replyRef),'normal Run must actually consume the original reply');
  assert.ok(!after.operationState.correction?.errors?.some(e=>e.code==='schema'),'normal Run must apply the same structural projection');
  const result=await store.get(after.resultRef);
  const decoded=projectRosterProviderOutputReferencesV1({request,output:reply.output});assert.equal(decoded.errors.length,0);
  const projectedOutput=projectSchemaOwnedParentFieldsV1(decoded.output,request.responseFormat.schema);
  assert.equal(validate(request.responseFormat.schema,projectedOutput.output).ok,true);
  assert.equal(projectSchemaOwnedParentFieldsV1(projectedOutput.output,request.responseFormat.schema).projection.length,0);
  const projected=projectedOutput.output.proposals[0].comparisonPurpose;
  const prior=decoded.output.proposals[0].comparisonPurpose;
  for(const key of ['participantConfigurationsByArm','mechanismSteps','invalidIf','sceneRequirementsByArm'])assert.deepEqual(projected[key],prior.decisionTest[key]);
  const expectedTest=structuredClone(prior.decisionTest);
  for(const key of ['participantConfigurationsByArm','mechanismSteps','invalidIf','sceneRequirementsByArm'])delete expectedTest[key];
  assert.deepEqual(projected.decisionTest,expectedTest);
  assert.equal(report.providerCalls,0);assert.equal(JSON.stringify(reply),before);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.resultStatus=result.value?.status??after.status;
  report.remainingSemanticErrors=after.operationState.correction?.errors??[];
  report.actualWorkStatus=after.status;report.actualFailure=after.failure;
  report.checks.push('normal product Run revalidates original paid reply; structural gate passes, semantic/source failures are not bypassed; all four values and decision test exact; no production checkpoint writes');
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
