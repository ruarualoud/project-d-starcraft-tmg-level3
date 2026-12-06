import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {projectRosterInactiveSpatialScopeV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {rosterInvestigationCapabilityContractV1,rosterInvestigationCapabilityErrorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {validateStarcraftTmgHostJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';

const directory=path.resolve(import.meta.dirname,'../build/wave4-hosted-agent/stukov-taldarim-dual-authored/workspace/decision-workflows');
const read=async (id,ref)=>JSON.parse(await readFile(path.join(directory,id,'artifacts',ref+'.json'),'utf8'));
const s1='decision-db74f469-5d30-47d6-a62a-c754f34a5fb5',s2='decision-cfacfc26-35d9-4950-932c-021b3d0d505a';
const [oldRequest,oldReply,builder]=await Promise.all([
  read(s1,'15ca7bd666b7ae385675b9d5bb864f8cd53ee9984d89fbbcf52710c3169445a1'),
  read(s1,'f92a6a4dc7914b9d289280126d0fab8ae3de2140daf77a251ce27697da2b18a0'),
  read(s2,'beb602547139cf6ac87ec42f3f453b6a02ea2c1499ab94dfe97bef48fcbf2355')]);
const {projectRosterAdjacentBuilderPagesV1}=await import('../packages/roster-strategist/roster-builder-page-comparison-v1.mjs');
const olderPage='bf4651305faeedd85a708bae2ee298e61b2ebdf35c6588e045d80f8e018f537d';
const newerPage='b136263eeb343b4441959366e0d1b4a30f24fab811837e280e2ba6533d9e0c67';
const older=await read(s2,olderPage),newer=await read(s2,newerPage);
const payload=x=>x.value??x;
const army=payload(older).receipt.sourceCandidateHash;
const pageScope={army,rules:'same-rules',source:'same-source'};
const pageEntries=[olderPage,newerPage].map((artifactRef,i)=>({id:'tool:'+i,number:20+i,
  kind:'tool_receipt',title:'builder_branches: test',bindings:pageScope,artifactRef}));
const comparePages=(previous=older,latest=newer,entries=pageEntries)=>projectRosterAdjacentBuilderPagesV1({
  directory:entries,scope:pageScope,readArtifact:async ref=>ref===olderPage?previous:latest});
const observed=await comparePages();
assert.deepEqual([observed.previous.startOffset,observed.latest.startOffset,observed.sourceCandidateMinerals,
  observed.previous.smallestObservedDistanceToBudget,observed.latest.smallestObservedDistanceToBudget,
  observed.isLatestStrictlyCloser],[72,96,870,640,640,false]);
const differentPolicy=structuredClone(newer);payload(differentPolicy).receipt.generationPolicy='another_policy';
assert.equal(await comparePages(older,differentPolicy),null);
const incompatible=structuredClone(older);payload(incompatible).receipt.nextOffset=48;
assert.equal(await comparePages(incompatible),null);
const changedArmy=structuredClone(older);payload(changedArmy).receipt.sourceCandidateHash='different-base';
assert.equal(await comparePages(changedArmy),null);
const emptyPage=structuredClone(newer);payload(emptyPage).receipt.branches=[];
assert.equal((await comparePages(older,emptyPage)).isLatestStrictlyCloser,null);

const {prepareRosterReviewRepairRequestV1,projectRosterReviewRepairOutputV1}=await import('../packages/roster-strategist/roster-workflow-review-repair-v1.mjs');
const flatReview=await read(s2,'f6b7bfbd01ec4af762897cde6e35da00d184de1c630c2cbb3370e57eeca07959');
const mixed=(await read(s2,'55ea5927193ffa31cca8cda84c0f9bee4c0017670fe877487b1c400421a30fbd')).output;
assert.deepEqual(projectRosterReviewRepairOutputV1({request:flatReview,output:mixed}).errors.map(e=>e.code),['review_patch_read_and_write_mixed']);
const oldNode=flatReview.promptNodes.find(n=>n.kind==='review_semantic_repair');
const separate=prepareRosterReviewRepairRequestV1({...flatReview,promptNodes:flatReview.promptNodes.filter(n=>n!==oldNode),responseFormat:oldNode.originalResponseFormat});
const wire=command=>({publicReason:'test',command});
assert.equal(separate.responseFormat.outputContractRef.version,'1.1.0');
assert.equal(projectRosterReviewRepairOutputV1({request:separate,output:wire({action:'read',reads:mixed.reads})}).output.action,'read');
assert.equal(projectRosterReviewRepairOutputV1({request:separate,output:wire({action:'repair',checkPatches:mixed.checkPatches})}).output.action,'finish');
assert.equal(projectRosterReviewRepairOutputV1({request:separate,output:wire({action:'repair',reads:mixed.reads,checkPatches:mixed.checkPatches})}).errors[0].code,'review_patch_schema');

const correctedBase=structuredClone(flatReview);
correctedBase.promptNodes=correctedBase.promptNodes.filter(n=>n.kind!=='review_semantic_repair');
const pairNode={...observed,previous:{...observed.previous,evidenceNumber:260},latest:{...observed.latest,evidenceNumber:273}};
correctedBase.promptNodes.push(pairNode);
const assignedProof=correctedBase.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.reviewProofContext.value;
assignedProof.entries.push({evidenceNumber:260});
const independent=prepareRosterReviewRepairRequestV1({...correctedBase,responseFormat:oldNode.originalResponseFormat});
assert.equal(independent.responseFormat.outputContractRef.version,'1.1.1');
assert.equal(projectRosterReviewRepairOutputV1({request:independent,output:wire({action:'repair',checkPatches:mixed.checkPatches})}).errors[0].code,'review_patch_schema');
assert.equal(projectRosterReviewRepairOutputV1({request:independent,output:wire({action:'read',reads:[{evidenceNumber:260,pointer:'/receipt/branches/0/mineralSpent'}]})}).output.action,'read');

const {prepareRosterComparisonOwnerCriterionV1,projectRosterComparisonOwnerCriterionV1}=await import('../packages/roster-strategist/roster-comparison-intent-v1.mjs');
const legacyOwner=await read(s1,'c20e732b8c2265d164899b64f33af3aaa8e830c4959de1b31f129794f037899b');
const invalidOwner=(await read(s1,'67d32d349d114c74d9dfa3adaa330517d86b45068be6affeee888142fde6d64f')).output;
const {comparisonOwnerCriterionState:oldOwner,...priorOwner}=legacyOwner;
const ownerBase={...priorOwner,promptNodes:priorOwner.promptNodes.filter(n=>n.kind!=='owner_criterion_algebra'),responseFormat:oldOwner.originalResponseFormat};
const ownerWire=prepareRosterComparisonOwnerCriterionV1(ownerBase);
assert.equal(ownerWire.responseFormat.outputContractRef.version,'1.1.1');
const ownerDecision={action:'decide',decision:structuredClone(invalidOwner.decision),newQuestions:invalidOwner.newQuestions,questionUpdates:invalidOwner.questionUpdates};
const chooseOwner=command=>projectRosterComparisonOwnerCriterionV1({request:ownerWire,output:{publicReason:'fixture',command}});
assert.equal(chooseOwner(ownerDecision).errors[0].code,'owner_criterion_wire_invalid');
delete ownerDecision.decision.comparisonClosureRequest;
const noChange=structuredClone(ownerDecision);
noChange.decision.disposition='retain';delete noChange.decision.mutation;
assert.equal(chooseOwner(noChange).output.decision.comparisonClosureRequest,null);
assert.equal(chooseOwner(noChange).output.decision.mutation,null);
const missingEdit={...noChange,decision:{...noChange.decision,disposition:'revise',mutation:null}};
assert.equal(chooseOwner(missingEdit).errors[0].code,'owner_criterion_wire_invalid');
assert.equal(chooseOwner({...ownerDecision,reads:invalidOwner.reads}).errors[0].code,'owner_criterion_wire_invalid');
assert.deepEqual(chooseOwner({action:'read',reads:invalidOwner.reads}).output.reads,invalidOwner.reads);
assert.equal(prepareRosterComparisonOwnerCriterionV1({...ownerBase,promptNodes:[...ownerBase.promptNodes,{kind:'comparison_closure_contract',version:2}]}).responseFormat.outputContractRef.version,'1.0.0');

for(const [seat,ref,replyRef] of [
  [s1,'8c79102621fe4237efb33c5febed456baf0c46a1580e961716fd4f161eaf909b','9d6472c09754f797905058dd71e9ab0762d604bad9c32607425d15f315c45eeb'],
  [s2,'2ec006bf1d81fdd6a387efe6e84ab359c940fb2a7fc5adce16685569cd0a5571','a2ddd73a43daa406ed9d9fd4bd286db911ab42ff98f6e97c42e469139ac35936']]){
  const saved=await read(seat,ref),paid=(await read(seat,replyRef)).output;
  const {comparisonOwnerCriterionState:state,...rest}=saved;
  const fresh=prepareRosterComparisonOwnerCriterionV1({...rest,promptNodes:rest.promptNodes.filter(n=>n.kind!=='owner_criterion_algebra'),responseFormat:state.originalResponseFormat});
  assert.equal(fresh.comparisonOwnerCriterionState.scopedMutationVersion,1);
  const decision=structuredClone(paid.decisions?.[0]??paid.decision);
  delete decision.comparisonClosureRequest;
  if(decision.disposition!=='revise')delete decision.mutation;
  const cmd=paid.decisions?{action:'finish',decisions:[decision]}:{action:'decide',newQuestions:paid.newQuestions,decision};
  const project=command=>projectRosterComparisonOwnerCriterionV1({request:fresh,output:{publicReason:'fixture',command}});
  assert.equal(project({...cmd,reads:paid.reads}).errors[0].code,'owner_criterion_wire_invalid');
  const projected=project(cmd).output;
  assert.deepEqual(Object.keys(projected).sort(),Object.keys(paid).sort());
  assert.deepEqual(projected.reads,[]);
  const chosen=projected.decisions?.[0]??projected.decision;
  assert.deepEqual(chosen.mutation,paid.decisions?.[0]?.mutation??paid.decision?.mutation??null);
}

{
const wrongSelection=await read(s1,'8d4c6a55404e9527a8b49b963e1f8df82e915dc6da3fe3a02cbb218ffc480931');
const wrongWire=(await read(s1,'7e3cf76ccd17e219255309dea29cd37dabfab5a10c3eb81f9f4135b202492ded')).output;
const {comparisonOwnerCriterionState:candidateState,...candidateRequest}=wrongSelection;
const selectedForm=prepareRosterComparisonOwnerCriterionV1({...candidateRequest,
  promptNodes:candidateRequest.promptNodes.filter(n=>!['owner_criterion_algebra','unassigned_comparison_owner_command'].includes(n.kind)),
  responseFormat:candidateState.originalResponseFormat});
assert.equal(selectedForm.comparisonOwnerCriterionState.exactOptionSelectionVersion,1);
const offered=selectedForm.promptNodes.find(n=>n.kind==='exact_budget_candidate_selection').evidenceNumbers;
assert.equal(offered.length,4);
const newWire=structuredClone(wrongWire),chosen=newWire.command.decision??newWire.command.decisions[0],oldMutation=chosen.mutation;
chosen.mutation={method:'select_exact_budget_candidate',sourceEvidenceNumber:offered[0],plan:oldMutation.plan,retainedSectionReasons:oldMutation.retainedSectionReasons};
const getSelection=()=>projectRosterComparisonOwnerCriterionV1({request:selectedForm,output:newWire});
let settled=getSelection();assert.deepEqual(settled.errors,[]);
let adoption=(settled.output.decision??settled.output.decisions[0]).mutation;
assert.equal(adoption.rosterBranchSelection,null);assert.deepEqual(adoption.rosterCandidateSelection,{sourceEvidenceNumber:offered[0]});
assert.deepEqual(adoption.plan,oldMutation.plan);
chosen.mutation.sourceEvidenceNumber=999999;
assert.equal(getSelection().errors[0].code,'owner_criterion_wire_invalid');
const missingLoss=structuredClone(wrongSelection);
missingLoss.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.localFailure={source:'literal',value:{
  outcome:{code:'ROSTER_PLAN_LOSS_BUDGET_INVALID'},originalDecision:{mutation:{plan:{lossResourceBudget:{lossBudgetStatus:'declared',plannedLossBudget:[]}}}}}};
const {comparisonOwnerCriterionState:oldLoss,...baseLoss}=missingLoss;
const lossForm=prepareRosterComparisonOwnerCriterionV1({...baseLoss,promptNodes:baseLoss.promptNodes.filter(n=>!['owner_criterion_algebra','unassigned_comparison_owner_command'].includes(n.kind)),responseFormat:oldLoss.originalResponseFormat});
assert.equal(lossForm.comparisonOwnerCriterionState.lossBudgetRowVersion,1);
const locate=(v,pred)=>v&&typeof v==='object'?(pred(v)?v:Object.values(v).map(child=>locate(child,pred)).find(Boolean)):null;
const union=locate(lossForm.responseFormat.schema,v=>v.anyOf?.some(b=>b.properties?.lossBudgetStatus?.enum?.[0]==='declared'));
const loss={lossBudgetStatus:'declared',lossWindowConvention:'cumulative_through_window',plannedLossBudget:[],lossConsequencesText:'test'};
const verifyLoss=value=>validate({type:'object',properties:{budget:union},required:['budget'],additionalProperties:false},{budget:value}).ok;
assert.equal(verifyLoss(loss),false);
assert.equal(verifyLoss({...loss,lossBudgetStatus:'unknown'}),true);
assert.equal(verifyLoss({...loss,plannedLossBudget:[{resourceKind:'supply',window:'rounds 1 and 2',plannedMaximumLoss:2}]}),true);

chosen.mutation={method:'submit_other_army_or_plan_edit',edit:oldMutation};
assert.deepEqual((getSelection().output.decision??getSelection().output.decisions[0]).mutation,oldMutation);
}

const {assessRosterWorkflowReadinessV1}=await import('../packages/roster-strategist/roster-workflow-readiness-v1.mjs');
const talFull=await read(s2,'4ca014e26b6262a5382e00918be27ee497367efc97cd9a5865442a143ef902bf');
const talAudit=await read(s2,talFull.builderVerdictRef);
const purposeCheck=draft=>assessRosterWorkflowReadinessV1({draft,verdict:talAudit}).mechanicalBlockers.find(b=>b.code==='unit_purposes_missing');
const swapped=purposeCheck(talFull).detail.identityMismatches;
assert.deepEqual(swapped.map(r=>[r.instanceId,r.expectedRecordKey,r.actualPurposeRecordKey]),[
  ['player2-exact-repair-4','army_units:adept','army_units:slayer__stalker_'],['player2-exact-repair-5','army_units:stalker','army_units:adept']]);
const fixedPurposeFixture=structuredClone(talFull);
for(const row of swapped)fixedPurposeFixture.plan.componentPurposes.find(p=>p.instanceId===row.instanceId).recordKey=row.expectedRecordKey;
assert.equal(purposeCheck(fixedPurposeFixture),undefined);
const {applyRosterWorkflowDraftV1}=await import('../packages/roster-strategist/roster-workflow-draft-v1.mjs');
const correction=(await read(s2,'002cf44c3eebcdd5d78c23179504e318c7ed5e62fc669601b393a008e7e520c2')).value.decisions[0];
const commitCorrection=mutation=>applyRosterWorkflowDraftV1({draft:talFull,expectedRevision:talFull.revision,
  mutation,publicReason:correction.publicReason,strategicChanges:correction.strategicChanges,
  builderPort:{evaluateRosterCandidate(candidate){assert.deepEqual(candidate,talFull.candidateInput);return talAudit;}}});
const corrected=commitCorrection(correction.mutation);
assert.equal(corrected.applied,true);
assert.deepEqual(corrected.receipt.revisedSectionKeys,['componentPurposes']);
assert.equal(purposeCheck(corrected.draft),undefined);
const authored=correction.mutation.plan.componentPurposeEdits.upsert;
assert.equal(corrected.draft.plan.componentPurposes.length,talFull.plan.componentPurposes.length);
for(const [i,row] of corrected.draft.plan.componentPurposes.entries()){
  const original=talFull.plan.componentPurposes[i],replacement=authored.find(r=>r.instanceId===original.instanceId);
  if(replacement){
    assert.deepEqual([row.instanceId,row.recordKey,row.publicPurposeText],[replacement.instanceId,replacement.recordKey,replacement.publicPurposeText]);
  }else assert.deepEqual(row,original);
}
const wrongUnit=structuredClone(correction.mutation);
wrongUnit.plan.componentPurposeEdits.upsert[0].recordKey='army_units:stalker';
assert.throws(()=>commitCorrection(wrongUnit),/COMPONENT_PURPOSE_DUPLICATE/);


const {assessRosterInitialRetentionV1}=await import('../packages/roster-strategist/roster-initial-retention-v1.mjs');
const {authorizeRosterComparisonContinuationV1}=await import('../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs');
const historical=JSON.parse(await readFile(path.join(directory,s1,'workflow.json'),'utf8'));
const reviewRef='c2289cd6828b3b6db796ba7208b67e08d15d1a1ce421c40ea587addd1ba098fe';
const indexOfReview=historical.work.findIndex(w=>w.resultRef===reviewRef);
assert.ok(indexOfReview>=0);
const last=historical.work[indexOfReview];
const historicalDraft=await read(s1,'0ed5a703cc5da55179567a88eb3cf773e1c16d9987a3a5770ad6f67cc7e925f7');
const stoppedState={...historical,scope:last.bindings,draftRevision:last.draftRevision,
  work:historical.work.slice(0,indexOfReview+1).map(w=>w.status==='superseded'&&w.resultRef&&w.draftRevision===last.draftRevision
    ?{...w,status:'evidence_ready'}:w)};
const cycleId=last.initialRetentionCycleId;
const readRetained=ref=>read(s1,ref);
const reviewStatus=state=>assessRosterInitialRetentionV1({state,cycleId,readArtifact:readRetained});
assert.equal((await reviewStatus(stoppedState)).stopped,true);
let feedback;
const issue=state=>authorizeRosterComparisonContinuationV1({state,draft:historicalDraft,
  run:{readArtifact:readRetained,requestDecision:async input=>{feedback=input;}},
  policy:{authorizationId:'fixture-single-review',sourceReviewResultRef:reviewRef}});
assert.equal((await issue(stoppedState)).additionalReviewLimit,1);
const originalOwner=stoppedState.work.find(w=>w.id===last.initialRetentionOf);
const returned={...originalOwner,id:feedback.id,inputs:{...originalOwner.inputs,...feedback.inputs}};
const authorizedState={...stoppedState,work:[...stoppedState.work,returned]};
assert.equal((await issue(authorizedState)).alreadyAuthorized,true);
assert.equal((await reviewStatus(authorizedState)).stopped,false);
const stale=structuredClone(returned);
stale.inputs.comparisonReviewAuthorization.value.expectedPlanHash='other-plan';
assert.equal((await reviewStatus({...stoppedState,work:[...stoppedState.work,stale]})).stopped,true);
const failedFourth={...last,id:returned.id+':retention-review',initialRetentionOf:returned.id,
  initialRetentionResultRef:returned.resultRef,initialRetentionOutcomeRef:returned.draftOutcomeRef,reviewRound:4};
const exhausted=await reviewStatus({...stoppedState,work:[...authorizedState.work,failedFourth]});
assert.equal(exhausted.accepted,false);
assert.equal(exhausted.stopped,true);


const {rosterInventoryRequestIdentityRecoveryV1,resolveRosterInventoryComponentSubjectV1}=await import('../packages/roster-strategist/roster-inventory-claims-v1.mjs');
for(const [id,work,ref,expectedCount] of [
  [s1,'final-review:r6:component_choices:check:1','fe522d52666f531e2956aaa2fdee659e913ec3969217501607ae78e8de61dde0',2],
  [s2,'final-review:r3:component_choices:check:1','3d3645776500bac9513e81661fef92dd0cd482435a36dfd097d75533c95e8d07',4],
]){
  const input=await read(id,ref);
  const workItem={id:work,role:input.role,status:'needs_repair',inputRef:ref,bindings:input.bindings,
    inputs:{atomicReviewItem:{value:{checkId:'component_facts:selected_inventory'}},currentCards:{id:input.inputs.currentCards.evidenceId}},
    failure:{code:'ROSTER_INVENTORY_SOURCE_UNAVAILABLE',dispatchOutcome:'not_dispatched',
      detail:'Plan component does not exist in the current inventory: '+(id===s1?'goliath-haywire':'forge')}};
  const recovery=await rosterInventoryRequestIdentityRecoveryV1({work:workItem,readArtifact:r=>read(id,r)});
  assert.equal(recovery.identityBindings.length,expectedCount);
  const native=await read(id,recovery.nativeInventoryRef);
  if(id===s1)for(const binding of recovery.identityBindings){
    const leaf=binding.sourcePointer.split('/').slice(1).reduce((v,k)=>v[k],native);
    assert.equal(leaf,binding.recordKey);
    assert.equal(binding.toInstanceId,'goliath');
  }
  assert.equal(recovery.providerReplayed,false);
}
const upgradePurpose={componentKind:'upgrade',instanceId:'local-alias',recordKey:'profile-e'};
const equipped={kind:'unit',handle:'u1',unitInstanceId:'u1',upgradeInstanceIds:['u1-up'],
  purchasedProfiles:[{profileId:'profile-e',instanceId:'u1-up',sourcePointer:'/fixture'}]};
const secondBuyer={...equipped,handle:'u2',unitInstanceId:'u2',upgradeInstanceIds:['u2-up'],
  purchasedProfiles:[{...equipped.purchasedProfiles[0],instanceId:'u2-up'}]};
assert.equal(resolveRosterInventoryComponentSubjectV1(upgradePurpose,[equipped,secondBuyer]),null);
assert.equal(resolveRosterInventoryComponentSubjectV1({...upgradePurpose,recordKey:'unbought'},[equipped]),null);
assert.equal(resolveRosterInventoryComponentSubjectV1({...upgradePurpose,instanceId:'other' },[equipped,{kind:'card',cardInstanceId:'other'}]),null);
assert.equal(resolveRosterInventoryComponentSubjectV1({...upgradePurpose,instanceId:'u2-up'},[equipped,secondBuyer]).subject,'u2');
const forge={kind:'card',handle:'c',cardId:'forge',cardInstanceId:'c1',recordKey:'tactical_cards:forge'};
const cardPurpose={componentKind:'tactical_card',instanceId:'forge',recordKey:forge.recordKey};
assert.equal(resolveRosterInventoryComponentSubjectV1(cardPurpose,[forge,{...forge,cardInstanceId:'c2'}]),null);
assert.equal(resolveRosterInventoryComponentSubjectV1({...cardPurpose,instanceId:'other'},[forge]),null);


const {prepareRosterFinalFactReviewRequestV1}=await import('../packages/roster-strategist/roster-final-fact-policy-v1.mjs');
const {rosterReviewRequestShapeRecoveryV1}=await import('../packages/roster-strategist/roster-workflow-review-repair-v1.mjs');
const mapRequestRef='b3d6a81c793c31ff45b032027faed82608580e3bef595aacf4166cba170bed23',mapReplyRef='cc696554dce3154f1bd39f0cc301c4156c67325069a69a460428b8592de83692';
const [mapRequest,mapReply]=await Promise.all([read(s2,mapRequestRef),read(s2,mapReplyRef)]);
const localError={code:'final_fact_claim_not_current',checkId:'map_and_arrival'};
const factPatch=prepareRosterReviewRepairRequestV1({...mapRequest,promptNodes:[...mapRequest.promptNodes,
  {kind:'local_contract_feedback',originalOutput:mapReply.output,errors:[{...localError,checkId:'q1'}],originalReplyRef:mapReplyRef}]});
assert.equal(prepareRosterFinalFactReviewRequestV1(factPatch),factPatch);
const malformed=structuredClone(factPatch);
delete malformed.responseFormat.schema.properties.command.anyOf[0].properties.checkPatches.items.properties.replacement.properties.assessment;
assert.throws(()=>prepareRosterFinalFactReviewRequestV1(malformed),/SCHEMA_MISSING/);
const unissued={id:'final-review:r3:map_and_arrival',inputRef:'18aea159c571ae23709ea43c77fc0a24811ab34acb5ef7ecb04821c6bc2cc350',role:'roster_workflow_final_review',status:'needs_repair',
  failure:{code:'ROSTER_FINAL_FACT_REVIEW_SCHEMA_MISSING',dispatchOutcome:'unknown'},
  operationState:{finalFactPolicyVersion:1,calls:[{requestRef:mapRequestRef,replyRef:mapReplyRef}],
    correction:{originalReplyRef:mapReplyRef,errors:[localError]}}};
const recoverShape=work=>rosterReviewRequestShapeRecoveryV1({work,readArtifact:r=>read(s2,r)});
assert.equal((await recoverShape(unissued)).kind,'final_fact_typed_repair_v1');
assert.equal(await recoverShape({...unissued,operationState:{...unissued.operationState,pending:{requestRef:mapRequestRef}}}),null);
assert.equal(await recoverShape({...unissued,requestShapeRecoveries:[{kind:'final_fact_typed_repair_v1'}]}),null);


const {boundRosterExperimentMapFacts}=await import('../packages/roster-strategist/roster-experiment-operation-command-v1.mjs');
const geometryRequest=await read(s1,'4ad7fc9c3786f081c96961ecd36034a6b68d01e18664fa478734ad39ff0f31b8');
assert.equal(boundRosterExperimentMapFacts(geometryRequest),true);
const {strategyRepairState:geoWire,...geoBase}=geometryRequest;
geoBase.responseFormat=geoWire.originalResponseFormat;
geoBase.promptNodes=geoBase.promptNodes.filter(n=>n.kind!=='experiment_operation_command');
const geoForm=prepareRosterExperimentOperationCommandV1(geoBase);
assert.equal(geoForm.responseFormat.outputContractRef.version,'1.20.0');
const geoSteps=geoForm.responseFormat.schema.properties.command.anyOf.find(x=>x.properties.kind.enum[0]==='submit_work_orders')
  .properties.workOrders.items.properties.steps.items.anyOf;
assert.deepEqual(new Set(geoSteps.flatMap(x=>x.properties.operation.enum)),new Set(['map_summary','map_deployment']));
const differentProof=structuredClone(geoBase);
differentProof.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question.value.authorization.proofContract.obligations[0].observation='route_feasibility';
assert.equal(boundRosterExperimentMapFacts(differentProof),false);
const {projectRosterIncompleteOutputRecoveryV1}=await import('../packages/roster-strategist/roster-incomplete-output-recovery-v1.mjs');
const {hashStarcraftTmgContract}=await import('../packages/authoritative-engine/referee-crypto-v1.mjs');
const priorRef=geometryRequest.responseFormat.outputContractRef;
const zero={requestId:'parent',status:'definitely_not_sent',costStatus:'not_sent',explicitSingleRetry:true,
  transportFailure:{requestDefinitelyNotSent:true},retryAuthorizationId:'approved',contextHash:geometryRequest.contextHash,
  requestBodyHash:'same-body',sessionId:geometryRequest.sessionId,roundIndex:geometryRequest.roundIndex};
const received={...zero,requestId:'child',retryOfRequestId:'parent',providerReceiptHash:'receipt',roundKind:geometryRequest.roundKind,
  status:'response_received',costStatus:'known',usage:{totalUnits:10},outputContractRef:priorRef};
const failCode='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE';
const failedWork={status:'needs_repair',failure:{code:failCode,providerDispatch:received},operationState:{turn:geometryRequest.roundIndex-1,
  pending:{contextHash:geometryRequest.contextHash},retryProviderDispatch:zero}};
const limitEvent={type:'round_failed',code:failCode,paidProviderCall:true,dispatchRequestId:'child',receiptHash:'receipt',usage:received.usage,
  failedOutputRecord:{schema:'starcraft_tmg_roster_incomplete_provider_output_v1',providerStatus:'incomplete',
    providerIncompleteReason:'max_output_tokens',eligibleForCompletedReplyRecovery:false,rawText:'',rawTextHash:hashStarcraftTmgContract(''),
    contextHash:geometryRequest.contextHash,roundKind:geometryRequest.roundKind,roundIndex:geometryRequest.roundIndex,outputContractRef:priorRef}};
const recoverGeo=work=>projectRosterIncompleteOutputRecoveryV1({work,request:geometryRequest,event:limitEvent,
  engineeringChangeId:'narrow-static-map',targetContract:{id:priorRef.id,version:'1.20.0'}});
assert.equal(recoverGeo(failedWork).consumedUnsentRetry.requestId,'parent');
const ambiguous=structuredClone(failedWork);ambiguous.operationState.retryProviderDispatch.status='ambiguous';
assert.equal(recoverGeo(ambiguous),null);
const differentRequest=structuredClone(failedWork);differentRequest.failure.providerDispatch.requestBodyHash='alternative';
assert.equal(recoverGeo(differentRequest),null);


const {authorQuestionStateSchema,questionStates}=await import('../packages/roster-strategist/roster-author-question-state-v1.mjs');
const {projectRosterWorkflowFeedbackRecoveryV1}=await import('../packages/roster-strategist/roster-workflow-read-role-v1.mjs');
const stateForm={type:'object',properties:{questionState:authorQuestionStateSchema()},required:['questionState'],additionalProperties:false};
for(const [knowledge,decisionRole] of questionStates)assert.equal(validate(stateForm,{questionState:{knowledge,decisionRole}}).ok,true);
const mismatched={knowledge:'answered_from_sources',decisionRole:'required_for_current_decision'};
assert.equal(validate(stateForm,{questionState:mismatched}).ok,false);
const qRequest=await read(s2,'f810c62c7c846947ba9d7e0eda2abdfb63df4bcf78e7062ca7de124b5923f2b9'),qReply=await read(s2,'1e6f9091e514c3c7e549a3ee3cec80dbe0393cb794d94a391c788c841c3adeac');
const qWork={id:'product:strategy-hypothesis:v1:2fd4a2e528dd380d4a13:question:decision:plan-r4:retention-review:decision:retention-review:decision',role:'roster_workflow_strategy_decision',status:'needs_repair',failure:{dispatchOutcome:'completed_invalid'},
  operationState:{calls:[{replyRef:'1e6f9091e514c3c7e549a3ee3cec80dbe0393cb794d94a391c788c841c3adeac'}],correction:{originalReplyRef:'1e6f9091e514c3c7e549a3ee3cec80dbe0393cb794d94a391c788c841c3adeac',errors:[{code:'author_question_state_invalid'}]}}};
const pairFeedback=request=>projectRosterWorkflowFeedbackRecoveryV1({work:qWork,request,reply:qReply});
assert.equal(pairFeedback(qRequest).repairKind,'author_question_state_pairs');
const newPairRequest=structuredClone(qRequest);newPairRequest.promptNodes.find(n=>n.kind==='author_question_state_contract').pairSchemaVersion=2;
assert.notEqual(pairFeedback(newPairRequest)?.repairKind,'author_question_state_pairs');

const {encodeRosterProviderInputV1}=await import('../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs');

const {rosterMapTerrainDirectoryV1,projectRosterWorkflowReviewContextV1}=await import('../packages/roster-strategist/roster-workflow-review-context-v1.mjs');
const oversizeMap=await read(s1,'09c05c1feb578eff0fcbdacb2746746008057bdc61659166ef84a23bd0c83773');
const originalAssignment=oversizeMap.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const terrainSource=originalAssignment.inputs.currentMapGeometry0;
const grid=terrainSource.value.terrain,terrainIndex=rosterMapTerrainDirectoryV1(terrainSource.value);
assert.equal(terrainIndex.rowCount,grid.length);assert.equal(terrainIndex.bodyRead,false);
const indexed=new Set();
for(const {terrainGroupId,indexRanges} of terrainIndex.groups)for(const [first,last] of indexRanges){
  for(let i=first;i<=last;i++){assert.equal(grid[i].terrainGroupId,terrainGroupId);assert.ok(!indexed.has(i));indexed.add(i);}
}
assert.equal(indexed.size,grid.length);
const immutableSummary=await read(s1,terrainSource.artifactRef);
const owningScope=originalAssignment.scope;
const mapOnlyState={scope:owningScope,draftRevision:6,events:[],evidence:[{id:terrainSource.evidenceId,kind:'tool_receipt',
  title:'map_summary: original',artifactRef:terrainSource.artifactRef,bindings:owningScope,availability:'available'}],
  work:[{id:'map-owner',role:'roster_workflow_strategy_decision',draftRevision:6,bindings:owningScope,
    inputs:{reviewResolutionAuthorization:{source:'literal',value:{version:1,domains:[{domain:'map_and_arrival'}]}}}}]};
const selectedFields=await projectRosterWorkflowReviewContextV1({assignment:{workId:'map-owner',inputs:{}},state:mapOnlyState,
  readArtifact:async ref=>{assert.equal(ref,terrainSource.artifactRef);return immutableSummary;}});
assert.equal(selectedFields.currentMapGeometry0,undefined);
assert.equal(selectedFields.currentMapTerrainDirectory0.value.artifactRef,terrainSource.artifactRef);
const retainedFields=Object.values(selectedFields).filter(v=>v.evidenceId===terrainSource.evidenceId);
for(const input of retainedFields){
  const actual=input.pointer.split('/').slice(1).reduce((v,k)=>v[k],immutableSummary);
  assert.deepEqual(input.value,actual);
}
assert.deepEqual(selectedFields.currentMapGeometry0_battlefield.value,{widthInches:54,heightInches:36});
const slimMap=structuredClone(oversizeMap);
const newInputs=slimMap.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
delete newInputs.currentMapGeometry0;
Object.assign(newInputs,selectedFields);
assert.ok(encodeRosterProviderInputV1(slimMap,'roster_evidence_dictionary_v1').afterCharacters<
  encodeRosterProviderInputV1(oversizeMap,'roster_evidence_dictionary_v1').afterCharacters/2);

const {rosterWorkflowContextLimitRejectionV1}=await import('../packages/roster-strategist/roster-workflow-input-delivery-v1.mjs');
const oversized=await read(s1,'d65ee84c7ac5e2b855b230a8ec6bddd55902d2b150b1707fdb66c9114c91c2ac');
const originalInput=encodeRosterProviderInputV1(oversized,'verbatim_v1');
const previousInput=encodeRosterProviderInputV1(oversized,'same_request_evidence_v1');
const dictionaryInput=encodeRosterProviderInputV1(oversized,'roster_evidence_dictionary_v1');
const {inputEncoding,...encodedBody}=JSON.parse(dictionaryInput.input);
const expand=x=>{
  if(!x||typeof x!=='object')return x;
  if(Object.hasOwn(x,'$v'))return expand(inputEncoding.values[x.$v]);
  return Array.isArray(x)?x.map(expand):Object.fromEntries(Object.entries(x).map(([k,v])=>[k,expand(v)]));
};
assert.deepEqual(expand(encodedBody),JSON.parse(originalInput.input));
assert.ok(dictionaryInput.afterCharacters<previousInput.afterCharacters);
assert.equal(rosterWorkflowContextLimitRejectionV1({httpStatus:400,providerErrorCode:'context_length_exceeded',contextLengthExceeded:false}),true);
assert.equal(rosterWorkflowContextLimitRejectionV1({httpStatus:429,providerErrorCode:'context_length_exceeded'}),false);
assert.equal(rosterWorkflowContextLimitRejectionV1({httpStatus:400,providerErrorCode:'another_error'}),false);

const original=oldReply.output.decision.nextStep.nextInvestigation;
const decision={nextInvestigation:structuredClone(original)};
const output={decisions:[decision]};
const projected=(request)=>projectRosterInactiveSpatialScopeV1(output,request).output.decisions[0].nextInvestigation.proofContract.obligations[0];
assert.equal(projected(oldRequest).spatialScope,null);
const descriptor={schema:'roster_workflow_tools_v1',operations:[{operation:'bounded_unit_temporal'}]};
const contract=rosterInvestigationCapabilityContractV1(descriptor);
const obligation=decision.nextInvestigation.proofContract.obligations[0];
assert.deepEqual(projected({promptNodes:[contract]}).spatialScope,obligation.spatialScope);
const rejected=()=>rosterInvestigationCapabilityErrorV1({decision,contract})?.code;
assert.equal(rejected(),undefined);
const assumptions=[...obligation.conditions];
obligation.conditions=['opponent may take any legal move'];assert.equal(rejected(),'investigation_capability_unsupported');
obligation.conditions=[...assumptions.filter(x=>x!=='no opponent actions except legal pass/phase choices'),'no_actions_except_legal_pass_and_phase_choices'];
assert.equal(rejected(),undefined);
const scope=obligation.spatialScope;
obligation.spatialScope=null;assert.equal(rejected(),'investigation_capability_unsupported');
obligation.spatialScope={...scope,relation:'joint_state'};assert.equal(rejected(),'investigation_capability_unsupported');
obligation.spatialScope=scope;obligation.proofRequirement='proven_bound';assert.equal(rejected(),'investigation_capability_unsupported');
assert.equal(rosterInvestigationCapabilityContractV1({...descriptor,operations:[]}).boundedMarkerRouteVersion,undefined);

const {prepareRosterConstructionCommandV1,projectRosterConstructionCommandV1}=await import('../packages/roster-strategist/roster-workflow-construction-command-v1.mjs');
const repairedSource=await read(s1,'138f652ccfb91eaf63a7f23404d6f450bf473c5d8c65474d1332bc481d1c11e3');
const {constructionCommandState,...source}=repairedSource;
source.responseFormat=constructionCommandState.originalResponseFormat;
source.promptNodes=source.promptNodes.filter(n=>n.kind!=='construction_next_operation');
const form=prepareRosterConstructionCommandV1(source);
assert(form.promptNodes.some(n=>n.boundedRouteFormVersion===2));
const formVariants=form.responseFormat.schema.properties.decision.anyOf[0].properties.nextStep.anyOf;
const questionSchema=formVariants.find(v=>v.properties.kind.enum[0]==='investigate')
  .properties.nextInvestigation.properties.proofContract.properties.obligations.items;
const restored=structuredClone(original.proofContract.obligations[0]);
const wrapped={type:'object',properties:{obligation:questionSchema},required:['obligation'],additionalProperties:false};
assert.equal(validate(wrapped,{obligation:restored}).ok,false);
restored.opponentAssumption='no_actions_except_legal_pass_and_phase_choices';
assert(validate(wrapped,{obligation:restored}).ok);
restored.spatialScope=null;assert.equal(validate(wrapped,{obligation:restored}).ok,false);

const authWire=structuredClone(oldReply.output);
const exact=authWire.decision.nextStep.nextInvestigation.proofContract.obligations[0];
exact.conditions=['仅允许对手合法让过或选择阶段'];
exact.opponentAssumption='no_actions_except_legal_pass_and_phase_choices';
const authorized=projectRosterConstructionCommandV1({request:form,output:authWire});
assert.deepEqual(authorized.errors,[]);
const compiled=authorized.output.decision.nextInvestigation.proofContract.obligations[0];
assert.deepEqual(compiled.conditions,['仅允许对手合法让过或选择阶段','no_actions_except_legal_pass_and_phase_choices']);
assert(!Object.hasOwn(compiled,'opponentAssumption'));
exact.opponentAssumption='other_or_unspecified';
const other=projectRosterConstructionCommandV1({request:form,output:authWire});
assert(other.output);
assert.deepEqual(other.output.decision.nextInvestigation.proofContract.obligations[0].conditions,['仅允许对手合法让过或选择阶段']);
const savedTemporal=await read(s1,'0c0c8b1c775dd29977e937a1eae5d68a11f35cee7278edea6a8cf4649d113e09');
const {strategyRepairState:temporalState,...temporal}=savedTemporal;
temporal.responseFormat=temporalState.originalResponseFormat;
temporal.promptNodes=temporal.promptNodes.filter(n=>n.kind!=='experiment_operation_command');
const routeForm=prepareRosterExperimentOperationCommandV1(temporal);
assert.equal(routeForm.responseFormat.outputContractRef.version,'1.19.0');
const temporalSteps=routeForm.responseFormat.schema.properties.command.anyOf.find(s=>
  s.properties.kind.enum[0]==='submit_work_orders').properties.workOrders.items.properties.steps.items.anyOf;
const offered=temporalSteps.flatMap(s=>s.properties.operation.enum);
assert.deepEqual(new Set(offered),new Set(['inspect','scenario','map_summary','map_deployment','bounded_unit_temporal']));
const {strategyRepairState,...base}=builder;
base.responseFormat=strategyRepairState.originalResponseFormat;
base.promptNodes=base.promptNodes.filter(n=>n.kind!=='experiment_operation_command');
const scoped=prepareRosterExperimentOperationCommandV1(base);
const sig=scoped.responseFormat,realSchema=sig.schema;
assert.equal(sig.outputContractRef.version,'1.18.1');
assert.match(scoped.promptNodes.find(n=>n.kind==='experiment_operation_command').instruction,/return further pagination to the strategic author/);
const branches=realSchema.properties.command.anyOf;
const order=branches.find(v=>v.properties.kind.enum[0]==='submit_work_orders').properties.workOrders.items;
const step=order.properties.steps.items;
assert.deepEqual(step.properties.operation.enum,['builder_branches']);
assert(!Object.hasOwn(step.properties.parameters.properties,'candidateInput'));
const legacy=structuredClone(base);
delete legacy.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.builderCandidateAuthority;
assert.notEqual(prepareRosterExperimentOperationCommandV1(legacy).responseFormat.outputContractRef.version,'1.18.1');
// Schema fixture exercises transport only. It is never executed as a work order.
function example(s){
  if(s.enum)return s.enum[0];
  if(s.anyOf)return example(s.anyOf.find(v=>v.type==='null')??s.anyOf[0]);
  if(s.type==='object')return Object.fromEntries(s.required.map(k=>[k,example(s.properties[k])]));
  if(s.type==='array')return Array.from({length:s.minItems??0},()=>example(s.items));
  if(s.type==='string')return 'x'.repeat(Math.max(1,s.minLength??0));
  if(s.type==='integer'||s.type==='number')return Math.max(0,s.minimum??0);
  if(s.type==='boolean')return false;
  return null;
}
const reply=example(realSchema);
reply.command={kind:'submit_work_orders',workOrders:[example(order)]};
reply.command.workOrders[0].steps=[example(step)];
const params=reply.command.workOrders[0].steps[0].parameters;
params.startOffset=12;params.maximumEvaluations=4;
assert.equal(validate(realSchema,reply).ok,true);
const mapped=projectRosterExperimentOperationCommandV1({request:scoped,output:reply});
assert.deepEqual(mapped.errors,[]);
const args=JSON.parse(mapped.output.workOrders[0].steps[0].argumentsJson);
assert.equal(args.startOffset,12);assert.equal(args.maximumEvaluations,4);
assert(!Object.hasOwn(args,'candidateInput'));assert(!Object.hasOwn(args,'candidateEdits'));
params.candidateEdits={unitsToUpsert:[]};assert.equal(validate(realSchema,reply).ok,false);
reply.command.workOrders[0].steps[0].operation='native_action';assert.equal(validate(realSchema,reply).ok,false);
const {readRosterOpenAIPublicOutput:readOutput}=await import('../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs');
const msg=(phase,texts)=>({type:'message',role:'assistant',status:'completed',phase,content:texts.map(text=>({type:'output_text',text}))});
const commentary=msg('commentary',['Checking the menu.']);
assert.equal(readOutput({output:[commentary,msg('final_answer',['{"ok":','true}'])]}).text,'{"ok":true}');
assert.equal(readOutput({output:[msg(null,['{}']),msg(null,['{}'])]}).text,null);
assert.equal(readOutput({output:[{...commentary,content:[{type:'refusal'}]},msg('final_answer',['{}'])]}).reason,'refusal');
assert.equal(readOutput({output:[{type:'reasoning'},{type:'function_call'},msg('final_answer',['{}'])]}).text,null);
const {createRosterPlanningSecureDeliberationFactoryV1}=await import('../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs');
let fixture={command:{kind:'read'},publicReason:'fixture'};
const secure=await createRosterPlanningSecureDeliberationFactoryV1({
  profile:{providerProfileId:'fixture',version:'1',provider:'openai-api-direct',model:'fixture',integrity:{hash:'a'.repeat(64)}},
  readCredential:async()=>({credentialBytes:Buffer.from('fixture')}),
  createRegistry:()=>({resolveEgressBinding:()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid'},model:'fixture',maxOutputUnits:8192}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'fixture'}),close:async()=>{},
    send:async()=>({status:200,payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},
      output:[commentary,msg('final_answer',[JSON.stringify(fixture)])]},transportReceipt:{receiptHash:'b'.repeat(64)}})})});
try{
  const port=await secure.factory.createForRun({sessionId:builder.sessionId,runKind:'teach-framework'});
  assert.deepEqual((await port.deliberate(builder)).output,fixture);
  fixture={nested:{scratchpad:'fixture'}};
  await assert.rejects(port.deliberate(builder),{code:'ROSTER_WORKSPACE_HIDDEN_OUTPUT_REJECTED'});
}finally{await secure.close();}

{
const {applyRosterVespeneTargetV1,needsRosterVespeneExceptionV1,verifyRosterVespeneEvidenceV1}=await import('../packages/roster-strategist/roster-vespene-policy-v1.mjs');
const {assessRosterWorkflowReadinessV1,createRosterWorkflowReviewAssignmentsV1,assessRosterWorkflowFinalReviewsV1}=await import('../packages/roster-strategist/roster-workflow-readiness-v1.mjs');
const stukovDraft=await read(s1,'0ed5a703cc5da55179567a88eb3cf773e1c16d9987a3a5770ad6f67cc7e925f7');
const stukovAudit=await read(s1,stukovDraft.builderVerdictRef);
const originalBudget=stukovAudit.audit.armyResourceBudgetResult;
const gasReadiness=assessRosterWorkflowReadinessV1({draft:stukovDraft,verdict:stukovAudit});
const facts=gasReadiness.mechanicalFacts.resourceAllocation;
assert.deepEqual(facts.vespene.amounts,{unit:'vespene_gas',limit:200,spent:65,unspent:135});
assert.equal(facts.vespene.targetRequired,true);
assert.equal(needsRosterVespeneExceptionV1(facts),true);
assert.equal(needsRosterVespeneExceptionV1(applyRosterVespeneTargetV1({...structuredClone(facts),rosterEditsAllowed:false})),false);
const fullFacts=structuredClone(facts);fullFacts.vespene.amounts.spent=200;
assert.equal(needsRosterVespeneExceptionV1(applyRosterVespeneTargetV1(fullFacts)),false);
const fullVerdict=structuredClone(stukovAudit);
fullVerdict.audit.armyResourceBudgetResult.vespeneSpent=200;
const proofEntries=[['draft:r6:builder','original','tool_receipt'],['tool:gas-audit','alternate','tool_receipt'],
  ['unit-source:army_units:stukov','selected','official_source'],['unit-source:army_units:reaver','irrelevant','official_source']]
  .map(([id,artifactRef,kind])=>({id,artifactRef,kind,bindings:{}}));
const proofState={draftRevision:6,scope:{},work:[],evidence:proofEntries};
const proofStore={original:stukovAudit,alternate:{operation:'builder_audit',status:'completed',receipt:fullVerdict},selected:{recordKey:'army_units:stukov'},irrelevant:{recordKey:'army_units:reaver'}};
const evidenceCheck=(ids,verdict='supported')=>({verdict,evidenceRefs:ids.map(i=>proofEntries[i])});
const verify=(ids,verdict)=>verifyRosterVespeneEvidenceV1({state:proofState,facts,check:evidenceCheck(ids,verdict),readArtifact:key=>proofStore[key]});
assert.equal(await verify([]),false);
assert.equal(await verify([1,3]),false);
assert.equal(await verify([1,2],'conditional'),false);
assert.equal(await verify([2]),false);
assert.equal(await verify([1,2]),true);
fullVerdict.audit.armyResourceBudgetResult.vespeneSpent=195;
assert.equal(await verify([1,2]),false);
assert.equal(originalBudget.vespeneSpent,65);
const gasAssignment=createRosterWorkflowReviewAssignmentsV1({state:proofState,readiness:gasReadiness}).find(item=>item.reviewDomain==='component_choices');
assert.equal(gasAssignment.inputs.review.value.vespenePolicyVersion,1);
const oldAssessment=assessRosterWorkflowFinalReviewsV1({state:proofState,readiness:gasReadiness,
  reviews:[{workId:gasAssignment.id,resultRef:'old',value:{checks:[]}}]});
assert(oldAssessment.semanticIssues.some(issue=>issue.code==='low_vespene_strength_unverified'));
assert.equal(oldAssessment.readyForRelease,false);
const currentAssessment=assessRosterWorkflowFinalReviewsV1({state:proofState,readiness:{...gasReadiness,resourceChoice:{complete:false}},reviews:[]});
assert(currentAssessment.pendingVespeneConstruction);
assert.equal(currentAssessment.readyForRelease,false);
}


{
  const mapReq=await read(s1,"f5eaf338879488efea9a1113cbfea436132bcd75423aa1d865bb1fd6f536614c");
  const mapReply=await read(s1,"117090908961762d50b7317e9bd3896ba16e701fa1872825bcc67b4300706e30");
  const next=prepareRosterReviewRepairRequestV1(mapReq);
  const {prepareRosterFinalFactReviewRequestV1}=await import('../packages/roster-strategist/roster-final-fact-policy-v1.mjs');
  assert.equal(prepareRosterFinalFactReviewRequestV1(next),next);
  assert(next.responseFormat.schema.properties.command.anyOf[0].properties.checks.items.required.includes('assessment'));
  const pure=projectRosterReviewRepairOutputV1({request:next,output:{publicReason:mapReply.output.publicReason,
    command:{action:'finish',checks:mapReply.output.checks}}});
  assert.deepEqual(pure.output.checks,mapReply.output.checks);
  assert.deepEqual(pure.output.reads,[]);
  assert(projectRosterReviewRepairOutputV1({request:next,output:{publicReason:'Need data',
    command:{action:'finish',checks:mapReply.output.checks,reads:mapReply.output.reads}}}).errors.length);
  const readOnly=projectRosterReviewRepairOutputV1({request:next,output:{publicReason:'Read mission markers',
    command:{action:'read',reads:[{evidenceNumber:571,pointer:'/receipt/missionMarkers'}]}}});
  assert.deepEqual(readOnly.output.checks,[]);
  assert.equal(readOnly.output.reads[0].pointer,'/receipt/missionMarkers');
}


{
  const {prepareRosterComparisonOwnerCriterionV1}=await import('../packages/roster-strategist/roster-comparison-intent-v1.mjs');
  const capped=await read(s1,"d81cc3b6a5a73a2c313d4fad6e1497e16fe5b47b0e34202c9d36fb5e9ed14e0f");
  const fresh={...capped,responseFormat:capped.comparisonOwnerCriterionState.originalResponseFormat};
  delete fresh.comparisonOwnerCriterionState;
  const scoped=prepareRosterComparisonOwnerCriterionV1(fresh);
  assert.equal(scoped.promptNodes.find(n=>n.kind==='full_vespene_author_choice').version,1);
  assert.equal(scoped.maxOutputUnits,8192);
  assert.equal(scoped.promptNodes.find(n=>n.kind==='full_vespene_author_choice').choices.length,8);
  const {rosterAuditedCandidateSourceV1}=await import('../packages/roster-strategist/roster-workflow-candidate-source-v1.mjs');
  const candidate=await read(s1,"972a65cac8cd316fb37438bf0b50e207b17c2bcd3482b6be69733541f32cb2eb");
  assert.deepEqual(rosterAuditedCandidateSourceV1(candidate,{sourceId:"resource-full-gas:v1:baaefc05ed01e254f00a2f83e0ebb1a25e5587d7cd943e0267717e954f10fe34"}).candidateInput,candidate.candidateInput);
  assert.equal(rosterAuditedCandidateSourceV1(candidate,{sourceId:'other'}),null);
  assert(scoped.promptNodes.find(n=>n.kind==='full_vespene_author_choice').choices.every(c=>c.fullCardList.includes('tactical_cards:healing_pathogen')));

}

console.log(JSON.stringify({oldSchemaCharacters:JSON.stringify(builder.responseFormat.schema).length,
  scopedSchemaCharacters:JSON.stringify(realSchema).length,oldScopePreserved:true,boundedNamedRouteOffered:true,
  originalRejectedContextChars:previousInput.afterCharacters,dictionaryContextChars:dictionaryInput.afterCharacters,adjacentPagesStrictlyCloser:observed.isLatestStrictlyCloser,
  builderOperation:step.properties.operation.enum[0],compiledPaginationRetained:true,providerCalls:0,routeProven:false}));
