// Isolated REAL product Run: strategic owner -> explicit redesign -> preflight.
// Historical army/Plan are INPUTS of this capability proof, not new production.
// Original B and prior proofs remain read-only. Explicit reviewed-study mode
// permits only the product's bounded private Native experiment, never a game.
import fs from 'node:fs/promises';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1,projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {rosterProductHypothesisCycleIdV1,assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {rosterComparisonOwnerReturnV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {assessRosterComparisonValueReviewV1,rosterComparisonValueReviewIdV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1,projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {resolveRosterComparisonDesignRequestV1,projectRosterComparisonAuthorityRecoveryV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {rosterWorkflowCompletedCommitV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {priceStarcraftTmgDeepSeekCurrentUsageV2} from '../packages/secure-provider-runtime/provider-pricing-v2.mjs';
import {describeRosterNativePopulationV1} from '../packages/roster-strategist/roster-native-population-v1.mjs';
import {rosterComparisonPreflightContractRepairV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const sourceRun=root+'/build/slice272-product-generation-v645-UqljZ4';
const source=sourceRun+'/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const returnedProof=root+'/build/slice272-decision-test-proof-c12-YwajZ1';
const previousProof=root+'/build/slice272-decision-test-proof-c12-HKuUk3';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const sourceBytes=await fs.readFile(source+'/workflow.json','utf8'),saved=JSON.parse(sourceBytes);
const proofBytes=await fs.readFile(returnedProof+'/workflow/workflow.json','utf8'),proofState=JSON.parse(proofBytes);
const oldProofBytes=await fs.readFile(previousProof+'/workflow/workflow.json','utf8');
const draft=await read(source+'/artifacts/'+saved.draftRef+'.json');
const cycleId=rosterProductHypothesisCycleIdV1(saved,draft);
const teacher=saved.work.findLast(w=>w.id===cycleId+':teach'&&w.resultRef);
const purpose=saved.work.findLast(w=>w.strategyComparisonDesignCycleId===cycleId&&w.resultRef);
const returned=proofState.work.find(w=>w.id==='decision-test-proof:design:r4'&&w.status==='evidence_ready');
if(!teacher||!purpose||!returned?.resultRef)throw Error('EXACT_SAVED_TEACH_DESIGN_AND_RETURN_REQUIRED');
const resumeIndex=process.argv.indexOf('--resume');
const populationDesign=process.argv.includes('--design-after-native-population');
const interventionRepair=process.argv.includes('--repair-intervention');
const interventionRevalidate=process.argv.includes('--revalidate-intervention');
const intentDesign=process.argv.includes('--decision-intent-design');
const purposeDesign=process.argv.includes('--purpose-projection-design');
const groundingReview=process.argv.includes('--mechanism-grounding-review');
const scopeOwner=process.argv.includes('--scope-owner-return');
const choiceOwner=process.argv.includes('--source-choice-owner');
const choiceDesign=process.argv.includes('--design-from-source-choice');
const contextDesign=process.argv.includes('--repair-design-context');
const stageReview=process.argv.includes('--claim-stages-review');
const tradeoffDesign=process.argv.includes('--owner-tradeoff-design');
const sceneDesign=process.argv.includes('--scene-contract-design');
const sceneDecisionReview=process.argv.includes('--scene-decision-review');
const sceneAuthorRevision=process.argv.includes('--scene-author-revision');
const selectionRevalidate=process.argv.includes('--revalidate-selection-identity');
const decisionOwnerReturnV7=process.argv.includes('--decision-owner-return-v7');
const decisionOwnerReturn=process.argv.includes('--decision-owner-return')||decisionOwnerReturnV7;
const currentPlanReview=process.argv.includes('--review-current-plan-context');
const proposalValueReview=process.argv.includes('--review-decision-proposal');
let observedProposalReviewId=null;
if(proposalValueReview&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--review-decision-proposal'].includes(arg))))
  throw Error('PROPOSAL_VALUE_REVIEW_REQUIRES_RETAINED_PRODUCT_RUN');
let observedContextReviewId=null;
if(currentPlanReview&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--review-current-plan-context'].includes(arg))))
  throw Error('PLAN_CONTEXT_REVIEW_REQUIRES_RETAINED_RUN');
const continueValueOwnerDesign=process.argv.includes('--continue-value-owner-design');
const valueOwnerDesign=process.argv.includes('--design-after-value-owner')||continueValueOwnerDesign;
let observedValueDesignId=null;
if(valueOwnerDesign&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume',continueValueOwnerDesign?'--continue-value-owner-design':'--design-after-value-owner'].includes(arg))))
  throw Error('VALUE_OWNER_DESIGN_REQUIRES_SAVED_AUTHOR_DECISION');
const decisionValueReviewV7=process.argv.includes('--decision-value-review-v7');
const decisionValueReview=process.argv.includes('--decision-value-review')||decisionValueReviewV7;
if(decisionValueReview&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume',decisionValueReviewV7?'--decision-value-review-v7':'--decision-value-review'].includes(arg))))
  throw Error('DECISION_VALUE_REVIEW_REQUIRES_ISOLATED_SAVED_DESIGN');
if(decisionOwnerReturn&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume',decisionOwnerReturnV7?'--decision-owner-return-v7':'--decision-owner-return'].includes(arg))))
  throw Error('DECISION_OWNER_RETURN_REQUIRES_ISOLATED_SAVED_REVIEW');
if(selectionRevalidate&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--revalidate-selection-identity'].includes(arg))))
  throw Error('SELECTION_REVALIDATION_REQUIRES_SAVED_REPLY_ONLY');
if(sceneDesign&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--scene-contract-design'].includes(arg))))
  throw Error('SCENE_DESIGN_REQUIRES_ISOLATED_SAVED_PROOF_ONLY');
if(sceneDecisionReview&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--scene-decision-review'].includes(arg))))
  throw Error('SCENE_REVIEW_REQUIRES_ISOLATED_SAVED_PROOF_ONLY');
if(sceneAuthorRevision&&(resumeIndex<0||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--scene-author-revision'].includes(arg))))
  throw Error('SCENE_AUTHOR_REVISION_REQUIRES_ISOLATED_SAVED_PROOF_ONLY');
const executeStudy=process.argv.includes('--execute-reviewed-study');
const reviewedResultIndex=process.argv.indexOf('--reviewed-result');
const reviewedResultName=reviewedResultIndex<0?null:process.argv[reviewedResultIndex+1];
if(reviewedResultIndex>=0&&(!executeStudy||!/^result-\d+\.json$/u.test(reviewedResultName??'')
  ||process.argv.slice(2).some(arg=>arg.startsWith('--')&&!['--resume','--execute-reviewed-study','--reviewed-result','--study-tool-step','--study-decision-step'].includes(arg))))
  throw Error('CURRENT_STUDY_REQUIRES_LOCAL_ACCEPTED_RESULT');
let observedStudyPurposeWorkId=null;
const repairStudyStage=process.argv.includes('--repair-study-stage');
const reconsiderSceneMethod=process.argv.includes('--reconsider-scene-method');
if(reconsiderSceneMethod&&(!executeStudy||repairStudyStage))throw Error('SCENE_RECONSIDERATION_REQUIRES_RETAINED_STUDY');
if(repairStudyStage&&!executeStudy)throw Error('STAGE_REPAIR_REQUIRES_RETAINED_STUDY');
const studyToolStep=process.argv.includes('--study-tool-step');
if(studyToolStep&&(!executeStudy||repairStudyStage))throw Error('TOOL_STEP_REQUIRES_UNMODIFIED_RETAINED_STUDY');
const studyDecisionStep=process.argv.includes('--study-decision-step');
if(studyDecisionStep&&(!executeStudy||studyToolStep||repairStudyStage))
  throw Error('DECISION_STEP_REQUIRES_UNMODIFIED_RETAINED_STUDY');
let observedStudyDecisionWorkId=null;
if(executeStudy&&(resumeIndex<0||tradeoffDesign||stageReview||contextDesign||choiceDesign||choiceOwner||scopeOwner||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('STUDY_REQUIRES_RETAINED_REVIEWED_R16_ONLY');
if(tradeoffDesign&&(resumeIndex<0||stageReview||contextDesign||choiceDesign||choiceOwner||scopeOwner||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('OWNER_TRADEOFF_REQUIRES_RETAINED_REVIEW60_ONLY');
if(stageReview&&(resumeIndex<0||contextDesign||choiceDesign||choiceOwner||scopeOwner||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('CLAIM_STAGES_REVIEW_REQUIRES_RETAINED_REVIEW58_ONLY');
if(contextDesign&&(resumeIndex<0||choiceDesign||choiceOwner||scopeOwner||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('DESIGN_CONTEXT_REQUIRES_RETAINED_DESIGN53_ONLY');
if(choiceDesign&&(resumeIndex<0||choiceOwner||scopeOwner||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('SOURCE_CHOICE_DESIGN_REQUIRES_RETAINED_OWNER51_ONLY');
if(choiceOwner&&(resumeIndex<0||scopeOwner||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('SOURCE_CHOICE_OWNER_REQUIRES_RETAINED_OWNER48_ONLY');
if(scopeOwner&&(resumeIndex<0||groundingReview||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('SCOPE_OWNER_REQUIRES_RETAINED_REJECTED_R13_ONLY');
if(groundingReview&&(resumeIndex<0||purposeDesign||intentDesign||interventionRevalidate||interventionRepair||populationDesign||process.argv.includes('--repair-preflight')))
  throw Error('GROUNDING_REVIEW_REQUIRES_RETAINED_R13_ONLY');
if(purposeDesign&&(resumeIndex<0||process.argv.includes('--repair-preflight')||interventionRevalidate||intentDesign))
  throw Error('PURPOSE_PROJECTION_REQUIRES_SAVED_R12_ONLY');
if(intentDesign&&(resumeIndex<0||process.argv.includes('--repair-preflight')||interventionRevalidate))
  throw Error('INTENT_DESIGN_REQUIRES_SAVED_R11_ONLY');
if(interventionRevalidate&&(resumeIndex<0||process.argv.includes('--repair-preflight')))
  throw Error('INTERVENTION_REVALIDATION_REQUIRES_RETAINED_REPLY_ONLY');
if(interventionRepair&&(resumeIndex<0||!process.argv.includes('--repair-preflight')))
  throw Error('INTERVENTION_REPAIR_REQUIRES_EXACT_RETAINED_PREFLIGHT');
const populationOwner=process.argv.includes('--native-population-owner')||populationDesign;
if(populationOwner&&(resumeIndex<0||(!populationDesign&&!process.argv.includes('--owner-only'))))
  throw Error('NATIVE_POPULATION_UPDATE_REQUIRES_RETAINED_HISTORY_AND_OWNER_ONLY');
const populationProof=populationOwner?await read(root+'/build/slice272-native-population-proof-c12-JLBt8W/summary.json'):null;
if(populationProof&&(populationProof.status!=='actual_native_population_measured'
  ||populationProof.sourceUnchanged!==true||populationProof.originalWorkflowUnchanged!==true
  ||populationProof.aggregate?.complete!==true))throw Error('ACTUAL_NATIVE_CAPABILITY_PROOF_REQUIRED');
const out=resumeIndex<0?await fs.mkdtemp(root+'/build/slice272-native-design-owner-c12-'):path.resolve(process.argv[resumeIndex+1]);
if(!out.startsWith(root+'/build/slice272-native-design-owner-c12-'))throw Error('EXACT_PROOF_DIRECTORY_REQUIRED');
const runId='native-design-owner-c12',directory=out+'/workspace/decision-workflows/'+runId;
const store=createRosterDecisionWorkflowStoreV1({directory});
const save=(name,value)=>fs.writeFile(out+'/'+name,JSON.stringify(value,null,2),{flag:'wx'});
let requestCount=0,eventCount=0,stop=false,adapter,product,run;const usages=[];
process.on('SIGTERM',()=>{stop=true;});process.on('SIGINT',()=>{stop=true;});
if(resumeIndex<0){
  // Hard links to immutable content-addressed payloads consume no second copy
  // of large source data. The store never overwrites an existing payload.
  // Only the two completed source roles are scheduled-history context here;
  // no original failed/pending work is imported as an executable job.
  await fs.mkdir(directory+'/artifacts',{recursive:true});let linked=0;
  for(const origin of [source,previousProof+'/workflow',returnedProof+'/workflow']){
    for(const name of await fs.readdir(origin+'/artifacts')){
      if(!/^[a-f0-9]{64}\.json$/u.test(name))continue;
      try{await fs.link(origin+'/artifacts/'+name,directory+'/artifacts/'+name);linked++;}
      catch(error){if(error.code!=='EEXIST')throw error;}
    }
  }
  const evidence=new Map(saved.evidence.map(e=>[e.id,e]));
  for(const e of proofState.evidence)if(!evidence.has(e.id))evidence.set(e.id,e);
  await store.save({schema:saved.schema,scope:saved.scope,draftRef:saved.draftRef,draftRevision:saved.draftRevision,
    evidence:[...evidence.values()],work:[structuredClone(teacher),structuredClone(purpose)],reads:[],events:[]});
  await save('scope.json',{sourceRun:source,returnProof:returnedProof,previousProof,sourceDraftRef:saved.draftRef,
    sourceTeacherRef:teacher.resultRef,sourcePurposeRef:purpose.resultRef,returnedResultRef:returned.resultRef,
    retainedCompletedWorkIds:[teacher.id,purpose.id],linkedImmutablePayloads:linked,
    sameProductOpenDecisionWorkflow:true,historicalPlanIsInputNotNewGeneration:true,
    originalJobsNotResumed:true,productionWrites:0,nativeActionsAuthorized:false,gameCalls:0,
    strategicImprovementProven:false,formalPlanAccepted:false});
}else{
  const current=await store.load();
  const graph=current&&createRosterWorkflowGraphV1(current);
  if(!current||graph.hasBlockingOperation())throw Error('PENDING_PROOF_CANNOT_REPLAY');
  const scope=await read(out+'/scope.json');
  if(scope.sourceDraftRef!==saved.draftRef||scope.returnedResultRef!==returned.resultRef)throw Error('PROOF_SOURCE_CHANGED');
  requestCount=(await fs.readdir(out)).filter(n=>/^request-\d+\.json$/u.test(n)).length;
  eventCount=(await fs.readdir(out)).filter(n=>/^provider-event-\d+\.json$/u.test(n)).length;
}
console.log(JSON.stringify({stage:'initializing_product_owner',out,sourceDraftRevision:saved.draftRevision}));
try{
  const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const project=await fs.realpath(path.resolve(root,'../../..'));
  const withinProject=async file=>{const relative=path.relative(project,await fs.realpath(file));
    return relative!== '..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative);};
  if(!await withinProject(config.fixtureRoot)||!await withinProject(config.mapConfigurationFile))
    throw Error('FROZEN_INPUT_OUTSIDE_PROJECT');
  const setup=(await read(sourceRun+'/generation-input.json')).setup;
  adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:config.fixtureRoot,dataDirectory:out+'/workspace',
    mapConfiguration:await read(config.mapConfigurationFile),deliberationFactory:adapter.factory});
  run=await product.openDecisionWorkflow({runId,setup,planHash:saved.scope.plan,
    onEvent:async event=>{const ref=await store.put(event);await save('provider-event-'+(++eventCount)+'.json',{
      type:event.type,artifactRef:ref,at:event.at??null});},
    onRequest:async request=>{
      if(studyToolStep)throw Error('TOOL_ONLY_OBSERVATION_CANNOT_CALL_PROVIDER');
      if(proposalValueReview){
        const assignment=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
        if(assignment?.workId!==observedProposalReviewId||assignment.role!=='roster_workflow_final_review')
          throw Error('ONLY_CURRENT_DECISION_VALUE_REVIEW_MAY_CALL_PROVIDER');
      }
      if(currentPlanReview){
        const assignment=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
        if(!observedContextReviewId||assignment?.workId!==observedContextReviewId||assignment.role!=='roster_workflow_final_review')
          throw Error('ONLY_CURRENT_PLAN_CONTEXT_REVIEW_MAY_CALL_PROVIDER');
      }
      if(reviewedResultName){
        const assignment=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
        if(!observedStudyPurposeWorkId||!assignment?.workId?.startsWith(observedStudyPurposeWorkId+':study'))
          throw Error('ONLY_CURRENT_REVIEWED_STUDY_MAY_CALL_PROVIDER');
      }
      if(valueOwnerDesign){
        const assignment=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
        if(!observedValueDesignId||!assignment?.workId?.startsWith(observedValueDesignId)
          ||!['roster_workflow_local_teach','roster_workflow_final_review'].includes(assignment.role))
          throw Error('ONLY_NEW_OWNER_DESIGN_AND_PREFLIGHT_MAY_CALL_PROVIDER');
      }
      if(sceneDesign||sceneDecisionReview||sceneAuthorRevision||selectionRevalidate||decisionValueReview){
        const assignment=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
        if(!assignment?.workId?.startsWith(cycleId+':purpose:v'+(sceneAuthorRevision||selectionRevalidate||decisionValueReview?18:17))
          ||!['roster_workflow_local_teach','roster_workflow_final_review'].includes(assignment.role))
          throw Error('ONLY_CURRENT_SCENE_DESIGN_AND_PREFLIGHT_MAY_CALL_PROVIDER');
        if((sceneDecisionReview||decisionValueReview)&&assignment.role!=='roster_workflow_final_review')throw Error('SAME_DESIGN_REVIEW_ONLY');
      }
      if(studyDecisionStep||reconsiderSceneMethod||decisionOwnerReturn){
        const assignment=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
        if(!observedStudyDecisionWorkId||assignment?.workId!==observedStudyDecisionWorkId
          ||assignment.role!=='roster_workflow_strategy_decision')
          throw Error('ONLY_SELECTED_STUDY_DECISION_MAY_CALL_PROVIDER');
      }
      // Experiment mode admits only its scoped methods/reviews, not a new army
      // writer or a game. The product Native laboratory owns every transition.
      const permitted=executeStudy
        ?['roster_workflow_experiment_planner','roster_workflow_fact_summary','roster_workflow_final_review',
          ...(studyDecisionStep||reconsiderSceneMethod?['roster_workflow_strategy_decision']:[])]
        :['roster_workflow_strategy_decision','roster_workflow_local_teach','roster_workflow_final_review'];
      if(!permitted.includes(request.role??request.roundKind)){
        // Some request formats identify the role on the actual assignment.
        const role=request.promptNodes?.find(n=>n.kind==='workflow_role_assignment')?.role;
        if(!permitted.includes(role))
          throw Error('UNAUTHORIZED_PROOF_ROLE');
      }
      const number=++requestCount,encoding=encodeRosterProviderInputV1(request,'same_request_evidence_v1');
      await save('request-'+number+'.json',{request,providerInstructions:projectRosterProviderInstructionsV1({request,runKind:'teach-framework'}),
        encodedProviderInput:encoding.input,isExactPromptContent:true});
      console.log(JSON.stringify({stage:'dispatching',number,role:request.role??request.roundKind,inputCharacters:encoding.afterCharacters}));
    },onReply:async reply=>{
      await save('reply-'+requestCount+'.json',{output:reply.output,receipt:reply.receipt,
        ...(reply.providerFailure?{providerFailure:reply.providerFailure,dispatchOutcome:reply.dispatchOutcome,failureCode:reply.failureCode}:{})});
      let price;try{price=priceStarcraftTmgDeepSeekCurrentUsageV2({providerId:'deepseek-openai-compatible-direct',requestedModel:'deepseek-flash',
        reportedModel:reply.receipt.modelVersion,startedAt:(await fs.stat(out+'/request-'+requestCount+'.json')).mtime.toISOString(),usage:reply.receipt.usage});}
      catch(error){price={unpriced:true,reason:error.message};}
      usages.push({number:requestCount,usage:reply.receipt.usage,latencyMs:reply.receipt.latencyMs,price});
      console.log(JSON.stringify({stage:'returned',...usages.at(-1)}));
    }});
  const reportId='proof:actual-design-return:'+returned.resultRef;
  await run.publishEvidence({id:reportId,title:'Actual read-only design capability return after old false-positive preflight',
    kind:'proposal',bindings:{},conditions:['Actual prior model report, not a proven game fact or an authorized experiment'],
    value:await store.get(returned.resultRef)});
  const priorOwnerId=purpose.id+':native-measurement-update:decision';
  const ownerId=populationOwner?priorOwnerId+':actual-native-population-available'
    :process.argv.includes('--current-plan-owner')?priorOwnerId+':current-plan-delivered':priorOwnerId;
  const priorOwner=(await run.inspect()).work.find(w=>w.id===priorOwnerId);
  if(!process.argv.includes('--repair-preflight')&&!interventionRevalidate&&!intentDesign&&!purposeDesign&&!groundingReview&&!scopeOwner&&!choiceOwner&&!choiceDesign&&!contextDesign&&!stageReview&&!tradeoffDesign&&!sceneDesign&&!sceneDecisionReview&&!sceneAuthorRevision&&!selectionRevalidate&&!decisionOwnerReturn&&!currentPlanReview&&!proposalValueReview&&!decisionValueReview&&!valueOwnerDesign&&!executeStudy&&!(await run.inspect()).work.some(w=>w.id===ownerId))await run.requestDecision({id:ownerId,
    inputs:{comparisonDesignReturn:{source:'evidence',id:reportId,pointer:'',scopeUsage:'historical_reference'},
      ...(ownerId!==priorOwnerId&&priorOwner?.resultRef?{priorOwnerProposal:{source:'evidence',id:'role:'+priorOwnerId,
        pointer:'',scopeUsage:'historical_reference'},inputRepair:{source:'literal',value:{
        reason:'The previous public entry delivered only a draft summary, not the full Plan required for this decision. The current product requestDecision now delivers wholeDraft. Prior request/reply are preserved, not silently re-bound or approved.',
        priorResultRef:priorOwner.resultRef,previousDecisionApproved:false}}}:{}),
      capabilityUpdate:{source:'literal',value:populationOwner?{
        reason:'The same product Native population tool now has actual complete six-outcome engineering evidence. This supersedes only the old missing-probability capability claim; it does not approve r9 or settle the strategic question.',
        nativePopulationTool:describeRosterNativePopulationV1(),
        engineeringProof:{file:'build/slice272-native-population-proof-c12-JLBt8W/summary.json',
          providerCalls:0,completeNativeOutcomes:populationProof.rows.length,
          originalWorkflowUnchanged:true,strategicDesignApproved:false},
        conditionalProbabilityCapabilityAvailable:true,cumulativeImpactExpectationAvailable:false,
        strategicInterventionNotExecuted:true,strategyImprovementProven:false,
      }:{reason:'Current product Native measurement adapter is implemented and locally verified; old report describes the prior interface.',
        noNewGameObservations:true,probabilityOrSequenceCapabilityNotAdded:true,experimentExecuted:false,strategyImprovementProven:false}}},
    question:{goal:'处理真实设计退回和当前工具变化，决定原战略取舍如何形成有意义的比较。',
      instruction:'读原Teach、当前军表/Plan、退回报告和当前产品工具能力。旧实验固定双方冲锋成功，不能检验减速对成败的机制；不能因为新增了指标就执行无意义对照。明确哪个结果会改变哪个实际选择。若重设计，用comparisonDesignRequest显式选择机制/场景/终点及其决策价值；确需仍未提供的概率或累计结果则用workflowBlocker说明，不把条件结果改名成期望。未执行实验，不得声称新方案更好；不扩大为整场模拟。'}});
  async function finish(workId){
    // A bounded observation window, not a reset of any product correction or
    // inquiry limit. Pending/unknown Provider outcomes are never auto-replayed.
    let followedProductRepair=false;
    for(let quantum=0;quantum<8&&!stop;quantum++){
      const state=await run.inspect(),work=state.work.find(w=>w.id===workId);
      if(work?.status==='evidence_ready'){
        const outcome=work.draftOutcomeRef?await run.readArtifact(work.draftOutcomeRef):null;
        if(decisionOwnerReturn&&outcome?.status==='draft_input_rejected'){
          const next=state.work.find(w=>w.id===work.id+':repair');
          if(followedProductRepair||!next||next.status!=='ready'||next.role!=='roster_workflow_strategy_decision'
            ||!isDeepStrictEqual(next.inputs?.localFailure?.value?.outcome,outcome))
            throw Object.assign(Error('PRODUCT_AUTHOR_REPAIR_STOPPED'),{detail:{workId,outcome}});
          // Follow only the child the PRODUCT already enqueued with this exact
          // receipt. One failed repair ends this observation; no counter reset.
          followedProductRepair=true;workId=next.id;observedStudyDecisionWorkId=next.id;continue;
        }
        return work;
      }
      if(await rosterWorkflowCompletedCommitV1({state,work,readArtifact:run.readArtifact}))return work;
      if(work?.status==='needs_repair'||work?.operationState?.pending)throw Object.assign(Error('PRODUCT_ROLE_STOPPED'),{detail:{workId,status:work.status,failure:work.failure}});
      await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});
    }
    const state=await run.inspect(),work=state.work.find(w=>w.id===workId);
    if(work?.status==='evidence_ready')return work;
    if(await rosterWorkflowCompletedCommitV1({state,work,readArtifact:run.readArtifact}))return work;
    throw Object.assign(Error('PROOF_OPERATION_BOUNDARY'),{detail:{workId,status:work?.status,stopRequested:stop}});
  }
  async function completeDesign({designId,designRevision,ownerResultRef}){
    const design=await finish(designId),after=await run.inspect();
    const designCycle=await assessRosterProductHypothesisCycleV1({state:after,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    if(designCycle.comparisonDesignReturn){
      await save('result-'+requestCount+'.json',{status:'design_returned',designResultRef:design.resultRef,
        designReturn:designCycle.comparisonDesignReturn,usages,experimentExecuted:false,strategyImprovementProven:false});
    }else{
      const reviewId=designId+':native-measurement-preflight';
      await run.requestStrategicComparisonDesignReview({id:reviewId,cycleId,purposeWorkId:designId,
        purposeResultRef:design.resultRef,designReviewRound:designRevision});
      const review=await finish(reviewId),finalState=await run.inspect();
      const finalCycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
      await save('result-'+requestCount+'.json',{status:finalCycle.comparisonPreflightAccepted?'preflight_accepted':'preflight_not_accepted',
        ownerResultRef,designResultRef:design.resultRef,reviewResultRef:review.resultRef,cycle:finalCycle,
        usages,experimentExecuted:false,strategyImprovementProven:false,formalPlanAccepted:false});
    }
    console.log(JSON.stringify({stage:'finished_at_pre_execution_boundary',out,requests:requestCount}));
  }
  if(executeStudy){
    const accepted=await read(out+'/'+(reviewedResultName??'result-67.json')),start=await run.inspect(),startDraft=await run.currentDraft();
    let cycle=await assessRosterProductHypothesisCycleV1({state:start,draft:startDraft,readArtifact:run.readArtifact});
    if(accepted.status!=='preflight_accepted'
      ||(!reviewedResultName&&accepted.designResultRef!=='a0acd2bd8cdb5d58a778feb857a16af28ea104d8297364b036d4f8b7f8c45c0c')
      ||cycle.comparisonPurposeResultRef!==accepted.designResultRef||!cycle.comparisonPreflightAccepted
      ||!start.work.some(w=>w.id===cycle.comparisonPreflightWorkId&&w.resultRef===accepted.reviewResultRef&&w.status==='evidence_ready'))
      throw Error('EXACT_CURRENT_REVIEWED_DESIGN_REQUIRED');
    observedStudyPurposeWorkId=cycle.comparisonPurposeWorkId;
    let repairedWorkId=null;
    if(reconsiderSceneMethod&&requestCount===115){
      const gate=await read(root+'/build/slice272-relationship-discovery-c12-vYYWEb/result.json');
      const returnedMethod=await read(out+'/scene-capability-method-return.json');
      const work=start.work.find(w=>w.id===returnedMethod.handoff.decisionId);
      if(gate.status!=='passed'||gate.actualRequest!==115||work?.status!=='needs_repair'
        ||work.failure?.detail?.reason!=='unchanged_investigation_authorization'||work.operationState?.pending)
        throw Error('EXACT_115_DISCOVERY_CORRECTION_REQUIRED');
      observedStudyDecisionWorkId=work.id;
      await run.resumeRoleCorrection({workId:work.id,reason:'Actual115 RED ITshcT -> GREEN vYYWEb: the current shared Native proof summary now explicitly describes optional base-edge/unengaged constraints, and both capability catalogue and read directory retain required/optional argument names. The prior summaries still advertised only generic static packing despite the full executor supporting relationshipConstraints. Read the current exact contract if needed. Original115 was correctly rejected as unchanged authorization plus unread citations; those gates remain. Explicitly reconcile the method change or return a supported decision, not the identical prior inquiry. One post-fix correction, all old requests/reads/fees retained; no Host strategy/position selection.'});
      const decision=await finish(work.id),after=await run.inspect();
      if(after.draftRef!==start.draftRef)throw Error('STUDY_CANNOT_MUTATE_ARMY_OR_PLAN');
      await save('scene-method-decision-'+requestCount+'.json',{workId:decision.id,resultRef:decision.resultRef,
        sourceDraftRef:start.draftRef,usages,originalProductionResumed:false,armyPlanChanged:false});
      stop=true;
    }else if(reconsiderSceneMethod){
      const gate=await read(root+'/build/slice272-scene-relationships-c12-RRUHZP/result.json');
      const goalId=cycle.comparisonExperimentId+':method:6d8b700d6cce7512:strategy-frontier:investigation';
      const pending=start.work.filter(w=>w.status==='ready');
      if(requestCount!==113||gate.status!=='passed'||pending.length!==1
        ||!pending[0].id.startsWith(goalId+':')||pending[0].role!=='roster_workflow_tool'
        ||pending[0].inputs.request.value.args.queryKind!=='space.solve_static_formation')
        throw Error('EXACT_UNSTARTED_113_SCENE_METHOD_REQUIRED');
      const reason='Current Native space.solve_static_formation now supports explicit relationshipConstraints for nearest base-edge distances and unengaged units. The retained unstarted solver method has NO relationshipConstraints; its 42–46 by 16–20 anchor region is a method-author assumption, not an immutable comparison condition. Static footprint validity alone cannot establish the parent 8-inch/unengaged scene. Reconsider the current method using the current product tool contract, retaining the original r16 participants, comparison question, resources and conditions. If a search region must change, authorize that method change explicitly; do not silently patch an immutable local assumption. Reuse saved Native parents, do not repeat successful operations. Engineering capability availability is not a measured experiment outcome or a reason to alter the army/Plan. No whole-match simulation or new strategic objective is authorized.';
      const handoff=await run.returnInvestigation({goalId,reason});
      if(!handoff?.decisionId)throw Error('EXISTING_PRODUCT_METHOD_RETURN_REQUIRED');
      observedStudyDecisionWorkId=handoff.decisionId;
      await save('scene-capability-method-return.json',{goalId,reason,handoff,sourceDraftRef:start.draftRef,
        sourceMethodResultRef:'f5ccf0cfbc0a6dfb4656c658113eaa8ea4bdc705af9ef0e34b8cb62b399f4636',
        previousRequestsPreserved:113,originalProductionResumed:false,hostSelectedPosition:false});
      const decision=await finish(handoff.decisionId),after=await run.inspect();
      if(after.draftRef!==start.draftRef)throw Error('STUDY_CANNOT_MUTATE_ARMY_OR_PLAN');
      await save('scene-method-decision-'+requestCount+'.json',{workId:decision.id,resultRef:decision.resultRef,
        sourceDraftRef:start.draftRef,usages,originalProductionResumed:false,armyPlanChanged:false});
      stop=true;
    }
    if(repairStudyStage){
      const selectorRepair=requestCount===112;
      const assignmentRepair=requestCount===96;
      const proof=selectorRepair?'build/slice272-missing-selection-feedback-c12-PfZnZg/result.json'
        :assignmentRepair?'build/slice272-assigned-comparison-edit-c12-9ud7Rm/result.json'
        :'build/slice272-comparison-stage-edit-c12-dMTSW9/result.json';
      const gate=await read(root+'/'+proof),expectedRequest=selectorRepair?112:assignmentRepair?96:75;
      repairedWorkId=cycle.comparisonExperimentId+(selectorRepair
        ?':method:6d8b700d6cce7512:strategy-frontier:investigation:method:9d246375242a5274:order0:build-unengaged-scene-2:input-repair:order-repair0:order-repair0'
        :assignmentRepair
        ?':method:6d8b700d6cce7512:strategy-frontier:investigation:order-repair0'
        :':order-repair0:order-repair0:order-repair0');
      const failed=start.work.find(w=>w.id===repairedWorkId);
      if(requestCount!==expectedRequest||gate.status!=='passed'||gate.actualRequest!==expectedRequest
        ||failed?.status!=='needs_repair'||failed.failure?.code!=='ROSTER_WORKFLOW_ROLE_NO_PROGRESS'
        ||failed.failure?.detail?.reason!=='unchanged_compiler_rejection'||failed.operationState?.pending)
        throw Error('EXACT_STAGE_EDIT_REPAIR_REQUIRED');
      await save(selectorRepair?'formation-selector-interface-continuation.json':assignmentRepair?'comparison-assignment-edit-continuation.json':'comparison-stage-edit-continuation.json',{workId:repairedWorkId,
        proof,previousRequestsPreserved:expectedRequest,
        additionalCorrectionLimit:1,originalProductionResumed:false,armyPlanMutationAuthorized:false,
        reason:selectorRepair?'Current shared formation selector Interface is explicit in compiler feedback and edit-role input; no automatic selection.':'Explicit comparison metadata correction is now expressible; original compiler/Native gates remain.'});
      await run.resumeRoleCorrection({workId:repairedWorkId,
        reason:selectorRepair
          ?'Concrete actual112 repair: missing-container compiler errors now identify step.argumentsJson.selections, the two source alternatives, and forbidden /selection or /selections bindings. The local edit role exposes the SAME currentOperationInterfaces.formation_scene contract even when historical task errors are retained. RED q2yRWi -> GREEN PfZnZg; no source, option or coordinates are chosen by Host. One authorized post-fix correction, all failures/calls/costs retained.'
          :assignmentRepair
          ?'Concrete work_order_edit_command 2.6.0 fix: comparisonAssignmentEdit can supply the missing local binding; the compiler-assigned purpose identity is fixed by Host, arm/stage/metrics remain explicit model choices, and original compiler/Native checks still apply. Actual96 RED 6xKjyW -> GREEN 9ud7Rm. One authorized correction; all prior calls, failures and costs retained.'
          :'Concrete work_order_edit_command 2.5.0 fix: comparisonStageEdit explicitly changes only local stage/observationStepIds; scope/identity/metrics and Native checks unchanged. RED jo3mAu -> GREEN dMTSW9. One authorized correction, all prior calls and failures retained.'});
    }
    if(!start.work.some(w=>w.id===cycle.comparisonExperimentId)){
      await save(reviewedResultName?'reviewed-study-v'+cycle.comparisonDesignRevision+'-start.json':'reviewed-study-start.json',{sourceDesignResultRef:accepted.designResultRef,sourceReviewResultRef:accepted.reviewResultRef,
        previousRequestsPreserved:requestCount,sourceDraftRef:start.draftRef,nativeActionsAuthorized:'bounded_private_comparison_only',
        originalProductionResumed:false,gameCalls:0,armyPlanMutationAuthorized:false});
      const scheduled=await progressRosterProductComparisonV1({run,state:start,draft:startDraft,cycle,allowDecision:false});
      if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==cycle.comparisonExperimentId)
        throw Error('PUBLIC_REVIEWED_STUDY_REQUIRED');
    }
    let previous=null,unchanged=0,boundary='stop_requested',toolSteps=0;
    if(studyDecisionStep){
      const pending=start.work.filter(w=>w.id.startsWith(cycle.comparisonExperimentId+':')
        &&w.role==='roster_workflow_strategy_decision'&&w.status==='ready'
        &&w.inputs?.investigationFrontier?.value?.goalId===cycle.comparisonExperimentId);
      if(pending.length!==1)throw Error('EXACT_PENDING_STUDY_FRONTIER_REQUIRED');
      observedStudyDecisionWorkId=pending[0].id;
      const decision=await finish(observedStudyDecisionWorkId),after=await run.inspect();
      if(after.draftRef!==start.draftRef)throw Error('STUDY_CANNOT_MUTATE_ARMY_OR_PLAN');
      await save('study-decision-'+requestCount+'.json',{workId:decision.id,resultRef:decision.resultRef,
        sourceDraftRef:start.draftRef,sourceDesignResultRef:accepted.designResultRef,
        originalProductionResumed:false,armyPlanChanged:false,usages});
      cycle=await assessRosterProductHypothesisCycleV1({state:after,draft:await run.currentDraft(),readArtifact:run.readArtifact});
      boundary='study_decision_returned_for_inspection';
    }
    while(!stop&&!studyDecisionStep){
      const state=await run.inspect();
      cycle=await assessRosterProductHypothesisCycleV1({state,draft:await run.currentDraft(),readArtifact:run.readArtifact});
      const active=state.work.filter(w=>w.id===cycle.comparisonExperimentId||w.id.startsWith(cycle.comparisonExperimentId+':'));
      const summary={stage:'reviewed_study',requests:requestCount,work:active.map(w=>({id:w.id,role:w.role,status:w.status,
        resultRef:w.resultRef??null})),accepted:cycle.comparisonExperimentAccepted};
      const fingerprint=JSON.stringify(summary);
      if(fingerprint!==previous){console.log(fingerprint);unchanged=0;}else unchanged++;
      previous=fingerprint;
      if(state.draftRef!==start.draftRef)throw Error('STUDY_CANNOT_MUTATE_ARMY_OR_PLAN');
      if(studyToolStep&&toolSteps){boundary='one_product_tool_step_observed';break;}
      if(repairedWorkId&&state.work.find(w=>w.id===repairedWorkId)?.status==='evidence_ready'){
        boundary='stage_edit_returned_for_inspection';break;
      }
      if(cycle.comparisonExperimentAccepted){boundary='measured_and_source_reviewed';break;}
      if(cycle.comparisonStopped){boundary='product_comparison_stopped';break;}
      if(active.some(w=>w.status==='needs_repair'||w.operationState?.pending)){boundary='product_failure_boundary';break;}
      if(active.some(w=>w.role==='roster_workflow_strategy_decision'&&w.status==='ready')){boundary='strategic_choice_required';break;}
      if(unchanged>=3){boundary='no_state_progress';break;}
      if(studyToolStep){
        const ready=active.filter(w=>w.status==='ready');
        if(ready.length!==1||ready[0].role!=='roster_workflow_tool')
          throw Error('EXACT_SINGLE_READY_TOOL_REQUIRED');
      }
      await run.advance({concurrency:1,priorityComparisonPurposeWorkId:cycle.comparisonPurposeWorkId});
      if(studyToolStep)toolSteps++;
    }
    await save('study-boundary-'+Date.now()+'.json',{boundary,requests:requestCount,cycle,usages,
      originalProductionResumed:false,gameCalls:0,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_study_boundary',out,boundary,requests:requestCount}));
  }else if(proposalValueReview){
    const state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:run.readArtifact});
    if(!source)throw Error('CURRENT_EXPLICIT_OWNER_PROPOSAL_REQUIRED');
    observedProposalReviewId=rosterComparisonValueReviewIdV1({source,draft:currentDraft});
    const before=await assessRosterComparisonValueReviewV1({state,draft:currentDraft,source,readArtifact:run.readArtifact});
    if(before.status==='accepted'||before.status==='rejected')throw Error('COMPLETED_PROPOSAL_REVIEW_MUST_NOT_REPEAT');
    if(before.status==='required'){
      const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
      if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==observedProposalReviewId)
        throw Error('PUBLIC_DECISION_VALUE_HANDOFF_REQUIRED');
    }else if(before.status!=='pending')throw Error('PROPOSAL_REVIEW_NOT_CONTINUABLE');
    const review=await finish(observedProposalReviewId),finalState=await run.inspect();
    if(finalState.draftRef!==state.draftRef)throw Error('VALUE_REVIEW_CANNOT_CHANGE_DRAFT');
    const result=await assessRosterComparisonValueReviewV1({state:finalState,draft:await run.currentDraft(),source,readArtifact:run.readArtifact});
    await save('result-'+requestCount+'.json',{status:'decision_value_'+result.status,assessment:result,
      ownerWorkId:source.authorWorkId,ownerResultRef:source.authorResultRef,reviewResultRef:review.resultRef,
      usages,experimentExecuted:false,newDesignExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_before_method_design',out,status:result.status,requests:requestCount}));
  }else if(valueOwnerDesign){
    const retained=await read(out+'/result-'+(continueValueOwnerDesign?147:requestCount)+'.json'),
      state=await run.inspect(),currentDraft=await run.currentDraft();
    if(continueValueOwnerDesign){
      const issued=await read(out+'/value-owner-design-continuation.json');
      const gate=await read(root+'/build/slice272-design-correction-boundary-c12-PfYfaw/result.json');
      const design=state.work.find(w=>w.id===issued.designId);
      if(requestCount!==149||gate.status!=='passed'||design?.status!=='ready'
        ||design.comparisonRedesignResultRef!==retained.ownerResultRef
        ||design.operationState?.pending||design.operationState?.correction?.originalReplyRef!=='62e5be25a0b331beba2418f01cf3a109ccd1c9c820bd11b08d7df65f714a8b0c')
        throw Error('SAVED149_UNISSUED_CORRECTION_RECOVERY_REQUIRED');
      observedValueDesignId=design.id;
      await save('value-owner-design-149-recovery.json',{designId:design.id,
        retainedPaidReply:design.operationState.correction.originalReplyRef,previousRequestsPreserved:requestCount,
        providerReplay:false,nativeActionsAuthorized:false,originalProductionResumed:false});
      await completeDesign({designId:design.id,designRevision:design.designRevision,ownerResultRef:retained.ownerResultRef});
    }else{
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const redesign=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:run.readArtifact});
    if(retained.status!=='strategic_scope_owner_returned'
      ||redesign?.authorWorkId!==retained.ownerWorkId||redesign.authorResultRef!==retained.ownerResultRef)
      throw Error('EXACT_LATEST_AUTHOR_REQUEST_REQUIRED');
    observedValueDesignId=cycle.id+':purpose:v'+redesign.designRevision;
    const continuationName='value-owner-design-'+requestCount+'-continuation.json';
    const continuation={ownerWorkId:redesign.authorWorkId,
      ownerResultRef:redesign.authorResultRef,previousRequestsPreserved:requestCount,designId:observedValueDesignId,
      additionalDesignAndPreflightLimit:1,nativeActionsAuthorized:false,originalProductionResumed:false};
    // A pre-dispatch scheduler failure can leave this observation marker.
    // Reuse only an identical marker; never overwrite history or infer that a
    // design/request was actually dispatched from the marker's existence.
    const previousContinuation=await read(out+'/'+continuationName).catch(error=>{
      if(error.code==='ENOENT')return null;throw error;});
    if(previousContinuation){
      if(!isDeepStrictEqual(previousContinuation,continuation))throw Error('CURRENT_DESIGN_CONTINUATION_CONFLICT');
    }else await save(continuationName,continuation);
    const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
    if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==observedValueDesignId)
      throw Error('PUBLIC_LATEST_DESIGN_HANDOFF_REQUIRED');
    await completeDesign({designId:observedValueDesignId,designRevision:redesign.designRevision,ownerResultRef:redesign.authorResultRef});
    }
  }else if(decisionValueReview){
    const gate=await read(root+(decisionValueReviewV7?'/build/slice272-value-conditional-c12-j0hI0J/result.json'
      :'/build/slice272-decision-value-dimensions-c12-KYAgMB/result.json'));
    const retained=await read(out+'/result-135.json'),state=await run.inspect();
    const design=state.work.find(w=>w.resultRef===retained.designResultRef);
    const failedV6=state.work.find(w=>w.id===design?.id+':native-measurement-preflight:decision-value-v6');
    if(requestCount!==(decisionValueReviewV7?143:139)||gate.status!=='passed'||design?.status!=='evidence_ready'
      ||(decisionValueReviewV7?(failedV6?.status!=='needs_repair'||failedV6.operationState?.pending
        ||failedV6.operationState?.correction?.originalReplyRef!=='08a207e4a5161a1084e5f51bf8f7efee323365c303c3a60ba29c5ea27b661ed9')
        :gate.sourceReview!==retained.reviewResultRef))
      throw Error('EXACT_VALUE_DIMENSION_REPRO_AND_SAVED_DESIGN_REQUIRED');
    await save(decisionValueReviewV7?'decision-value-review-v7-continuation.json':'decision-value-review-continuation.json',{sourceDesignResultRef:design.resultRef,
      previousReviewResultRef:retained.reviewResultRef,previousRequestsPreserved:requestCount,
      engineeringChange:decisionValueReviewV7?'comparison_grounding_v7_justified_not_merely_declared':
        'comparison_grounding_v6_independent_objective_cost_and_discrimination',
      additionalReviewLimit:1,newDesignAuthorized:false,nativeActionsAuthorized:false,originalProductionResumed:false});
    const reviewId=design.id+':native-measurement-preflight:decision-value-v'+(decisionValueReviewV7?7:6);
    await run.requestStrategicComparisonDesignReview({id:reviewId,cycleId,purposeWorkId:design.id,
      purposeResultRef:design.resultRef,designReviewRound:18});
    const review=await finish(reviewId),finalState=await run.inspect();
    const cycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    await save('result-'+requestCount+'.json',{status:cycle.comparisonPreflightAccepted?'preflight_accepted':'preflight_not_accepted',
      designResultRef:design.resultRef,reviewResultRef:review.resultRef,previousReviewResultRef:retained.reviewResultRef,
      cycle,usages,experimentExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_value_review_boundary',out,requests:requestCount}));
  }else if(currentPlanReview){
    const state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const recheck=cycle.comparisonPlanContextRecheck;
    if(!recheck)throw Error('ACTUAL_CHANGED_PLAN_CONTEXT_REQUIRED');
    observedContextReviewId=recheck.id;
    await save('plan-context-review-'+requestCount+'-continuation.json',{recheck,previousRequestsPreserved:requestCount,
      nativeActionsAuthorized:false,originalProductionResumed:false});
    const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
    if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==recheck.id)throw Error('PUBLIC_PLAN_CONTEXT_REVIEW_REQUIRED');
    const review=await finish(recheck.id),finalState=await run.inspect();
    if(finalState.draftRef!==state.draftRef)throw Error('CONTEXT_REVIEW_CANNOT_CHANGE_DRAFT');
    const finalCycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    await save('result-'+requestCount+'.json',{status:finalCycle.comparisonPreflightAccepted?'preflight_accepted':'preflight_not_accepted',
      designResultRef:cycle.comparisonPurposeResultRef,reviewResultRef:review.resultRef,cycle:finalCycle,
      usages,experimentExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_current_plan_context_review',out,requests:requestCount}));
  }else if(decisionOwnerReturn){
    const state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:run.readArtifact});
    const valueReview=source?await assessRosterComparisonValueReviewV1({state,draft:currentDraft,source,readArtifact:run.readArtifact}):null;
    // Observe the PRODUCT's current value-review handoff when present; the old
    // method review is context, not the next owner task or fresh authorization.
    const valueRejected=valueReview?.status==='rejected';
    const sourceRepair=valueReview?.status==='author_interface_required';
    const review=state.work.find(w=>w.id===(valueRejected?valueReview.reviewId:cycle.comparisonPreflightWorkId));
    const ownerReturn=sourceRepair?{id:valueReview.repairId}:valueRejected?{id:valueReview.reviewId+':decision'}
      :await rosterComparisonOwnerReturnV1({state,cycle,readArtifact:run.readArtifact});
    if(!ownerReturn||cycle.comparisonPreflightAccepted)throw Error('CURRENT_UNRESOLVED_OWNER_CHOICE_REQUIRED');
    if(decisionOwnerReturnV7){
      const retained=await read(out+'/result-145.json');
      if(requestCount!==145||retained.reviewResultRef!==review?.resultRef)throw Error('EXACT_REJECTED_DECISION_REVIEW_REQUIRED');
    }
    const continuationName=decisionOwnerReturnV7?'decision-owner-return-v7-continuation.json':'decision-owner-return-'+requestCount+'-continuation.json';
    const continuation={sourceReviewResultRef:review?.resultRef??null,
      ...(sourceRepair?{sourceAuthorResultRef:source.authorResultRef,engineeringChangeId:'source-owned-resource:v1'}:{}),
      previousRequestsPreserved:requestCount,additionalOwnerLimit:1,newDesignAuthorized:false,
      nativeActionsAuthorized:false,originalProductionResumed:false};
    try{await save(continuationName,continuation);}catch(error){
      if(error.code!=='EEXIST'||!isDeepStrictEqual(await read(out+'/'+continuationName),continuation))throw error;
      // Only a pre-dispatch stop can reach this exact145/count guard. Retain
      // its authorization record; never overwrite it or reset paid calls.
    }
    const expected=sourceRepair||valueRejected?ownerReturn.id:cycle.comparisonDeclaredPlanRepair?.id??ownerReturn.id;
    if(!state.work.some(w=>w.id===expected)){
      const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
      if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==expected)throw Error('PUBLIC_DECISION_OWNER_HANDOFF_REQUIRED');
    }
    observedStudyDecisionWorkId=expected;
    const savedOwner=state.work.find(w=>w.id===expected);
    if(!decisionOwnerReturnV7&&savedOwner?.status==='needs_repair'){
      const call=savedOwner.operationState?.calls?.findLast(c=>c.replyRef===savedOwner.operationState.correction?.originalReplyRef);
      const request=call&&await run.readArtifact(call.requestRef),reply=call&&await run.readArtifact(call.replyRef);
      const authorityRecovery=call&&projectRosterComparisonAuthorityRecoveryV1({work:savedOwner,request,output:reply.output});
      const commandRecovery=call&&projectRosterWorkflowFeedbackRecoveryV1({work:savedOwner,request,reply});
      if(authorityRecovery){
        await save('owner-authority-recovery-'+call.replyRef+'.json',authorityRecovery);
        await run.resumeRoleCorrection({workId:expected,reason:authorityRecovery.reason});
      }else if(commandRecovery?.repairKind==='comparison_command_entry'){
        await save('owner-command-recovery-'+commandRecovery.recoveryKey+'.json',commandRecovery);
        await run.resumeRoleCorrection({workId:expected,reason:'Concrete source-owned author command entry repair: use the existing exclusive-operation compiler and retained question ledger. One extra new-contract correction only; preserve raw replies, counts and fees. Recovery key '+commandRecovery.recoveryKey});
      }else{
        const recovery=call&&projectRosterWorkflowSavedSchemaRevalidationV1({state,work:savedOwner,request,reply});
        if(!recovery)throw Error('CURRENT_OWNER_HAS_NO_PROVEN_SAVED_SCHEMA_RECOVERY');
        await save('owner-paid-revalidation-'+recovery.revalidationKey+'.json',recovery);
        await run.revalidateRoleReply({workId:expected,reason:(recovery.reason??'Deterministic schema-owned parent-field relocation and the same catalogue envelope used by normal execution make this exact paid reply structurally readable. Preserve raw values, prior errors/calls and charges; one normal source/strategy validation, no automatic semantic approval or request replay.')+' Recovery key '+recovery.revalidationKey});
      }
    }
    const owner=await finish(expected),finalState=await run.inspect();
    await save('result-'+requestCount+'.json',{status:'strategic_scope_owner_returned',ownerWorkId:owner.id,
      ownerResultRef:owner.resultRef,draftOutcomeRef:owner.draftOutcomeRef,sourceReviewResultRef:review.resultRef,
      cycle:await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact}),
      usages,experimentExecuted:false,newDesignExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_strategic_owner_boundary',out,requests:requestCount}));
  }else if(selectionRevalidate){
    const gate=await read(root+'/build/slice272-selection-identity-c12-lsAxoT/result.json');
    const state=await run.inspect(),designId=cycleId+':purpose:v18',work=state.work.find(w=>w.id===designId);
    if(requestCount!==132||gate.status!=='passed'||work?.status!=='needs_repair'||work.operationState?.pending
      ||work.operationState?.correction?.originalReplyRef!=='f0298d069789862ac3fb817ef49f609f4a2f85f9df2068395db867fe13db6ace')
      throw Error('EXACT_PAID_SELECTION_REPLY_AND_FIX_REQUIRED');
    await save('selection-paid-revalidation.json',{designId,replyRef:work.operationState.correction.originalReplyRef,
      proof:'build/slice272-selection-identity-c12-lsAxoT/result.json',previousRequestsPreserved:requestCount,
      originalReplyUnchanged:true,nativeActionsAuthorized:false,additionalDesignAndPreflightLimit:1});
    await run.revalidateRoleReply({workId:designId,
      reason:'Real132 RED yoh4fU -> GREEN lsAxoT: compare Native Builder resolved upgrade identities, not ID+name versus name-only object fields. Both addresses resolve to the same frozen profiles. Wrong/ambiguous identities, changed nominations or enemy composition still fail. Revalidate this paid reply once; preserve counts, old errors and fees. No strategy approval or Native execution is granted.'});
    await completeDesign({designId,designRevision:18,ownerResultRef:work.inputs.redesignContract.value.source.authorResultRef});
  }else if(sceneAuthorRevision){
    const gate=await read(root+'/build/slice272-preflight-authority-c12-vUsffL/result.json');
    const retained=await read(out+'/result-128.json'),state=await run.inspect();
    const previous=state.work.find(w=>w.id===cycleId+':purpose:v17');
    const oldReview=state.work.find(w=>w.resultRef===retained.reviewResultRef);
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    if(requestCount!==128||gate.status!=='passed'||retained.reviewResultRef!==gate.sourceReview
      ||previous?.resultRef!==retained.designResultRef||!oldReview||cycle.comparisonPreflightAccepted)
      throw Error('EXACT_R17_REJECTED_APPROVAL_AND_AUTHORITY_FIX_REQUIRED');
    await save('scene-author-revision-continuation.json',{engineeringChange:'grounding_v5_explicit_target_and_scene_authority',
      sourceDesignResultRef:previous.resultRef,sourceReviewResultRef:oldReview.resultRef,previousRequestsPreserved:requestCount,
      additionalAuthorAndPreflightLimit:1,historyReset:false,nativeActionsAuthorized:false,originalProductionResumed:false});
    const designId=cycleId+':purpose:v18';
    await run.requestStrategicComparisonDesign({id:designId,cycleId,teacherWorkId:teacher.id,
      designRevision:18,previousPurposeWorkId:previous.id,reviewWorkId:oldReview.id});
    await completeDesign({designId,designRevision:18,ownerResultRef:previous.inputs.redesignContract.value.source.authorResultRef});
  }else if(sceneDecisionReview){
    const gate=await read(root+'/build/slice272-preflight-decision-evidence-c12-IvlNtm/result.json');
    const retained=await read(out+'/result-126.json'),state=await run.inspect();
    const design=state.work.find(w=>w.id===cycleId+':purpose:v17');
    if(requestCount!==126||gate.status!=='passed'||design?.resultRef!==gate.sourceDesign
      ||retained.reviewResultRef!==gate.sourceReview)throw Error('EXACT_R17_DECISION_EVIDENCE_REVIEW_REQUIRED');
    await save('scene-decision-review-continuation.json',{engineeringChange:'typed_scene_and_actual_Plan_consequence_grounding_v4',
      sourceDesignResultRef:design.resultRef,previousReviewResultRef:retained.reviewResultRef,previousRequestsPreserved:requestCount,
      additionalReviewLimit:1,newDesignAuthorized:false,nativeActionsAuthorized:false,originalProductionResumed:false});
    const reviewId=design.id+':native-measurement-preflight:scene-decision-evidence-v4';
    await run.requestStrategicComparisonDesignReview({id:reviewId,cycleId,purposeWorkId:design.id,
      purposeResultRef:design.resultRef,designReviewRound:17});
    const review=await finish(reviewId),finalState=await run.inspect();
    const cycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    await save('result-'+requestCount+'.json',{status:cycle.comparisonPreflightAccepted?'preflight_accepted':'preflight_not_accepted',
      designResultRef:design.resultRef,reviewResultRef:review.resultRef,previousReviewResultRef:retained.reviewResultRef,
      cycle,usages,experimentExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_same_design_review_boundary',out,requests:requestCount}));
  }else if(sceneDesign){
    const gate=await read(root+'/build/slice272-current-design-version-c12-ULmOHD/result.json');
    const entryGate=await read(root+'/build/slice272-scene-entry-c12-yJwppt/result.json');
    const state=await run.inspect(),previous=state.work.find(w=>w.id===cycleId+':purpose:v16');
    if(requestCount!==121||gate.status!=='passed'||entryGate.status!=='passed'
      ||previous?.resultRef!=='a0acd2bd8cdb5d58a778feb857a16af28ea104d8297364b036d4f8b7f8c45c0c'
      ||state.draftRef!=='d61f8e37a9e0acee6b461695669451202c792b6c26f7e08b1c29d026c4dcf529')
      throw Error('EXACT_PAUSED_SCENE_DESIGN_AND_PROOFS_REQUIRED');
    await save('scene-contract-design-continuation.json',{previousDesignResultRef:previous.resultRef,
      previousRequestsPreserved:requestCount,additionalDesignAndPreflightLimit:1,
      engineeringChanges:['design_owned_scene_requirements','actual_native_entry_check','current_purpose_version_alignment'],
      originalDesignUnchanged:true,nativeActionsAuthorized:false,originalProductionResumed:false,
      strategyImprovementProven:false});
    const designId=cycleId+':purpose:v17';
    await run.requestStrategicComparisonDesign({id:designId,cycleId,teacherWorkId:teacher.id,
      designRevision:17,previousPurposeWorkId:previous.id});
    await completeDesign({designId,designRevision:17,ownerResultRef:previous.inputs.redesignContract.value.source.authorResultRef});
  }else if(tradeoffDesign){
    const gate=await read(root+'/build/slice272-owner-tradeoff-c12-hve7ca/result.json');
    const retained=await read(out+'/result-60.json'),state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    if(requestCount!==60||gate.status!=='passed'||gate.sourceReview!==retained.reviewResultRef
      ||gate.sourceDesign!==cycle.comparisonPurposeResultRef||cycle.comparisonPreflightAccepted)
      throw Error('EXACT_OWNER_TRADEOFF_GATE_REQUIRED');
    await save('owner-tradeoff-continuation.json',{sourceDesignResultRef:gate.sourceDesign,
      sourceReviewResultRef:gate.sourceReview,previousRequestsPreserved:requestCount,
      additionalAuthorDesignPreflightLimit:1,nativeActionsAuthorized:false,originalProductionResumed:false});
    const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
    const expected=cycle.comparisonPurposeWorkId+':strategy-preference:decision';
    if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==expected)throw Error('PUBLIC_OWNER_TRADEOFF_RETURN_REQUIRED');
    const owner=await finish(expected),ownerState=await run.inspect();
    const ownerCycle=await assessRosterProductHypothesisCycleV1({state:ownerState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    const redesign=await resolveRosterComparisonDesignRequestV1({state:ownerState,cycle:ownerCycle,readArtifact:run.readArtifact,authorWorkId:owner.id});
    await save('owner-tradeoff-result-'+requestCount+'.json',{ownerWorkId:owner.id,ownerResultRef:owner.resultRef,
      redesign,usages:[...usages],experimentExecuted:false,strategyImprovementProven:false});
    if(!redesign){
      console.log(JSON.stringify({stage:'owner_tradeoff_returned_without_redesign',out,requests:requestCount,resultRef:owner.resultRef}));
    }else{
      const designId=cycle.id+':purpose:v'+redesign.designRevision;
      const next=await progressRosterProductComparisonV1({run,state:ownerState,draft:await run.currentDraft(),cycle:ownerCycle,allowDecision:true});
      if(next.scheduled.length!==1||next.scheduled[0]!==designId)throw Error('PUBLIC_TRADEOFF_DESIGN_REQUIRED');
      await completeDesign({designId,designRevision:redesign.designRevision,ownerResultRef:owner.resultRef});
    }
  }else if(stageReview){
    const gate=await read(root+'/build/slice272-preflight-stage-c12-NhoSeU/result.json');
    const retained=await read(out+'/result-58.json'),current=await run.inspect();
    const design=current.work.find(w=>w.id===cycleId+':purpose:v15');
    const old=current.work.find(w=>w.resultRef===retained.reviewResultRef);
    if(requestCount!==58||gate.status!=='passed'||gate.sourceDesign!==design?.resultRef
      ||design?.resultRef!==retained.designResultRef||gate.sourceReview!==old?.resultRef)
      throw Error('EXACT_R15_CLAIM_STAGE_REVIEW_REQUIRED');
    const repair=await rosterComparisonPreflightContractRepairV1({work:old,readArtifact:run.readArtifact});
    if(repair?.engineeringChangeId!=='comparison-preexecution-claim-stages-v2')throw Error('EXACT_CLAIM_STAGE_CONTRACT_REPAIR_REQUIRED');
    await save('claim-stages-review-continuation.json',{engineeringChange:repair.engineeringChangeId,
      proof:'build/slice272-preflight-stage-c12-NhoSeU/result.json',sourceDesignResultRef:design.resultRef,
      sourceReviewResultRef:old.resultRef,previousRequestsPreserved:requestCount,additionalReviewLimit:1,
      newDesignAuthorized:false,nativeActionsAuthorized:false,originalProductionResumed:false});
    const reviewId=old.id+':'+repair.recoverySuffix;
    await run.requestStrategicComparisonDesignReview({id:reviewId,cycleId,purposeWorkId:design.id,
      purposeResultRef:design.resultRef,designReviewRound:old.designReviewRound,contractRepair:repair});
    const review=await finish(reviewId),finalState=await run.inspect();
    const finalCycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    await save('result-'+requestCount+'.json',{status:finalCycle.comparisonPreflightAccepted?'preflight_accepted':'preflight_not_accepted',
      designResultRef:design.resultRef,reviewResultRef:review.resultRef,previousReviewResultRef:old.resultRef,
      cycle:finalCycle,usages,experimentExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_same_design_review_boundary',out,requests:requestCount}));
  }else if(contextDesign){
    const gate=await read(root+'/build/slice272-design-context-c12-Ubz7cK/result.json');
    const retained=await read(out+'/result-53.json'),state=await run.inspect();
    const previous=state.work.find(w=>w.id===cycleId+':purpose:v14');
    if(requestCount!==53||gate.status!=='passed'||previous?.resultRef!==retained.designResultRef
      ||previous.resultRef!=='783e4c53f0d41110c6fa966c5f90f9074d27de2cbd7ef4e0c702c9d05a13a8d2'
      ||previous.inputs?.redesignContract?.value?.source?.choiceBinding?.status!=='bound')
      throw Error('EXACT_DESIGN_CONTEXT_PROOF_REQUIRED');
    await save('design-context-continuation.json',{engineeringChange:'current_owner_choice_and_on_demand_history',
      sourceDesignResultRef:previous.resultRef,sourceOwnerResultRef:previous.inputs.redesignContract.value.source.authorResultRef,
      previousRequestsPreserved:requestCount,additionalDesignAndPreflightLimit:1,
      nativeActionsAuthorized:false,originalProductionResumed:false,strategyApprovalGranted:false});
    const designId=cycleId+':purpose:v15';
    await run.requestStrategicComparisonDesign({id:designId,cycleId,teacherWorkId:teacher.id,
      designRevision:15,previousPurposeWorkId:previous.id});
    await completeDesign({designId,designRevision:15,ownerResultRef:previous.inputs.redesignContract.value.source.authorResultRef});
  }else if(choiceDesign){
    const retained=await read(out+'/result-51.json'),state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const owner=state.work.find(w=>w.id===retained.ownerWorkId);
    const redesign=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:run.readArtifact,authorWorkId:owner?.id});
    if(requestCount!==51||owner?.resultRef!==retained.ownerResultRef||!redesign
      ||redesign.choiceBinding?.status!=='bound'||redesign.designRevision!==14
      ||redesign.authorResultRef!=='7d6ba7bfd9e52f836dd8998a79efbe54995e84a731268b84d74070497144deb9')
      throw Error('EXACT_REAL_SOURCE_BOUND_CHOICE_REQUIRED');
    await save('source-choice-design-continuation.json',{sourceOwnerResultRef:owner.resultRef,
      choiceBinding:redesign.choiceBinding,previousRequestsPreserved:requestCount,additionalDesignAndPreflightLimit:1,
      nativeActionsAuthorized:false,originalProductionResumed:false,strategyApprovalGranted:false});
    const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
    const designId=cycle.id+':purpose:v14';
    if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==designId)throw Error('PUBLIC_SOURCE_CHOICE_DESIGN_REQUIRED');
    await completeDesign({designId,designRevision:14,ownerResultRef:owner.resultRef});
  }else if(choiceOwner){
    const gate=await read(root+'/build/slice272-owner-choice-c12-LGOnAT/result.json');
    const retained=await read(out+'/result-48.json'),state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const old=state.work.find(w=>w.id===retained.ownerWorkId);
    if(requestCount!==48||gate.status!=='passed'||gate.source!==old?.resultRef||retained.ownerResultRef!==old.resultRef)
      throw Error('EXACT_SOURCE_CHOICE_REPAIR_REQUIRED');
    await save('source-choice-owner-continuation.json',{engineeringChange:'comparison-owner-source-choice-v1',
      sourceOwnerResultRef:old.resultRef,previousRequestsPreserved:requestCount,newDesignAuthorized:false,
      nativeActionsAuthorized:false,originalProductionResumed:false});
    const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
    const expected=old.id+':source-choice:v1';
    if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==expected)throw Error('PUBLIC_SOURCE_CHOICE_REPAIR_REQUIRED');
    const owner=await finish(expected),finalState=await run.inspect();
    const finalCycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    const redesign=await resolveRosterComparisonDesignRequestV1({state:finalState,cycle:finalCycle,readArtifact:run.readArtifact,authorWorkId:owner.id});
    await save('result-'+requestCount+'.json',{status:'source_choice_owner_returned',ownerWorkId:owner.id,
      ownerResultRef:owner.resultRef,draftOutcomeRef:owner.draftOutcomeRef,cycle:finalCycle,redesign,
      usages,experimentExecuted:false,newDesignExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_source_choice_boundary',out,requests:requestCount}));
  }else if(scopeOwner){
    const gate=await read(root+'/build/slice272-comparison-owner-return-c12-onmyXN/result.json');
    const retained=await read(out+'/result-46.json'),state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const review=state.work.find(w=>w.id===cycle.comparisonPreflightWorkId);
    if(requestCount!==46||gate.status!=='passed'||gate.sourceReview!==review?.resultRef
      ||retained.reviewResultRef!==review?.resultRef||cycle.comparisonPreflightAccepted)
      throw Error('EXACT_REJECTED_SCOPE_REVIEW_REQUIRED');
    await save('scope-owner-return-continuation.json',{engineeringChange:'scoped_preflight_returns_to_strategic_owner',
      sourceReviewResultRef:review.resultRef,previousRequestsPreserved:requestCount,newDesignAuthorized:false,
      nativeActionsAuthorized:false,originalProductionResumed:false});
    const scheduled=await progressRosterProductComparisonV1({run,state,draft:currentDraft,cycle,allowDecision:true});
    const expected=review.id+':strategic-scope:decision';
    if(scheduled.scheduled.length!==1||scheduled.scheduled[0]!==expected)throw Error('PUBLIC_OWNER_HANDOFF_REQUIRED');
    const owner=await finish(expected),finalState=await run.inspect();
    await save('result-'+requestCount+'.json',{status:'strategic_scope_owner_returned',ownerWorkId:owner.id,
      ownerResultRef:owner.resultRef,draftOutcomeRef:owner.draftOutcomeRef,sourceReviewResultRef:review.resultRef,
      cycle:await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact}),
      usages,experimentExecuted:false,newDesignExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_strategic_owner_boundary',out,requests:requestCount}));
  }else if(groundingReview){
    const gate=await read(root+'/build/slice272-mechanism-grounding-c12-PzbCOb/result.json');
    const retained=await read(out+'/result-44.json'),current=await run.inspect();
    const design=current.work.find(w=>w.id===cycleId+':purpose:v13');
    const old=current.work.find(w=>w.resultRef===retained.reviewResultRef);
    if(requestCount!==44||gate.status!=='passed'||gate.design!==design?.resultRef
      ||design?.resultRef!==retained.designResultRef||gate.review!==old?.resultRef)
      throw Error('EXACT_R13_GROUNDING_REVIEW_REQUIRED');
    const repair=await rosterComparisonPreflightContractRepairV1({work:old,readArtifact:run.readArtifact});
    if(repair?.engineeringChangeId!=='comparison-mechanism-grounding-v1')throw Error('EXACT_GROUNDING_CONTRACT_REPAIR_REQUIRED');
    await save('mechanism-grounding-review-continuation.json',{engineeringChange:repair.engineeringChangeId,
      proof:'build/slice272-mechanism-grounding-c12-PzbCOb/result.json',sourceDesignResultRef:design.resultRef,
      sourceReviewResultRef:old.resultRef,previousRequestsPreserved:requestCount,additionalReviewLimit:1,
      newDesignAuthorized:false,nativeActionsAuthorized:false,originalProductionResumed:false});
    const reviewId=old.id+':'+repair.recoverySuffix;
    await run.requestStrategicComparisonDesignReview({id:reviewId,cycleId,purposeWorkId:design.id,
      purposeResultRef:design.resultRef,designReviewRound:old.designReviewRound,contractRepair:repair});
    const review=await finish(reviewId),finalState=await run.inspect();
    const finalCycle=await assessRosterProductHypothesisCycleV1({state:finalState,draft:await run.currentDraft(),readArtifact:run.readArtifact});
    await save('result-'+requestCount+'.json',{status:finalCycle.comparisonPreflightAccepted?'preflight_accepted':'preflight_not_accepted',
      designResultRef:design.resultRef,reviewResultRef:review.resultRef,previousReviewResultRef:old.resultRef,
      cycle:finalCycle,usages,experimentExecuted:false,formalPlanAccepted:false,strategyImprovementProven:false});
    console.log(JSON.stringify({stage:'finished_at_same_design_review_boundary',out,requests:requestCount}));
  }else if(purposeDesign){
    const gate=await read(root+'/build/slice272-purpose-presentation-c12-7O6uKe/result.json');
    const retained=await read(out+'/result-40.json'),current=await run.inspect();
    const previous=current.work.find(w=>w.id===cycleId+':purpose:v12');
    const review=current.work.find(w=>w.id===previous?.id+':native-measurement-preflight');
    if(requestCount!==40||gate.status!=='passed'||gate.sourceDesign!==previous?.resultRef
      ||previous.resultRef!=='953fc56bfb2fc2801ae896c6020af0cc9e932a0df9e03d4d6337bbdf5ee24f55'
      ||review?.resultRef!==retained.reviewResultRef)throw Error('EXACT_PURPOSE_PROJECTION_PROOF_REQUIRED');
    await save('purpose-projection-design-continuation.json',{engineeringChange:'single_authored_purpose_and_native_unit_facts',
      proof:'build/slice272-purpose-presentation-c12-7O6uKe/result.json',previousRequestsPreserved:requestCount,
      previousApprovalInvalid:true,previousDesignResultRef:previous.resultRef,
      additionalDesignAndPreflightLimit:1,nativeActionsAuthorized:false,originalProductionResumed:false});
    const designId=cycleId+':purpose:v13';
    await run.requestStrategicComparisonDesign({id:designId,cycleId,teacherWorkId:teacher.id,designRevision:13,
      previousPurposeWorkId:previous.id,reviewWorkId:review.id});
    const queued=(await run.inspect()).work.find(w=>w.id===designId);
    if(!queued.inputs.currentDesignContractDiagnostic?.value?.errors?.some(e=>e.code==='comparison_single_representation_required')
      ||queued.inputs.comparisonCapabilities.value.purposeContractVersion!==2
      ||queued.inputs.comparisonCapabilities.value.nativeInterventions?.unitFacts?.find(u=>u.unitId==='player2-raptor')?.speedProfile?.multiModelInches!==5)
      throw Error('CURRENT_PURPOSE_AND_NATIVE_FACTS_NOT_DELIVERED');
    await completeDesign({designId,designRevision:13,ownerResultRef:retained.ownerResultRef});
  }else if(intentDesign){
    const gate=await read(root+'/build/slice272-decision-intent-c12-y7Mgk7/result.json');
    const retained=await read(out+'/result-35.json'),current=await run.inspect();
    const previous=current.work.find(w=>w.id===cycleId+':purpose:v11');
    const review=current.work.find(w=>w.id===previous?.id+':native-measurement-preflight');
    if(requestCount!==35||gate.status!=='passed'||gate.sourceDesign!==previous?.resultRef
      ||previous.resultRef!=='90cefb71bd0472356a77246d0e1956a67651fa4e4cfca2feb9e0941908a2e196'
      ||review?.resultRef!==retained.reviewResultRef)throw Error('EXACT_INTENT_REPAIR_PROOF_REQUIRED');
    await save('decision-intent-design-continuation.json',{engineeringChange:'single_semantic_intent_and_scoped_consequence',
      proof:'build/slice272-decision-intent-c12-y7Mgk7/result.json',previousRequestsPreserved:requestCount,
      previousApprovalInvalid:true,previousDesignResultRef:previous.resultRef,
      additionalDesignAndPreflightLimit:1,nativeActionsAuthorized:false,originalProductionResumed:false});
    const designId=cycleId+':purpose:v12';
    await run.requestStrategicComparisonDesign({id:designId,cycleId,teacherWorkId:teacher.id,designRevision:12,
      previousPurposeWorkId:previous.id,reviewWorkId:review.id});
    const queued=(await run.inspect()).work.find(w=>w.id===designId);
    if(!queued.inputs.currentDesignContractDiagnostic?.value?.errors?.some(e=>e.code==='comparison_decision_intent_required')
      ||queued.inputs.comparisonCapabilities.value.intentContractVersion!==1)
      throw Error('CURRENT_INTENT_DIAGNOSTIC_NOT_DELIVERED');
    await completeDesign({designId,designRevision:12,ownerResultRef:retained.ownerResultRef});
  }else if(interventionRevalidate){
    const gate=await read(root+'/build/slice272-product-intervention-source-c12-XirPmk/result.json');
    const current=await run.inspect(),designId=cycleId+':purpose:v11',work=current.work.find(w=>w.id===designId);
    if(requestCount!==33||gate.status!=='passed'||gate.originalPaidReplyAdmission?.status!=='matched'
      ||work?.status!=='needs_repair'||work.operationState?.pending
      ||work.operationState?.correction?.originalReplyRef!=='bf642ae5bb8f42ee29adda835ec94eadeb6027eb4aa0dc3202a4dc9ea0dcd8bd')
      throw Error('EXACT_PAID_INTERVENTION_REPLY_REQUIRED');
    await save('intervention-paid-revalidation.json',{designId,replyRef:work.operationState.correction.originalReplyRef,
      proof:'build/slice272-product-intervention-source-c12-XirPmk/result.json',previousRequestsPreserved:requestCount,
      originalReplyUnchanged:true,nativeActionsAuthorized:false,additionalDesignAndPreflightLimit:1});
    await run.revalidateRoleReply({workId:designId,
      reason:'Actual product facade now forwards the same Native intervention source to model and admission. Current source context is retained for review; exact unique actor ability names resolve without editing paid output. XirPmk proves original reply-33 after original-request reference decoding. One post-repair revalidation; old calls/errors/costs remain.'});
    await completeDesign({designId,designRevision:11,ownerResultRef:(await read(out+'/result-28.json')).ownerResultRef});
  }else if(process.argv.includes('--repair-preflight')){
    // Continue only a saved preflight rejection. This is not a new owner
    // decision, budget reset, old experiment replay or permission to execute.
    const revisionFlag=process.argv.indexOf('--repair-revision');
    const fromRevision=revisionFlag<0?7:Number(process.argv[revisionFlag+1]);
    if(![7,8].includes(fromRevision)&&!(interventionRepair&&fromRevision===10))throw Error('PROOF_REVIEW_WINDOW_ENDED');
    const current=await run.inspect(),old=current.work.find(w=>w.id===cycleId+':purpose:v'+fromRevision);
    const review=current.work.find(w=>w.id===old?.id+':native-measurement-preflight');
    const oldResult=await read(out+'/result-'+requestCount+'.json');
    if(!old?.resultRef||review?.status!=='evidence_ready'||oldResult.status!=='preflight_not_accepted'
      ||oldResult.designResultRef!==old.resultRef||oldResult.reviewResultRef!==review.resultRef)
      throw Error('EXACT_SAVED_PREFLIGHT_REJECTION_REQUIRED');
    if(interventionRepair){
      const gate=await read(root+'/build/slice272-intervention-domain-c12-C7VDKu/result.json');
      if(requestCount!==28||gate.status!=='passed'||gate.sourceDesign!==old.resultRef
        ||old.resultRef!=='4e1cee989f892e9ec3189cdc66fbf5186758d6dcceef25a21d926dd5dff3e4f7')
        throw Error('EXACT_INTERVENTION_REPAIR_PROOF_REQUIRED');
      await save('intervention-design-continuation.json',{engineeringChange:'source_addressed_intervention_and_native_process_coverage',
        proof:'build/slice272-intervention-domain-c12-C7VDKu/result.json',sourceDesignResultRef:old.resultRef,
        sourceReviewResultRef:review.resultRef,previousRequestsPreserved:requestCount,
        additionalDesignAndPreflightLimit:1,nativeActionsAuthorized:false,originalProductionResumed:false});
    }
    const designRevision=fromRevision+1,designId=cycleId+':purpose:v'+designRevision;
    await run.requestStrategicComparisonDesign({id:designId,cycleId,teacherWorkId:teacher.id,
      designRevision,previousPurposeWorkId:old.id,reviewWorkId:review.id});
    await completeDesign({designId,designRevision,ownerResultRef:oldResult.ownerResultRef});
  }else{
    const owner=await finish(ownerId),state=await run.inspect(),currentDraft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft:currentDraft,readArtifact:run.readArtifact});
    const redesign=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:run.readArtifact,authorWorkId:owner.id});
    if(populationDesign){
      const retained=await read(out+'/owner-result-23.json');
      if(owner.resultRef!==retained.resultRef||owner.resultRef!=='0afcbdd25f00075a47bf049983466f754b8863d42128c17ec2bc6e51db69c7bc'
        ||redesign?.designRevision!==10||redesign.purposeResultRef!=='413ce904fe7f158c9aff5369ea3247abda2c88311496759c8e8bbfd63958d43d')
        throw Error('EXACT_NATIVE_CAPABILITY_OWNER_HANDOFF_REQUIRED');
      await save('native-population-design-continuation.json',{ownerResultRef:owner.resultRef,
        engineeringChange:'actual_native_population_and_charge_candidate_constraint',
        actualProof:'build/slice272-native-population-proof-c12-JLBt8W/summary.json',
        sourceDesignResultRef:redesign.purposeResultRef,designRevision:10,
        previousReviewRoundsPreserved:[7,8,9],additionalDesignAndPreflightLimit:1,
        nativeActionsAuthorized:false,strategyApprovalGranted:false});
    }else await save('owner-result-'+requestCount+'.json',{workId:owner.id,resultRef:owner.resultRef,draftOutcomeRef:owner.draftOutcomeRef,
      result:await run.readArtifact(owner.resultRef),redesign,usages,formalPlanAccepted:false,strategyImprovementProven:false});
    if(process.argv.includes('--owner-only'))console.log(JSON.stringify({stage:'owner_returned_at_decision_boundary',
      out,resultRef:owner.resultRef,redesignRequested:Boolean(redesign),designExecuted:false,experimentExecuted:false}));
    else if(!redesign){const result=await run.readArtifact(owner.resultRef);console.log(JSON.stringify({
      stage:result.value?.comparisonDesignHandoff?'owner_redesign_not_consumed':'owner_returned_without_redesign',out,resultRef:owner.resultRef}));}
    else{
      const designId=cycle.id+':purpose:v'+redesign.designRevision;
      await run.requestStrategicComparisonDesign({id:designId,cycleId:cycle.id,teacherWorkId:cycle.teacherWorkId,
        designRevision:redesign.designRevision,previousPurposeWorkId:redesign.purposeWorkId,authorWorkId:owner.id});
      await completeDesign({designId,designRevision:redesign.designRevision,ownerResultRef:owner.resultRef});
    }
  }
}catch(error){await save('stopped-'+Date.now()+'.json',{code:error.code??error.message,detail:error.detail??null,
  usages,originalRecordsPreserved:true,automaticRetry:false});console.log(JSON.stringify({stage:'stopped',out,code:error.code??error.message,detail:error.detail??null}));process.exitCode=1;}
finally{
  await product?.closeDecisionWorkflows?.();await adapter?.close?.();
  if(await fs.readFile(source+'/workflow.json','utf8')!==sourceBytes||await fs.readFile(returnedProof+'/workflow/workflow.json','utf8')!==proofBytes
    ||await fs.readFile(previousProof+'/workflow/workflow.json','utf8')!==oldProofBytes)throw Error('ORIGINAL_CHECKPOINT_CHANGED');
}
