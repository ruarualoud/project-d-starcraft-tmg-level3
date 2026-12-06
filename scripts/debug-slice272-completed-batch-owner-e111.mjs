import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterIncomingAuthorContextV1 as project} from '../packages/roster-strategist/roster-workflow-strategy-owner-context-v1.mjs';
import {rosterStrategyProgressContractV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const [root,out]=process.argv.slice(2),copy=structuredClone,hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const memory=new Map(),disk=async ref=>JSON.parse(await fs.readFile(root+'/artifacts/'+ref+'.json','utf8'));
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):disk(ref);
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const report={schema:'completed_batch_owner_e111',providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
 const state=JSON.parse(await fs.readFile(root+'/workflow.json','utf8')),before=hash(state);
 const saved=await disk('df7f298f954f24708f929a3041cc6d517e3a0d03de8e87654aa1046823fb57b6');
 const actual=saved.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert(!saved.promptNodes.some(n=>n.kind==='strategy_owner_assignment'),'actual frozen failure required');
 const projected=project(actual,{state});
 assert(projected,'Completed batch summary bypassed the strategic-owner context');
 assert.equal(projected.node.returnKind,'investigation_decision_window_complete');
 assert(!projected.inputs.originalTask);assert(!projected.inputs.previousBatch);
 assert.deepEqual(projected.history.previousBatch,actual.inputs.previousBatch);
 assert.deepEqual(projected.inputs.batchFacts0,actual.inputs.batchFacts0);
 assert.deepEqual(projected.inputs.batchToolSource1,actual.inputs.batchToolSource1);
 assert.deepEqual(projected.inputs.wholeDraft,actual.inputs.wholeDraft);
 assert.equal(projected.node.factApprovalGranted,false);assert.equal(projected.node.planApprovalGranted,false);
 const questions=projected.node.questions;assert.deepEqual(rosterStrategyProgressContractV1(actual).assignedQuestions,questions,'progress and original task must share scope');
 report.checks.push('actual completed summary enters owner; original question and source retained');
 for(const kind of ['wrong_owner','not_completed','historical']){
  const st=copy(state),a=copy(actual);const id=a.inputs.batchFacts0.evidenceId.slice(5),sw=st.work.find(w=>w.id===id);
  if(kind==='wrong_owner')sw.experimentOwnerId='foreign';
  if(kind==='not_completed')sw.status='ready';
  if(kind==='historical')a.inputs.batchFacts0.validity='historical';
  assert.equal(project(a,{state:st}),null,kind);
 }
 report.checks.push('foreign/incomplete/historical sources rejected');
 const work=state.work.find(w=>w.id===actual.workId);
 async function capture(st){
  const assignment=await get(work.inputRef),directory=copy(assignment.evidenceDirectory);let request;
  const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:'e111-offline',store:{load:async()=>copy(st),get,put},
   deliberation:{deliberate:async q=>{request=copy(q);throw Error('E111_CAPTURE_ONLY');}}});
  const inputs=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:st,readArtifact:get});
  try{await execute({...assignment,inputs},{checkpointOperation:async()=>{},readEvidence:async()=>assert.fail('No new reads in capture'),
   publishContext:async(value,metadata={})=>{const ref=await put(value),id='e111:'+ref;let i=directory.findIndex(e=>e.id===id);
    if(i<0){i=directory.length;directory.push({id,artifactRef:ref,title:metadata.title??'Exact fixture context',kind:metadata.kind??'interpretation',validity:'current',bindings:copy(st.scope),conditions:metadata.conditions??[],availability:'available',readPaths:[]});}
    return {...directory[i],evidenceNumber:i+1,...(metadata.includeDirectory?{evidenceDirectory:copy(directory)}:{})};}});
  }catch(e){if(!request)throw e;}
  assert(request);const owner=request.promptNodes.find(n=>n.kind==='strategy_owner_assignment');assert(owner);
  const delivered=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  assert(!delivered.originalTask);assert(!delivered.previousBatch);assert(delivered.batchFacts0);assert(delivered.batchToolSource1);
  assert.deepEqual(owner.questions,questions);
  assert.deepEqual(request.promptNodes.find(n=>n.kind==='strategy_progress_contract').assignedQuestions,questions);
  assert.equal(owner.planApprovalGranted,false);
  return {owner,history:request.promptNodes.find(n=>n.kind==='historical_assignment_context'),wholeDraft:delivered.wholeDraft};
 }
 const warm=await capture(state);report.checks.push('same product role executor delivers repaired owner contract');
 const cold=await capture(JSON.parse(JSON.stringify(state)));assert.deepEqual(cold,warm);
 assert.equal(hash(state),before);report.checks.push('cold recovery same meaning; original state/army/Plan unchanged');report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack.split('\n').slice(0,5);process.exitCode=1;}
await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
