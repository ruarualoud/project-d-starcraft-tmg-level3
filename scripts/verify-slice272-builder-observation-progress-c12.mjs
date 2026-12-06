// Specific real failure: renamed "upgraded" candidates carried identical
// units and empty upgrades. Replay the actual method; never buy it again.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import * as progress from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=root+'/build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226';
const original=await fs.readFile(dir+'/workflow.json','utf8'),actual=JSON.parse(original),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const work=actual.work.find(w=>w.id.endsWith(':method:23a318fc9d209974'));
const assignment=await get(work.inputRef),result=await get(work.resultRef),order=result.value.workOrders[0];
const args=JSON.parse(order.steps[0].argumentsJson),index=actual.work.findIndex(w=>w.id===work.id);
const state={...actual,work:actual.work.slice(0,index+1)},store={get,put,load:async()=>structuredClone(state)};
const input={store,descriptor:assignment.inputs.tools.value.laboratory,args,contextRef:null,scope:state.scope};
const out=await fs.mkdtemp(root+'/build/slice272-builder-observation-progress-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
try{
  const prior=await progress.findCompletedRosterBuilderAuditV1?.(input);
  assert(prior,'Actual duplicate candidate must identify its already-completed Native audit');
  assert.equal(prior.receipt.summary.mineralSpent,1330);
  assert.equal(prior.receipt.summary.selectedUpgradeCount,0);
  assert.notEqual(prior.originalWorkId,work.id);
  const changed=structuredClone(args);changed.candidateInput.units.pop();
  assert.equal(await progress.findCompletedRosterBuilderAuditV1({...input,args:changed}),null);
  assert.equal(await progress.findCompletedRosterBuilderAuditV1({...input,args:{}}),null,'implicit current draft is not a fixed candidate');
  assert.equal(await progress.findCompletedRosterBuilderAuditV1({...input,scope:{...input.scope,rules:'changed'}}),null);
  assert.equal(await progress.findCompletedRosterBuilderAuditV1({...input,descriptor:{...input.descriptor,builderBundleHash:'changed'}}),null);
  const altered=structuredClone(state),oldWork=altered.work.find(w=>w.id===prior.originalWorkId),old=await get(oldWork.resultRef);
  old.value.receipt.portVersion='different';oldWork.resultRef=await put(old);
  assert.equal(await progress.findCompletedRosterBuilderAuditV1({...input,store:{...store,load:async()=>altered}}),null);
  report.checks.push('actual repeat identified; changed candidate, implicit draft, rules, bundle and implementation are not reused');
  let operation=structuredClone(work.operationState);operation.revalidateReplyRef=operation.calls.at(-1).replyRef;
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'offline-builder-progress-c12',
    deliberation:{deliberate:async()=>assert.fail('No Provider allowed')}});
  const control={get operationState(){return structuredClone(operation);},checkpointOperation:async v=>{operation=structuredClone(v);},
    readEvidence:async(id,pointer)=>{const e=assignment.evidenceDirectory.find(e=>e.id===id);assert(e);let v=await get(e.artifactRef);
      for(const token of pointer.split('/').slice(1)){const k=token.replaceAll('~1','/').replaceAll('~0','~');assert(Object.hasOwn(v,k));v=v[k];}
      return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:e.validity,value:v};},
    publishContext:async(v,m={})=>{const ref=await put(v),id='offline-builder-progress:'+ref;let i=assignment.evidenceDirectory.findIndex(e=>e.id===id);
      if(i<0){i=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef:ref,title:m.title??'Saved context',kind:m.kind??'interpretation',validity:'current',bindings:structuredClone(state.scope),conditions:m.conditions??[],availability:'available',readPaths:[]});}
      return {...assignment.evidenceDirectory[i],evidenceNumber:i+1,...(m.includeDirectory?{evidenceDirectory:structuredClone(assignment.evidenceDirectory)}:{})};}};
  let value;try{value=await executor(assignment,control);}catch(error){report.executorOutcome=error.code??error.message;}
  assert(operation.correction?.errors.some(e=>e.code==='experiment_repeats_completed_builder_audit'),
    'The actual paid method must return to its author before another unchanged audit is scheduled');
  assert.equal(value?.continuation,true);
  report.checks.push('actual unchanged method reaches ordinary bounded author correction before scheduling tools');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
