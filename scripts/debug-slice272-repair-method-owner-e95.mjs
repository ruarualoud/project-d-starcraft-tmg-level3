import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as returns from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-repair-method-owner-e95-');
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let state=copy(original);
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/progress.json','utf8')):
  {status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
if(process.argv[2]){
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));
  for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
}
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
  put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
const save=async()=>{await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.writeFile(out+'/progress.json',JSON.stringify(report));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
  const id='review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair';
  const work=original.work.find(w=>w.id===id),failed=original.work.find(w=>w.id===work.repairOf);
  const failure=(await get(failed.resultRef)).value,descriptor=work.inputs.tools.value;
  if(!report.checks.includes('repair-contract')){
    const before=copy(original);before.work=before.work.filter(w=>w.id!==id);
    const fresh=returns.createRosterWorkflowToolReturnWorkV1({state:before,work:failed,failure,
      queryRepair:failure.queryRepair,toolDescriptor:descriptor,sourceInputs:{}});
    assert.equal(fresh.inputs.task.value.methodResolution?.sameOperationRequired,false,
      'Execution-error repair forces the same operation even when it cannot measure the intended effect');
    assert.equal(fresh.inputs.task.value.methodResolution.unresolvedReturnAllowed,true);
    assert.ok(!fresh.inputs.task.value.instruction.includes('Return exactly one workOrder ending in the same corrected operation'));
    const request=await get(work.operationState.calls.at(-1).requestRef);
    const projected=returns.prepareRosterToolRepairMethodRequestV1(request);
    const task=projected.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value;
    assert.equal(task.methodResolution.sameOperationRequired,false);
    assert.deepEqual(task.failure,request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value.failure);
    assert.deepEqual(task.originalWork,request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value.originalWork);
    assert.deepEqual(returns.prepareRosterToolRepairMethodRequestV1(projected),projected);
    await mark('repair-contract');
  }
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  let stop=true,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e95-method-owner',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,
    onRequest:r=>{captured=copy(r);stop=true;},
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider');}}});
  const command={workId:id,expectedResultRef:work.resultRef,
    reason:'E95 conflicting tool-input repair instruction; reconsider only the unexecuted method, preserve all facts, choices and costs.'};
  let run=await make();
  if(!report.checks.includes('owner-handoff')){
    await assert.rejects(()=>run.reconsiderUnstartedToolRepair({...command,expectedResultRef:'wrong'}));
    const child=state.work.find(w=>w.experimentOwnerId===id),saved=copy(child);
    child.operationState={pending:{contextHash:'offline-negative'}};
    run=await make();
    await assert.rejects(()=>run.reconsiderUnstartedToolRepair(command));
    Object.assign(child,saved);delete child.operationState;
    run=await make();
    const outcome=await run.reconsiderUnstartedToolRepair(command);await save();
    report.ownerId=outcome.decisionId;
    const owner=state.work.find(w=>w.id===report.ownerId);
    assert.equal(owner.role,'roster_workflow_strategy_decision');
    assert.equal(owner.inputs.investigationFrontier.value.methodExecuted,false);
    assert.equal(owner.inputs.repairContractReconsideration.value.sourceResultRef,work.resultRef);
    assert.equal(owner.inputs.wholeDraft.value.revision,original.draftRevision);
    assert.equal(owner.inputs.wholeDraft.value.plan.planHash,original.scope.plan);
    assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
    assert.deepEqual(state.work.find(w=>w.id===id).operationState.calls,work.operationState.calls);
    const again=await run.reconsiderUnstartedToolRepair(command);
    assert.equal(again.decisionId,report.ownerId);assert.equal(again.alreadyHeld,true);
    assert.equal(state.work.filter(w=>w.id===report.ownerId).length,1);
    await mark('owner-handoff');
  }
  if(!report.checks.includes('cold-author-request')){
    await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));memory.clear();
    for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
    run=await make();stop=false;
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.ownerId});await save();
    assert.equal(captured?.roleCommunication?.workId,report.ownerId);
    const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    assert.equal(assignment.inputs.repairContractReconsideration.value.sourceResultRef,work.resultRef);
    assert.equal(assignment.inputs.investigationFrontier.value.methodExecuted,false);
    assert.equal(state.draftRef,original.draftRef);assert.equal(report.nativeCalls,0);assert.equal(report.providerCalls,0);
    await fs.writeFile(out+'/request.json',JSON.stringify(captured));
    await mark('cold-author-request');
  }
  report.status='passed';delete report.error;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);await save();
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
