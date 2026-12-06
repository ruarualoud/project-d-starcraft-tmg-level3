// Actual A event780: saved Native menus have no work-result /value wrapper.
// No model, Native execution, original checkpoint writes or old gates.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1,resolveRosterWorkflowNativeSelectionV1,projectRosterSavedMenuSelectorRecoveryV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {projectRosterSavedNativeSourceRepairsV1} from '../packages/roster-strategist/roster-saved-native-source-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json'));
const state=JSON.parse(bytes),load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const selectionOnly=process.argv.includes('--selection-only');
const work=state.work.find(w=>(w.failure??w.savedNativeSourceRecovery?.originalFailure)?.code==='ROSTER_WORKFLOW_EVIDENCE_NOT_READY'
  &&(w.failure??w.savedNativeSourceRecovery?.originalFailure)?.detail?.input==='nativeActionSource'
  &&(w.failure??w.savedNativeSourceRecovery?.originalFailure)?.detail.result?.pointer==='/value');
assert.ok(work,'Actual unissued menu failure required');
const owner=state.work.find(w=>w.id===work.experimentOwnerId),saved=await load(owner.resultRef);
const order=saved.value.workOrders.find((o,i)=>work.id.startsWith(owner.id+':order'+i+':'));
const compile=(o=order,directory=state.evidence)=>compileRosterWorkflowExperimentV1({order:o,scope:state.scope,
  namespace:owner.id+':order0',evidenceDirectory:directory,choiceContract:owner.inputs.task.value.choiceContract});
const report={event:state.events.at(-1).sequence,providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
async function check(name,fn){if(selectionOnly!==(name==='saved_menu_reaches_native_selector'))return;try{await fn();report.checks.push({name,pass:true});}
  catch(e){report.checks.push({name,pass:false,message:e.message,code:e.code});}}
await check('saved_menu_reaches_native_selector',async()=>{
  const input=compile()[0].inputs.nativeActionSource,entry=state.evidence.find(e=>e.id===input.id),body=await load(entry.artifactRef);
  const source={source:'evidence',status:'read',evidenceId:entry.id,pointer:'',kind:entry.kind,validity:'current',value:body};
  const args=work.inputs.request.value.args;
  const prior=resolveRosterWorkflowNativeSelectionV1(args,{source:'work',workId:entry.id.slice(5),value:body});
  assert.deepEqual(resolveRosterWorkflowNativeSelectionV1(args,source),prior);
  for(const patch of [{validity:'historical'},{kind:'interpretation'},{pointer:'/receipt'},
    {evidenceId:entry.id.replace('tool:','tool-view:')},{status:'missing'},{source:'literal'}])
    assert.throws(()=>resolveRosterWorkflowNativeSelectionV1(args,{...source,...patch}));
  const leaf=state.work.findLast(w=>w.repairGeneration===3&&w.status==='needs_model_choice');
  const recoveryInput={work:leaf,failedResult:await load(leaf.resultRef),savedInput:await load(leaf.inputRef)};
  assert.equal(projectRosterSavedMenuSelectorRecoveryV1(recoveryInput)?.engineeringChangeId,'saved_native_menu_source_v1');
  for(const patch of [{repairGeneration:4},{status:'evidence_ready'},{operationState:{pending:{requestRef:'inflight'}}}])
    assert.equal(projectRosterSavedMenuSelectorRecoveryV1({...recoveryInput,work:{...leaf,...patch}}),null);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
});
await check('actual_saved_menu_compiles_to_original_body',async()=>{
  const job=compile()[0],input=job.inputs.nativeActionSource;
  assert.equal(input.source,'evidence');assert.equal(input.pointer,'');
  assert.equal(input.id,work.inputs.nativeActionSource.id);
  const entry=state.evidence.find(e=>e.id===input.id),body=await load(entry.artifactRef);
  assert.ok(body.receipt.actionSpace);assert.ok(body.stateRef);assert.equal(body.value,undefined);
  assert.deepEqual(job.inputs.request.value.args,work.inputs.request.value.args);
  const missing=state.evidence.map((e,i)=>({...e,number:i+1})).filter(e=>e.id!==input.id);
  assert.throws(()=>compile(order,missing));
});
await check('unissued_failure_cold_recovers_without_replay',async()=>{
  let copy=structuredClone(state);const store={load:async()=>structuredClone(copy),save:async v=>{copy=structuredClone(v);},
    get:load,put:async()=>{throw Error('No new artifact expected');}};
  await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No dispatch allowed');}});
  const recovered=copy.work.find(w=>w.id===work.id);
  assert.ok(['ready','waiting_dependency'].includes(recovered.status));
  assert.equal(recovered.inputs.nativeActionSource.pointer,'');assert.equal(recovered.failure,null);
  assert.deepEqual(recovered.savedNativeSourceRecovery.originalFailure,work.failure);
  assert.equal(recovered.resultRef,null);assert.equal(recovered.attempt,undefined);
  assert.deepEqual(copy.evidence,state.evidence);assert.equal(copy.draftRef,state.draftRef);
  assert.deepEqual(copy.work.find(w=>w.id===owner.id),owner);
  assert.equal((await projectRosterSavedNativeSourceRepairsV1({state:copy,readArtifact:load})).length,0);
  for(const kind of ['issued','retired','wrong_selection','missing_receipt']){
    const altered=structuredClone(state),target=altered.work.find(w=>w.id===work.id);
    if(kind==='issued')target.dispatchKey='already-issued';
    if(kind==='retired')altered.work.find(w=>w.id===owner.id).status='superseded';
    if(kind==='wrong_selection')target.inputs.request.value.args.selection.index=1;
    if(kind==='missing_receipt')altered.evidence=altered.evidence.filter(e=>e.id!==target.inputs.nativeActionSource.id);
    assert.equal((await projectRosterSavedNativeSourceRepairsV1({state:altered,readArtifact:load})).length,0,kind);
  }
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
});
report.status=report.checks.every(c=>c.pass)?'passed':'failed';
const out=await fs.mkdtemp(path.resolve('build/slice272-menu-source-c12-'));
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
