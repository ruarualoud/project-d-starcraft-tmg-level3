// Actual155–159: ambiguous scene-source feedback and old v16 dispatch after
// current v20 ran out of ready work. Only memory clones/injected execution;
// no Provider, Native, or original workflow mutation.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {prepareRosterWorkflowMethodCompilationV1,projectRosterUnissuedOrderRecoveryV1}
  from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(raw);
const accepted=JSON.parse(await fs.readFile(base+'/result-154.json','utf8'));
const goal=accepted.cycle.comparisonExperimentId;
const work=state.work.find(w=>w.id===goal+':order-repair0:order-repair0:order-repair0');
const get=ref=>fs.readFile(directory+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const result=await get(work.resultRef),failure=result.value.failedWorkOrders[0];
const context=await prepareRosterWorkflowMethodCompilationV1({state,work,result,readArtifact:get});
const compile=order=>compileRosterWorkflowExperimentV1({order,scope:work.bindings,
  namespace:work.id+':diagnostic-proof',evidenceDirectory:state.evidence,...context});
const out=await fs.mkdtemp(root+'/build/slice272-current-study-source-c12-');
const report={actualRequest:159,providerCalls:0,nativeActions:0,originalWrites:0,
  injectedDispatchIsProductionEvidence:false,checks:[]};
const priorIndex=process.argv.indexOf('--reuse-passed');
const priorFile=priorIndex<0?null:process.argv[priorIndex+1];
if(priorFile&&!/^build\/slice272-current-study-source-c12-[A-Za-z0-9]+\/result\.json$/u.test(priorFile))throw Error('RELATED_RESULT_ONLY');
const prior=priorFile?JSON.parse(await fs.readFile(root+'/'+priorFile,'utf8')):null;
if(prior&&prior.actualRequest!==159)throw Error('SAME_BUG_ONLY');
async function check(name,fn){
  if(prior?.checks.some(c=>c.name===name&&c.status==='passed')){report.checks.push({name,status:'passed',reusedFrom:priorFile});return;}
  try{await fn();report.checks.push({name,status:'passed'});}
  catch(error){report.checks.push({name,status:'failed',message:error.message,code:error.code});}}
await check('actual159 source error names spatial step and separates design from Native source',()=>{
  let error;try{compile(structuredClone(failure.order));}catch(e){error=e;}
  assert.equal(error?.code,'ROSTER_COMPARISON_SCENE_SOURCE_REQUIRED');
  assert.equal(error.detail.stepId,'solve-raptor');
  assert.equal(error.detail.sourceSelection?.version,1);
  assert.equal(error.detail.sourceSelection.operation,'spatial');
  assert.equal(error.detail.sourceSelection.designEvidenceIsState,false);
  assert.deepEqual(error.detail.sourceSelection.explicitFrozenSource,{base:{kind:'source'}});
  assert.equal(error.detail.sourceSelection.argumentLocation,'step.argumentsJson');
  assert.equal(error.queryRepair.nativeExecuted,false);
  const injected=structuredClone(failure.order),args=JSON.parse(injected.steps[0].argumentsJson);
  args.base={kind:'source'};injected.steps[0].argumentsJson=JSON.stringify(args);
  assert.throws(()=>compile(injected),e=>Boolean(e.code&&e.code!=='ROSTER_COMPARISON_SCENE_SOURCE_REQUIRED'),
    'fixing source selection must not silently normalize the other malformed tool arguments');
});
await check('one post-fix correction preserves exhausted generations and paid159',()=>{
  const recovery=projectRosterUnissuedOrderRecoveryV1({state,work,failure,index:0,
    limit:work.orderRepairLimit,validateOrder:compile});
  assert.equal(recovery?.contractRecovery.kind,'comparison_scene_source_diagnostic_v1');
  assert.equal(recovery.limit,4);assert.equal(recovery.contractRecovery.originalRepairLimit,3);
  assert.equal(recovery.contractRecovery.originalResultRef,work.resultRef);
  assert.equal(recovery.contractRecovery.historyReset,false);
  assert.equal(recovery.contractRecovery.providerReplayed,false);
  assert.equal(recovery.contractRecovery.remainingInputError.detail.sourceSelection.designEvidenceIsState,false);
  const once=structuredClone(work);once.contractRecovery=recovery.contractRecovery;
  assert.equal(projectRosterUnissuedOrderRecoveryV1({state,work:once,failure,index:0,
    limit:work.orderRepairLimit,validateOrder:compile}),null);
});
await check('current design blocks old comparison descendants without deleting facts or unrelated work',async()=>{
  const old=state.work.findLast(w=>w.id.includes(':purpose:v16:')&&w.id.endsWith(':returned-summary')
    &&w.failure?.code==='ONLY_CURRENT_REVIEWED_STUDY_MAY_CALL_PROVIDER');
  assert(old,'actual old-study attempted dispatch must be present');
  const graph=createRosterWorkflowGraphV1(state);
  assert.equal(graph.isBlockingFailure(old.id),false,'obsolete failed method cannot block current design');
  const memory=structuredClone(state),oldReady=memory.work.find(w=>w.id===old.id);
  oldReady.status='ready';oldReady.failure=null;
  const currentReady=memory.work.find(w=>w.id===work.id);currentReady.status='ready';
  const unrelated={id:'injected-unrelated-question',role:'roster_workflow_fact_summary',status:'ready',
    bindings:structuredClone(state.scope),inputs:{}};memory.work.push(unrelated);
  const next=createRosterWorkflowGraphV1(memory);
  assert.equal(next.canRun(old.id),false);assert.equal(next.canRun(work.id),true);
  assert.equal(next.canRun(unrelated.id),true);
  assert.equal(next.get(accepted.cycle.id+':purpose:v16').resultRef,
    state.work.find(w=>w.id===accepted.cycle.id+':purpose:v16').resultRef);
  let saved=memory;const payloads=new Map(),executed=[];
  const store={load:async()=>structuredClone(saved),save:async v=>{saved=structuredClone(v);},
    get:async ref=>payloads.has(ref)?structuredClone(payloads.get(ref)):get(ref),
    put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');payloads.set(ref,structuredClone(v));return ref;}};
  const core=await createRosterDecisionWorkflowV1({store,execute:async input=>{
    executed.push(input.workId);return {kind:'interpretation',value:{injected:true},conditions:['test only']};}});
  await core.dispatch({type:'run_ready',concurrency:2,workIds:[old.id,work.id]});
  assert.deepEqual(executed,[work.id],'real core queue must honor the same current-design lifecycle');
});
assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),raw);
report.status=report.checks.every(c=>c.status==='passed')?'passed':'failed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.status!=='passed')process.exitCode=1;
