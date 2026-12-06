// Same concrete A closure defect, now at the core scheduling/persistence seam.
// Injected author/review messages are NOT production approvals or Native facts.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowNonRevisionOutcomeV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
import {rosterComparisonClosureContractV1,projectRosterComparisonClosureHandoffV1,
  resolveRosterComparisonClosureRequestV1,ROSTER_COMPARISON_CLOSURE_OBLIGATIONS_V1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
import {compileRosterComparisonPremisesV1} from '../packages/roster-strategist/roster-comparison-premises-v1.mjs';
import {queryRosterDeferredHypothesesV1} from '../packages/roster-strategist/roster-deferred-hypothesis-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),copy=structuredClone;
const memory=new Map(),cache=new Map();
const get=async ref=>{if(memory.has(ref))return copy(memory.get(ref));if(!cache.has(ref))cache.set(ref,JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')));return copy(cache.get(ref));};
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,injectedAuthorAndReview:true,productionApprovalProven:false,completedModes:[]};
try{
  const baseline=copy(original),author=baseline.work.find(w=>w.resultRef==='5f929a2ea699597abbba73a6b728fe33c9b897089d0eb781c0cdf4c959204fce');
  const result=await get(author.resultRef),call=author.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef);
  const request=await get(call.requestRef),assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const contract=rosterComparisonClosureContractV1(assignment),decision=result.value.decisions[0];
  const old=decision.comparisonClosureRequest;
  decision.comparisonClosureRequest={...old,kind:'defer_unresolved',whyDeferred:old.whyNoFurtherEvidenceNeeded,
    followupObservation:{scenario:'原前压区域，实际对手已经进场，保留双方单位和资源条件',metric:'控制Supply与伤亡',
      contrastingResults:'能保持控制或因损失失控分别记录；条件不匹配则未定',decisionRelevance:'决定争点站位而非证明普适前压'}};
  delete decision.comparisonClosureRequest.whyNoFurtherEvidenceNeeded;
  request.promptNodes=request.promptNodes.map(n=>n.kind==='comparison_closure_contract'?contract:n);
  call.requestRef=await put(request);call.replyRef=await put({fixture:true,output:decision});
  result.value.originalReplyRef=call.replyRef;
  result.value.comparisonClosureHandoff=projectRosterComparisonClosureHandoffV1({contract,decision,replyRef:call.replyRef});
  assert(result.value.comparisonClosureHandoff);
  author.resultRef=await put(result);author.draftOutcomeRef=await put(createRosterWorkflowNonRevisionOutcomeV1(decision));
  const handoff=result.value.comparisonClosureHandoff;
  const cycle={id:handoff.cycleId,comparisonPurposeWorkId:handoff.purposeWorkId,comparisonPurposeResultRef:handoff.purposeResultRef,
    comparisonExperimentId:handoff.purposeWorkId+':study'};
  const resolved=await resolveRosterComparisonClosureRequestV1({state:baseline,cycle,readArtifact:get,authorWorkId:author.id});
  assert(resolved,'New author request must resolve through actual saved request/outcome binding');
  const review=baseline.work.find(w=>w.id===resolved.reviewId);assert(review);
  review.comparisonClosureResultRef=author.resultRef;
  const premise=await compileRosterComparisonPremisesV1({state:baseline,request:resolved,readArtifact:get});
  assert.equal(premise.provisionalDecision,true);
  review.resultRef=await put({kind:'proposal',value:{checks:ROSTER_COMPARISON_CLOSURE_OBLIGATIONS_V1.map(o=>({checkId:o.checkId,
    verdict:'supported',publicReason:'INJECTED review only, not a real model approval',requiredData:[],requiredDecisions:[],
    evidenceRefs:decision.evidenceRefs,conditions:['test fixture']})),premiseAudit:{version:1,
    rows:premise.premises.map(p=>({premiseId:p.premiseId,verdict:'supported',publicReason:'INJECTED consistent provisional statement',
      evidenceNumbers:decision.evidenceNumbers,numericAssertions:[]})),
    tradeoff:{verdict:'supported',retainedComponentQuotes:[old.selectedOption],foregoneBenefitQuotes:[old.declinedAlternative],publicReason:'INJECTED test only'}}}});
  const command={type:'close_optional_comparison',cycleId:cycle.id,authorWorkId:author.id,reviewId:review.id};
  for(const mode of ['missing_review','asset_write_failure','checkpoint_failure','success']){
    report.currentMode=mode;
    let durable=copy(baseline),writes=0;
    if(mode==='missing_review')durable.work.find(w=>w.id===review.id).status='ready';
    const store={load:async()=>copy(durable),get,put:async value=>{
      if(mode==='asset_write_failure'&&value?.schema==='roster_deferred_hypothesis_v1')throw Error('INJECTED_ASSET_WRITE_FAILURE');return put(value);},
      save:async value=>{if(mode==='checkpoint_failure')throw Error('INJECTED_CHECKPOINT_FAILURE');durable=copy(value);writes++;}};
    const before=copy(durable),workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No model/tool execution')});
    // inspect adds read-access/validity projections; compare the same API view,
    // while independently asserting that the raw durable checkpoint is intact.
    const beforeView=await workflow.inspect();
    if(mode!=='success'){
      await assert.rejects(workflow.dispatch(command),mode==='missing_review'?/ROSTER_COMPARISON_CLOSURE_NOT_REVIEWED/:/INJECTED_/);
      assert.equal(hash(durable),hash(before),'Durable state changed after failed closure');
      assert.equal(hash(await workflow.inspect()),hash(beforeView),'Observer state changed after failed closure');
    }else{
      const closed=await workflow.dispatch(command);assert.equal(closed.knowledgeStatus,'unresolved');assert.equal(writes,1);
      const cold=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No model/tool execution')});
      const restored=await cold.inspect();const assets=await queryRosterDeferredHypothesesV1({state:restored,store});
      assert.equal(assets.entries.length,1);assert.equal(assets.entries[0].record.knowledgeStatus,'unresolved');
      assert.equal(restored.work.find(w=>w.id===cycle.comparisonExperimentId).comparisonClosure.deferredHypothesisRef,assets.entries[0].artifactRef);
      assert.equal(restored.draftRef,original.draftRef);assert.equal(restored.acceptanceGranted,false);
      assert.equal(assets.entries[0].record.conclusion,null);report.coldRecoveryPreservesUnknown=true;
    }
    report.completedModes.push(mode);console.log(JSON.stringify({phase:mode,passed:true}));
  }
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-deferred-persistence-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
