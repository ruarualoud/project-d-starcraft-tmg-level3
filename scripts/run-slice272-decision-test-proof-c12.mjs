// Real design + independent preflight, using production scheduler/read-role,
// source projector and preflight factory. Original A/B are read-only; no Native,
// army/Plan mutation, global recovery or game is permitted by this proof runner.
import fs from 'node:fs/promises';import path from 'node:path';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
import {createRosterComparisonPreflightWorkV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterComparisonPurposeFromProposalV1,rosterComparisonDecisionContractV1,
  assessRosterComparisonDecisionPreflightV1,rosterComparisonArmyBaselineCheckedV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1,projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {priceStarcraftTmgDeepSeekCurrentUsageV2} from '../packages/secure-provider-runtime/provider-pricing-v2.mjs';
import {rosterToolCapabilityCatalogueV1,resolveRosterToolDescriptorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {createRosterWorkflowProviderBoundaryV1} from '../packages/roster-planning-workspace/roster-workflow-provider-boundary-v1.mjs';
import {rosterComparisonDesignReturnFromResultV1} from '../packages/roster-strategist/roster-comparison-design-return-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const source=createRosterDecisionWorkflowStoreV1({directory:base}),saved=await source.load();
const originalBytes=await fs.readFile(path.join(base,'workflow.json'),'utf8');
const purposeWork=saved.work.findLast(w=>w.strategyComparisonDesignCycleId&&w.resultRef);
const priorReview=saved.work.findLast(w=>w.strategyComparisonDesignReviewCycleId===purposeWork.strategyComparisonDesignCycleId&&w.comparisonPurposeResultRef===purposeWork.resultRef);
const previousRequest=await source.get(priorReview.operationState.calls.at(-1).requestRef);
const descriptor=await resolveRosterToolDescriptorV1({descriptor:previousRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.tools.value,
  state:saved,readArtifact:source.get});
const resumeIndex=process.argv.indexOf('--resume');
const afterFixIndex=process.argv.indexOf('--after-design-return-fix');
const priorProof=afterFixIndex<0?null:path.resolve(process.argv[afterFixIndex+1]);
if(priorProof&&resumeIndex>=0)throw Error('NEW_CONTRACT_PROOF_CANNOT_RESUME_UNKNOWN_PENDING');
let priorProofStore,priorProofBytes,priorProofState,priorDesign,priorReviewResult;
if(priorProof){
  if(priorProof!==path.join(root,'build/slice272-decision-test-proof-c12-HKuUk3'))throw Error('EXACT_SOURCE_PROOF_REQUIRED');
  priorProofStore=createRosterDecisionWorkflowStoreV1({directory:path.join(priorProof,'workflow')});
  priorProofBytes=await fs.readFile(path.join(priorProof,'workflow/workflow.json'),'utf8');priorProofState=JSON.parse(priorProofBytes);
  const stopped=priorProofState.work.find(w=>w.id==='decision-test-proof:design:r3');
  if(stopped?.failure?.code!=='ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE'||!stopped.operationState?.pending
    ||(await fs.readdir(priorProof)).filter(name=>/^request-\d+\.json$/u.test(name)).length!==15)
    throw Error('EXACT_POST_FIX_FAILURE_REQUIRED');
  priorDesign=priorProofState.work.find(w=>w.id==='decision-test-proof:design:r2');
  priorReviewResult=priorProofState.work.find(w=>w.id===priorDesign.id+':preflight');
  if(!priorDesign.resultRef||!priorReviewResult.resultRef)throw Error('ACTUAL_PRIOR_DESIGN_REQUIRED');
}
const revisionIndex=process.argv.indexOf('--revision'),designRevision=revisionIndex<0?1:Number(process.argv[revisionIndex+1]);
if(!Number.isSafeInteger(designRevision)||designRevision<1||designRevision>(priorProof?4:3)
  ||priorProof&&designRevision!==4||designRevision>1&&resumeIndex<0&&!priorProof)
  throw Error('PROOF_EXPLICIT_BOUNDED_DESIGN_REVISION_REQUIRED');
const output=resumeIndex<0?await fs.mkdtemp(path.join(root,'build/slice272-decision-test-proof-c12-')):path.resolve(process.argv[resumeIndex+1]);
if(!output.startsWith(path.join(root,'build/slice272-decision-test-proof-c12-')))throw Error('EXACT_PROOF_DIRECTORY_REQUIRED');
const isolated=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const store={...isolated,get:async ref=>{try{return await isolated.get(ref);}catch(error){if(error.code!=='ENOENT')throw error;}
  if(priorProofStore){try{return await priorProofStore.get(ref);}catch(error){if(error.code!=='ENOENT')throw error;}}
  return source.get(ref);}};
// A new explicit read-only proof, not a resumed/reset A/B. Original evidence
// numbers and draft are unchanged; there are no inherited executing jobs.
if(resumeIndex<0)await store.save({schema:saved.schema,scope:saved.scope,draftRef:saved.draftRef,draftRevision:saved.draftRevision,
  evidence:priorProofState?.evidence??saved.evidence,work:[],reads:[],events:[]});
else if((await store.load()).work.some(w=>w.operationState?.pending||w.status==='running'))throw Error('PENDING_PROOF_CANNOT_REPLAY');
const scopeRecord={sourceRun:base,sourceDraftRef:saved.draftRef,sourcePurposeRef:purposeWork.resultRef,
  designRevision,
  purpose:'Real experiment-design usefulness proof; not final roster/Plan production',
  sameProductionReadRoleAndScheduler:true,originalRunModified:false,nativeCalls:0,gameCalls:0,
  formalPlanAccepted:false,automaticRetry:false};
if(priorProof)scopeRecord.postFixContinuation={sourceProof:priorProof,priorDesignRevisions:3,newDesignRevision:4,
  priorRequests:15,knownReplies:14,unreconciledRequestRef:priorProofState.work.find(w=>w.id==='decision-test-proof:design:r3').operationState.pending.requestRef,
  originalPendingUnchanged:true,unknownFeePreserved:true,engineeringChanges:['typed_design_return_v1','shared_product_provider_boundary'],
  authorization:'standing_user_permission_one_additional_attempt_after_concrete_fix',additionalDesignLimit:1};
if(resumeIndex<0)await fs.writeFile(path.join(output,'scope.json'),JSON.stringify(scopeRecord,null,2),{flag:'wx'});
else if(JSON.parse(await fs.readFile(path.join(output,'scope.json'),'utf8')).sourceDraftRef!==saved.draftRef)throw Error('PROOF_SOURCE_DRAFT_CHANGED');
console.log(JSON.stringify({stage:'started',output}));
let adapter,flow,requestIndex=0,stop=false;const usages=[];
let eventIndex=(await fs.readdir(output)).filter(name=>/^provider-event-\d+\.json$/u.test(name)).length;
if(resumeIndex>=0){
  requestIndex=(await fs.readdir(output)).filter(name=>/^request-\d+\.json$/u.test(name)).length;
  for(let i=1;i<=requestIndex;i++){
    const prior=JSON.parse(await fs.readFile(path.join(output,`reply-${i}.json`),'utf8'));
    const startedAt=(await fs.stat(path.join(output,`request-${i}.json`))).mtime.toISOString();
    usages.push({number:i,usage:prior.receipt.usage,latencyMs:prior.receipt.latencyMs,
      price:priceStarcraftTmgDeepSeekCurrentUsageV2({providerId:'deepseek-openai-compatible-direct',requestedModel:'deepseek-flash',
        reportedModel:prior.receipt.modelVersion,startedAt,usage:prior.receipt.usage}),pricingTimeSource:'saved_request_file_mtime'});
  }
}
process.on('SIGTERM',()=>{stop=true;});
const save=(name,value)=>fs.writeFile(path.join(output,name),JSON.stringify(value,null,2),{flag:'wx'});
try{
  adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  const provider=await createRosterWorkflowProviderBoundaryV1({factory:adapter.factory,
    sessionId:path.basename(output),runKind:'teach-framework',planHash:saved.scope.plan,
    onEvent:async event=>{
      const artifactRef=await store.put(event);
      await save(`provider-event-${++eventIndex}.json`,{type:event.type,artifactRef,at:event.at??null,
        requestId:event.dispatch?.requestId??event.dispatchRequestId??null,
        roundKind:event.roundKind??null,roundIndex:event.roundIndex??null});
    }});
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(output),deliberation:provider,
    onRequest:async request=>{
      const number=++requestIndex,encoding=encodeRosterProviderInputV1(request,'same_request_evidence_v1');
      await save(`request-${number}.json`,{request,providerInstructions:projectRosterProviderInstructionsV1({request,runKind:'teach-framework'}),
        encodedProviderInput:encoding.input,isExactPromptContent:true});
      console.log(JSON.stringify({stage:'dispatching',number,role:request.role??request.roundKind,inputCharacters:encoding.afterCharacters}));
    },onReply:async reply=>{
      await save(`reply-${requestIndex}.json`,{output:reply.output,receipt:reply.receipt,
        ...(reply.providerFailure?{providerFailure:reply.providerFailure,dispatchOutcome:reply.dispatchOutcome,failureCode:reply.failureCode}:{})});
      let price;try{price=priceStarcraftTmgDeepSeekCurrentUsageV2({providerId:'deepseek-openai-compatible-direct',
        requestedModel:'deepseek-flash',reportedModel:reply.receipt.modelVersion,
        startedAt:(await fs.stat(path.join(output,`request-${requestIndex}.json`))).mtime.toISOString(),usage:reply.receipt.usage});}
      catch(error){price={unpriced:true,reason:error.message};}
      usages.push({number:requestIndex,usage:reply.receipt.usage,latencyMs:reply.receipt.latencyMs,price});
      console.log(JSON.stringify({stage:'returned',...usages.at(-1)}));
    }});
  flow=await createRosterDecisionWorkflowV1({store,execute:async(assignment,control)=>{
    if(!['roster_workflow_local_teach','roster_workflow_final_review'].includes(assignment.role))throw Error('PROOF_ROLE_NOT_ALLOWED');
    const current=await store.load();
    const sourceInputs=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:current,readArtifact:store.get});
    return executor({...assignment,inputs:{...assignment.inputs,...sourceInputs}},control);
  }});
  const id='decision-test-proof:design'+(designRevision>1?':r'+designRevision:''),cycleId='decision-test-proof';
  const inputs=structuredClone(purposeWork.inputs);
  for(const key of ['participantDesignDiagnostic','previousDesign','designCorrectionOwnership','designFeedback','authorRedesignRequest','redesignContract','contractRepair'])delete inputs[key];
  inputs.comparisonCapabilities={source:'literal',value:rosterToolCapabilityCatalogueV1(descriptor)};
  if(designRevision>1&&!priorProof){
    const previousId='decision-test-proof:design'+(designRevision>2?':r'+(designRevision-1):'');
    const snapshot=await flow.inspectReadOnly(),priorDesign=snapshot.work.find(w=>w.id===previousId),prior=snapshot.work.find(w=>w.id===previousId+':preflight');
    if(!prior?.resultRef||prior.status!=='evidence_ready'||!priorDesign?.resultRef)throw Error('PREVIOUS_DESIGN_AND_REVIEW_REQUIRED');
    if(!snapshot.evidence.some(e=>e.id==='role:'+prior.id)){
      const value=await store.get(prior.resultRef);
      await flow.dispatch({type:'publish_evidence',id:'role:'+prior.id,title:'Original independent preflight: '+prior.id,
        kind:value.kind,bindings:prior.bindings,conditions:value.conditions,value:value.value});
    }
    inputs.previousDesign={source:'evidence',id:'role:'+previousId,pointer:'',scopeUsage:'historical_reference'};
    inputs.designFeedback={source:'evidence',id:'role:'+prior.id,pointer:''};
    inputs.designContractFeedback={source:'literal',value:{previousDesignRef:priorDesign.resultRef,previousReviewRef:prior.resultRef,
      instruction:'Revise the same decision-relevant design through the current v2 contract; retain earlier sources, not earlier unsupported conclusions. The prior review is fallible: it credited action_specific_threat with charge-roll success even though its actual scope excludes that. It also accepted overlapping result wording and an unexplained mixed damage/models threshold. Read the original Teach/current Plan and exact capability scope. Author ONE bounded interaction, an executable primary measurement and justified consequence; if narrowing or changing this experiment, explain how it still informs an actual roster/Plan choice. Do not handwrite observations or use a missing capability under a different name. Known method requirements are not unknown game facts. Extra endpoints are not independent success criteria. No full match, roster/Plan mutation or Native action is authorized by this design task.'}};
    if(designRevision===3)inputs.sourceReviewCorrection={source:'literal',value:{
      previousReviewNotTrusted:true,measurementCatalogueResolvedFromOriginal:true,
      instruction:'The second preflight was false-positive: scenario constructs geometry and cannot measure IMPACT casualties; current probability offers cover single ranged/melee attacks, not IMPACT or charge success. Its higher/boolean rule also preferred MORE losses while prose claimed fewer. Assuming both charges already succeeded removes the speed-to-charge-success mechanism, so that experiment cannot answer the proposed benefit. Inspect original Teach to choose a meaningful supported comparison, or explicitly explain the indispensable missing capability. Do not disguise the same unsupported mechanism as a returned scalar. Use one exact observable/unit/type from the complete actual capability catalogue. The full underlying tool descriptor, not merely its display directory, is now supplied; old replies and invalid comparisons remain historical, not results.'}};
  }
  if(priorProof){
    for(const work of [priorDesign,priorReviewResult]){
      if(!(await flow.inspectReadOnly()).evidence.some(e=>e.id==='role:'+work.id)){
        const result=await store.get(work.resultRef);
        await flow.dispatch({type:'publish_evidence',id:'role:'+work.id,title:'Historical proof: '+work.id,
          kind:result.kind,bindings:work.bindings,conditions:result.conditions,value:result.value});
      }
    }
    inputs.previousDesign={source:'evidence',id:'role:'+priorDesign.id,pointer:'',scopeUsage:'historical_reference'};
    inputs.designFeedback={source:'evidence',id:'role:'+priorReviewResult.id,pointer:'',scopeUsage:'historical_reference'};
    inputs.sourceReviewCorrection={source:'literal',value:{previousReviewNotTrusted:true,
      instruction:'The saved r2 preflight was false-positive. scenario does not measure IMPACT casualties; the selected higher/boolean rule preferred more loss although the rationale said less. Fixing both charges as already successful removes the speed-to-success mechanism. Preserve the actual Teach choice and inspect the exact current measurement scope. The current contract now allows an honest comparisonDesignReturn when no meaningful supported experiment can be designed; do not invent an endpoint or change to an irrelevant comparison. Missing measurements are not zero, and the return proves no strategic outcome. The subsequent r3 failed response was not saved; no claim about its contents is permitted.'}};
  }
  // Retain real original Teach/frozen sources; current production contract, not
  // a tailored tactical hint or old repair transcript, supplies design duties.
  if(!(await flow.inspectReadOnly()).work.some(w=>w.id===id))await flow.dispatch({type:'enqueue',work:[{id,role:'roster_workflow_local_teach',bindings:purposeWork.bindings,
    strategyComparisonDesignCycleId:cycleId,designRevision,participantContractVersion:3,inputs}]});
  async function finishRole(workId){
    for(let quantum=0;quantum<6&&!stop;quantum++){
      const current=await flow.inspectReadOnly(),work=current.work.find(w=>w.id===workId);
      if(work.status==='evidence_ready')return work;
      if(work.status==='needs_repair')throw Object.assign(Error('PROOF_ROLE_STOPPED'),{detail:{workId,failure:work.failure}});
      if(work.status==='needs_model_choice')await flow.dispatch({type:'continue_work',workId});
      await flow.dispatch({type:'run_ready',concurrency:1,workIds:[workId]});
    }
    const current=await flow.inspectReadOnly(),work=current.work.find(w=>w.id===workId);
    if(work.status==='evidence_ready')return work;
    throw Object.assign(Error('PROOF_OPERATION_BOUNDARY'),{detail:{workId,status:work.status,stopRequested:stop,checkpointPreserved:true}});
  }
  const design=await finishRole(id),purpose=rosterComparisonPurposeFromProposalV1(await store.get(design.resultRef));
  if(!(await flow.inspectReadOnly()).evidence.some(e=>e.id==='role:'+id)){
    const result=await store.get(design.resultRef);
    await flow.dispatch({type:'publish_evidence',id:'role:'+id,title:`${design.role}: ${id}`,
      kind:result.kind,bindings:design.bindings,conditions:result.conditions,value:result.value});
  }
  const designFile=designRevision===1?'design.json':`design-r${designRevision}.json`;
  try{await fs.access(path.join(output,designFile));}catch{await save(designFile,{purpose,resultRef:design.resultRef});}
  const returned=rosterComparisonDesignReturnFromResultV1(await store.get(design.resultRef));
  if(returned){
    await save('result.json',{status:'design_returned_to_strategic_owner',designReturn:returned,designResultRef:design.resultRef,
      experimentExecuted:false,strategyImprovementProven:false,usages,...scopeRecord});
    console.log(JSON.stringify({stage:'finished',output,status:'design_returned_to_strategic_owner',requests:requestIndex}));
  }else{
  const contract=rosterComparisonDecisionContractV1({purpose,designResultRef:design.resultRef});
  if(!contract)throw Error('PROOF_DESIGN_CONTRACT_MISSING');
  const current=await flow.inspectReadOnly();
  const review=createRosterComparisonPreflightWorkV1({current,id:id+':preflight',cycleId,purposeWorkId:id,
    purposeResultRef:design.resultRef,toolDescriptor:descriptor,decisionContract:contract,designReviewRound:designRevision});
  if(!(await flow.inspectReadOnly()).work.some(w=>w.id===review.id))await flow.dispatch({type:'enqueue',work:[review]});
  const completedReview=await finishRole(review.id),reviewResult=await store.get(completedReview.resultRef);
  const decisionGate=await assessRosterComparisonDecisionPreflightV1({state:await flow.inspectReadOnly(),work:design,
    preflight:completedReview,readArtifact:store.get});
  const baseline=await rosterComparisonArmyBaselineCheckedV1({work:completedReview,checks:reviewResult.value.checks,
    readArtifact:store.get,armyHash:saved.scope.army});
  await save(resumeIndex<0?'result.json':`result-revision${designRevision}-${requestIndex}.json`,{status:decisionGate.status==='accepted'&&baseline?'design_preflight_accepted':'design_requires_revision',
    decisionGate,armyBaselineChecked:baseline,review:reviewResult,usages,...scopeRecord});
  console.log(JSON.stringify({stage:'finished',output,status:decisionGate.status,baseline,requests:requestIndex}));
  }
}catch(error){
  await save(resumeIndex<0?'result.json':`result-revision${designRevision}-${requestIndex}.json`,{status:'incomplete',error:{code:error.code??error.message,detail:error.detail??null},usages,...scopeRecord});
  console.log(JSON.stringify({stage:'stopped',output,error:error.code??error.message,detail:error.detail??null}));process.exitCode=1;
}finally{
  await adapter?.close();
  if(await fs.readFile(path.join(base,'workflow.json'),'utf8')!==originalBytes)throw Error('SOURCE_WORKFLOW_CHANGED_DURING_READ_ONLY_PROOF');
  if(priorProof&&await fs.readFile(path.join(priorProof,'workflow/workflow.json'),'utf8')!==priorProofBytes)throw Error('PRIOR_PROOF_CHANGED');
}
