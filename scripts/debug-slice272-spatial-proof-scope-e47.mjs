// D's actual ambiguous multi-unit/two-marker request, through product Run.
// Injected author parameters are not a fresh strategy or a Native experiment.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();
const out=await fs.mkdtemp(root+'/build/slice272-spatial-proof-scope-e47-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
let state=copy(original),stop=false,mode='capture';const requests=[];
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get,put:async value=>{
  const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
  if(process.argv.includes('--verify-saved-handoff')){
    const saved=root+'/build/slice272-spatial-proof-scope-e47-9a7Xf7';
    const request=JSON.parse(await fs.readFile(saved+'/method-request.json','utf8'));
    const result=JSON.parse(await fs.readFile(saved+'/author-result.json','utf8'));
    const decision=result.value.decisions[0],question=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question.value;
    assert.equal(request.roleCommunication.workId,'engineering-e47:handoff-author:investigation');
    assert.deepEqual(question.authorization.proofContract,decision.nextInvestigation.proofContract);
    assert.ok(question.parentObligations.necessaryQuestions.includes(decision.dataQuestions[0].question));
    assert.equal(question.parentObligations.resolvedByLocalAnswer,false);
    assert.deepEqual(question.necessaryQuestions,[decision.nextInvestigation.expectedNewObservation]);
    report.checks.push('仅核尚未通过的保存交接尾：原必要问题在parentObligations保持未解，局部观察没有替代父问题；scope逐值一致。不重放作者/Native/前缀');
    report.status='passed_saved_handoff';
  }else{
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('No rule/Builder/production mutation allowed');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const deliberate=async request=>{
    assert.equal(mode,'handoff_author');report.injectedCalls++;
    const decision=JSON.parse(await fs.readFile(root+'/build/slice272-spatial-proof-scope-e47-AtNEtv/selected-inquiry.json','utf8'));
    const output={action:'finish',publicReason:'INJECTED single-leg authorization; the aggregate parent stays necessary',
      reads:[],catalogueQueries:[],decisions:[decision]};
    return {output,receipt:{sessionId:request.sessionId,roundKind:request.roundKind,roundIndex:request.roundIndex,
      contextHash:request.contextHash,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,injectedEngineeringFixture:true}};
  };
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,laboratory,
    sessionId:'e47-spatial-proof-injection',builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate},shouldStopReadQuery:()=>stop,
    onRequest:request=>{requests.push(copy(request));if(mode!=='handoff_author')stop=true;}});
  let run=await make();
  if(process.argv.includes('--handoff')){
    const id='engineering-e47:handoff-author';mode='handoff_author';
    const selected=JSON.parse(await fs.readFile(root+'/build/slice272-spatial-proof-scope-e47-AtNEtv/selected-inquiry.json','utf8'));
    await run.requestDecision({id,question:'Choose one precisely bounded observation for the original gunline requirement. Independent legs do not close its joint claim.',
      inputs:{originalRequirement:{source:'literal',value:selected.dataQuestions[0].question}}});
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
    const author=state.work.find(w=>w.id===id);
    await fs.writeFile(out+'/author-step.json',JSON.stringify(author,null,2)+'\n');
    assert.equal(author.status,'evidence_ready');
    const result=await get(author.resultRef);await fs.writeFile(out+'/author-result.json',JSON.stringify(result,null,2)+'\n');
    assert.deepEqual(result.value.decisions[0].nextInvestigation.proofContract,selected.nextInvestigation.proofContract);
    assert.equal(result.value.decisions[0].dataQuestions[0].classification,'necessary_fact');
    const methodId=id+':investigation';assert.ok(state.work.some(w=>w.id===methodId));
    mode='capture_method';run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:methodId});
    const request=requests.at(-1);await fs.writeFile(out+'/method-request.json',JSON.stringify(request)+'\n');
    assert.equal(request.roleCommunication.workId,methodId);
    const question=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question.value;
    assert.deepEqual(question.authorization.proofContract,selected.nextInvestigation.proofContract);
    assert.ok(question.parentObligations.necessaryQuestions.includes(selected.dataQuestions[0].question));
    assert.equal(question.parentObligations.resolvedByLocalAnswer,false);
    assert.deepEqual(question.necessaryQuestions,[selected.nextInvestigation.expectedNewObservation]);
    assert.equal(state.draftRef,original.draftRef);assert.equal(report.injectedCalls,1);assert.equal(report.nativeCalls,0);
    report.checks.push('同Product作者参数→investigate保存→原调度派事实角色→冷恢复实际下一请求，原必要问题与单位/目标/关系/时间逐值保持');
    report.status='passed_handoff';
  }else{
  const old=state.work.findLast(w=>w.failure?.code==='ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED');
  assert.ok(old&&old.role==='roster_workflow_strategy_decision');
  const id='engineering-e47:author';
  await run.enqueue([{id,role:old.role,bindings:copy(old.bindings),draftRevision:old.draftRevision,inputs:copy(old.inputs)}]);
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const request=requests[0];assert.equal(request.roleCommunication.workId,id);
  await fs.writeFile(out+'/request.json',JSON.stringify(request)+'\n');
  const format=request.strategyRepairState?.originalResponseFormat??request.responseFormat;
  const next=format.schema.properties.decisions.items.properties.nextInvestigation.anyOf[0];
  const proof=next.properties.proofContract;
  assert.ok(proof.properties.obligations.items.properties.spatialScope,
    'Product inquiry contract cannot distinguish one unit/two separate targets from a joint gunline control claim');
  assert.deepEqual(proof.properties.version.enum,[2]);
  const caps=request.promptNodes.find(n=>n.kind==='investigation_capability_contract');
  assert.equal(caps.spatialScopeVersion,1);
  const {rosterInvestigationCapabilityErrorV1}=await import('../packages/roster-strategist/roster-tool-proof-scope-v1.mjs');
  const {rosterDecisionInvestigationErrorV1}=await import('../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs');
  const originalQuestion=old.inputs.investigationFrontier?.value?.unresolvedQuestions?.[0]
    ??'整队 Marine 是否能在第2轮前到达并同时守住标记1和3并形成控制？';
  const obligation={questionNumber:1,planClaimPath:'/plan/deploymentConcept/objectiveControlText',
    observation:'current_action_arrival',proofRequirement:'conditional_witness',conditions:['Fixed current snapshot; no opponent interference'],
    roundScope:{kind:'current_state',throughRound:null},ifSupported:'Retain only the measured leg as conditional evidence; the whole-gunline predicate remains open.',
    ifRefuted:'Reconsider the claimed current leg; no global no-route inference.',
    spatialScope:{unitIds:['player1-marine-1','player1-marine-2'],markerIds:['mission-marker-1','mission-marker-3'],relation:'joint_state'}};
  const decision={disposition:'investigate',publicReason:'INJECTED scope check',evidenceNumbers:[],alternatives:[],
    mutation:null,strategicChanges:[],workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,
    dataQuestions:[{question:originalQuestion,classification:'necessary_fact',publicReason:'Original parent preserved',evidenceNumbers:[]}],
    nextInvestigation:{questionNumbers:[1],decisionToEnable:'Determine a scoped observation without approving the whole gunline claim',
      whyExistingEvidenceInsufficient:'Independent legs are not a joint witness',expectedNewObservation:'One explicitly scoped current leg only',
      stopWhen:'Return witness or bounded unknown, retaining the original parent question',candidateQuery:null,
      proofContract:{version:2,obligations:[obligation]}}};
  assert.equal(rosterDecisionInvestigationErrorV1(decision,{requiredProofContractVersion:2}),null);
  assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract:caps}).code,'investigation_capability_unsupported');
  report.checks.push('同Product新作者收到具名对象/目标/关系合同；当前单单位工具不接受联合全队结论');
  obligation.spatialScope={unitIds:['player1-marine-1'],markerIds:['mission-marker-1'],relation:'single_unit_single_target'};
  assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract:caps}),null);
  obligation.roundScope={kind:'bounded_rounds',throughRound:2};
  assert.ok(rosterInvestigationCapabilityErrorV1({decision,contract:caps}),'Current action cannot prove future arrival');
  obligation.observation='arrival_round';assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract:caps}),null);
  const malformed=copy(decision);malformed.nextInvestigation.proofContract.obligations[0].spatialScope.unitIds.push('player1-marine-2');
  assert.equal(rosterDecisionInvestigationErrorV1(malformed,{requiredProofContractVersion:2}).code,'investigation_spatial_scope_invalid');
  report.checks.push('单单位单目标与未来时序分别匹配正确工具，伪单体/时间错配拒绝');
  // The author transport gate above does not execute an inquiry. Save the exact
  // selected contract separately for next product handoff; no fake Native result.
  await fs.writeFile(out+'/selected-inquiry.json',JSON.stringify(decision,null,2)+'\n');
  const current=await run.inspect();run=await make();const recovered=await run.inspect();
  assert.deepEqual(recovered.work.find(w=>w.id===id).inputs,current.work.find(w=>w.id===id).inputs);
  assert.equal(state.draftRef,original.draftRef);assert.equal(report.nativeCalls,0);
  for(const w of original.work)assert.deepEqual(state.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  report.checks.push('原D/原稿/费用不变；冷读取作者任务身份保持。实际调查回交仍待后续工程段，不称完整闭环');
  report.status='passed_input_and_scope';
  }
  }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
