import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const [dir,out,workId]=process.argv.slice(2),copy=structuredClone,memory=new Map();
const original=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8')),before=hash(original);
let local=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const store={get,put,load:async()=>copy(local),save:async v=>{local=copy(v);}};
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 const owner=original.work.find(w=>w.id===workId),request=await get(owner.operationState.calls.at(-1).requestRef);
 const scope=request.promptNodes.find(n=>n.kind==='executable_tool_contract_scope');
 const old=await get(original.evidence.find(e=>e.id===scope.currentEvidenceId).artifactRef);
 const tool=createRosterWorkflowLaboratoryExecutorV1({laboratory:{...Object.fromEntries(old.operations.filter(o=>o.method).map(o=>[o.method,()=>assert.fail('No Native execution in descriptor gate')])),labDescriptor:()=>copy(old.laboratory)},store});
 const descriptor=tool.descriptor(),joint=descriptor.operations.find(o=>o.operation==='bounded_joint_temporal');
 assert.equal(joint.executionOwnership?.completeGeometryOwner,'native_temporal_executor','actual delivered contract omits path/placement ownership');
 assert.equal(joint.executionOwnership.staticFormationPrerequisite,false);
 assert.equal(joint.executionOwnership.anchorsAreHypotheses,true);
 report.checks.push('current production tool descriptor exposes intent-only parameters; no geometry/arrival fact invented');
 const {reconsiderRosterMethodContractV1:reconsider}=await import('../packages/roster-strategist/roster-method-contract-reconsideration-v1.mjs');
 let workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('handoff must not dispatch')});
 const command={workId,expectedResultRef:owner.resultRef,operation:'bounded_joint_temporal',reason:'E112 exact contract ownership repair'};
 const args=()=>({workflow,store,descriptor,...command});
 const handoff=await reconsider(args());let state=await workflow.inspect();
 const job=state.work.find(w=>w.id===handoff.decisionId),graph=createRosterWorkflowGraphV1(state);
 assert.equal(graph.canRun(job.id),true);
 for(const w of original.work.filter(w=>w.experimentOwnerId===owner.id))assert.equal(graph.canRun(w.id),false);
 assert.deepEqual(state.work.find(w=>w.id===owner.id),{...owner,investigationHandoff:state.work.find(w=>w.id===owner.id).investigationHandoff});
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,original.draftRevision);
 assert.deepEqual(job.inputs.wholeDraft.value.plan,(await get(original.draftRef)).plan);
 report.checks.push('same workflow queues one owner and holds zero-dispatch children; original result/Plan retained');
 const checkpoint=copy(local),checkpointHash=hash(local);
 workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('cold handoff must not dispatch')});
 const again=await reconsider(args());assert.equal(again.reportRef,handoff.reportRef);assert.equal(hash(local),checkpointHash);
 report.checks.push('cold handoff idempotent');
 async function capture(){
  let captured;
  const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:'e112-offline',store,deliberation:{deliberate:async req=>{captured=copy(req);throw Error('E112_CAPTURE_ONLY');}}});
  const kernel=await createRosterDecisionWorkflowV1({store,execute:async(assignment,context)=>{
   const inputs=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:await store.load(),readArtifact:get});
   return execute({...assignment,inputs:{...inputs,tools:{source:'literal',value:descriptor}}},context);
  }});
  try{await kernel.dispatch({type:'run_ready',concurrency:1,workIds:[job.id]});}catch(e){if(!captured)throw e;}
  assert(captured);const node=captured.promptNodes.find(n=>n.kind==='strategy_owner_assignment');
  assert.equal(node?.returnKind,'tool_input_contract_revised');
  const delivered=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  assert.equal(delivered.methodContractRepair.value.currentOperation.executionOwnership.completeGeometryOwner,'native_temporal_executor');
  assert(!delivered.previousBatch);assert(!delivered.originalTask);
  assert.equal(node.factApprovalGranted,false);assert.equal(node.planApprovalGranted,false);
  return {node,plan:delivered.wholeDraft,questions:captured.promptNodes.find(n=>n.kind==='author_original_question_contract')?.questions};
 }
 const warm=await capture();local=JSON.parse(JSON.stringify(checkpoint));const cold=await capture();assert.deepEqual(cold,warm);
 report.checks.push('actual product read-role outgoing prompt and cold replay receive corrected ownership/original question/whole Plan');
 for(const mode of ['unchanged','issued_child','wrong_result']){
  local=copy(original);
  if(mode==='issued_child')local.work.find(w=>w.experimentOwnerId===owner.id&&w.role==='roster_workflow_tool').attempt=1;
  workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('negative case must not dispatch')});
  await assert.rejects(()=>reconsider({...args(),...(mode==='unchanged'?{descriptor:old}:{}),...(mode==='wrong_result'?{expectedResultRef:'wrong'}:{})}),e=>e.code==='ROSTER_METHOD_CONTRACT_RECONSIDERATION_INVALID',mode);
 }
 report.checks.push('unchanged contract, dispatched child and mismatched result rejected');
 assert.equal(hash(JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'))),before);report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack.split('\n').slice(0,6);process.exitCode=1;}
await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
