// Replay the paid second identical menu request at its real role boundary.
// No Provider/Native calls, no source workflow edits, no old gate reruns.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import * as progress from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226';
const original=await fs.readFile(dir+'/workflow.json','utf8'),actual=JSON.parse(original),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const menu=actual.work.filter(w=>w.inputs?.request?.value?.operation==='builder_choices')[1];
assert(menu,'The actual second menu request must exist');
const work=actual.work.find(w=>w.id===menu.experimentOwnerId),index=actual.work.findIndex(w=>w.id===work.id);
const state={...actual,work:actual.work.slice(0,index+1)},store={get,put,load:async()=>structuredClone(state)};
const assignment=await get(work.inputRef);
const out=await fs.mkdtemp(root+'/build/slice272-builder-menu-handoff-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
try{
  let operation=structuredClone(work.operationState);operation.revalidateReplyRef=operation.calls.at(-1).replyRef;
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'offline-menu-handoff-c12',
    deliberation:{deliberate:async()=>assert.fail('No Provider allowed')}});
  const control={get operationState(){return structuredClone(operation);},checkpointOperation:async value=>{operation=structuredClone(value);},
    readEvidence:async(id,pointer)=>{const evidence=assignment.evidenceDirectory.find(e=>e.id===id);assert(evidence);let value=await get(evidence.artifactRef);
      for(const token of pointer.split('/').slice(1)){const key=token.replaceAll('~1','/').replaceAll('~0','~');assert(Object.hasOwn(value,key));value=value[key];}
      return {status:'read',evidenceId:id,pointer,kind:evidence.kind,conditions:evidence.conditions??[],validity:evidence.validity,value};},
    publishContext:async(value,metadata={})=>{const ref=await put(value),id='offline-menu-handoff:'+ref;let i=assignment.evidenceDirectory.findIndex(e=>e.id===id);
      if(i<0){i=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef:ref,title:metadata.title??'Saved context',kind:metadata.kind??'interpretation',validity:'current',bindings:structuredClone(state.scope),conditions:metadata.conditions??[],availability:'available',readPaths:[]});}
      return {...assignment.evidenceDirectory[i],evidenceNumber:i+1,...(metadata.includeDirectory?{evidenceDirectory:structuredClone(assignment.evidenceDirectory)}:{})};}};
  const result=await executor(assignment,control);
  const issue=operation.correction?.errors.find(e=>e.code==='experiment_repeats_completed_builder_observation');
  assert(issue,'Actual repeated menu must return its saved source to the author before scheduling another query');
  assert.equal(result?.continuation,true);
  assert.equal(issue.identicalCompletedObservations[0].operation,'builder_choices');
  assert.equal(issue.identicalCompletedObservations[0].readSource.pointer,'/receipt');
  assert.equal(issue.newObservation,false);
  report.checks.push('actual second paid menu method returns to bounded author correction with the saved read address');
  const input={store,operation:'builder_choices',descriptor:assignment.inputs.tools.value.laboratory,
    args:menu.inputs.request.value.args,contextRef:null,scope:state.scope};
  const prior=await progress.findCompletedRosterBuilderObservationV1(input);assert(prior);
  const originalMenu=(await get(prior.originalResultRef)).value;
  assert.deepEqual(prior.receipt,originalMenu.receipt,'No new or rewritten Native receipt');
  assert.equal(prior.receipt.denominators.purchasableUpgradeCount,16);
  for(const args of [{},{...input.args,mineralBudget:1500},{...input.args,factionRecordKey:'other'},
    {...input.args,scaleId:'other'},{...input.args,maximumCandidatesPerFamily:1}])
    assert.equal(await progress.findCompletedRosterBuilderObservationV1({...input,args}),null);
  for(const extra of [{contextRef:'other'},{scope:{...input.scope,rules:'other'}},
    {descriptor:{...input.descriptor,builderBundleHash:'other'}}])
    assert.equal(await progress.findCompletedRosterBuilderObservationV1({...input,...extra}),null);
  for(const field of ['portVersion','status']){
    const changed=structuredClone(state),source=changed.work.find(w=>w.id===prior.originalWorkId),value=await get(source.resultRef);
    if(field==='portVersion')value.value.receipt.portVersion='changed';else value.value.status='failed';
    source.resultRef=await put(value);
    assert.equal(await progress.findCompletedRosterBuilderObservationV1({...input,store:{...store,load:async()=>changed}}),null);
  }
  report.checks.push('frozen menu bytes reused; changed filters/defaults/rules/data/version and failed results remain fresh');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
