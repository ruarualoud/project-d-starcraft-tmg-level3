// Concrete D r12 duplicate: explicit 24 and default 24 produced identical
// Native receipts. Exercise the product executor with those immutable inputs.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {projectRosterExperimentBatchProgressV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
import {rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {ROSTER_BUILDER_INQUIRY_INSTRUCTION_V1} from '../packages/roster-strategist/roster-builder-inquiry-v1.mjs';
const root=path.resolve(process.argv[2]),original=await fs.readFile(root+'/workflow.json','utf8'),state=JSON.parse(original);
const refs=['67154a25d2ba0f96d79bf142cfc198bad6cf7a25a98c1803eaca54a3371e2e47','6c5318fd9faf27ea82bebc9e8ef4515e908ca767a249575c5936419397e00d62'];
const saved=await Promise.all(refs.map(ref=>fs.readFile(`${root}/artifacts/${ref}.json`,'utf8').then(JSON.parse)));
assert.deepEqual(saved[0].value.receipt,saved[1].value.receipt);
const prior=state.work.find(w=>w.resultRef===refs[0]);
const builderEvidence=state.evidence.find(e=>e.id==='draft:r12:builder');
const audit=JSON.parse(await fs.readFile(`${root}/artifacts/${builderEvidence.artifactRef}.json`,'utf8'));
const failures=[],checks=[];
async function check(name,fn){try{await fn();checks.push(name);}catch(e){failures.push({name,error:e.message});}}
async function execute({change={},scope=prior.bindings,guards=[],bundle=audit.unitCompositionUpgradeDataBundleHash,
  queryVersion='1.0.0',contextRef=null,priorContextRef=null,status='completed'}={}){
  const old=structuredClone(saved[0]);old.value.status=status;old.value.contextRef=priorContextRef;
  const artifacts=new Map([[refs[0],old],[builderEvidence.artifactRef,audit]]);
  const snapshot={scope:state.scope,work:[structuredClone(prior)],evidence:state.evidence.filter(e=>
    e.id===builderEvidence.id||e.id===`tool:${prior.id}`||e.id===`tool-view:${prior.id}`)};
  let nativeCalls=0,checkpoints=0;
  const descriptor={version:'c23-test-transport',sourceStateHash:prior.bindings.source,
    rulesRuntimeHash:prior.bindings.rules,builderBundleHash:bundle,budgetBranchQueryVersion:queryVersion};
  const laboratory={labDescriptor:()=>descriptor};
  const builderPort={evaluateRosterCandidate:()=>{nativeCalls++;throw Error('C23_NATIVE_CALLED');},
    enumerateArmyBuildingChoices:()=>{throw Error('C23_UNEXPECTED_MENU');}};
  const store={load:async()=>snapshot,get:async ref=>artifacts.get(ref),put:async value=>{
    const ref=`memory:${artifacts.size}`;artifacts.set(ref,structuredClone(value));return ref;}};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory,store,builderPort,
    getCandidateInput:async()=>structuredClone(saved[1].value.request.candidateInput)});
  const result=await executor.execute({workId:'c23:repeat',scope,inputs:{request:{value:{
    ...structuredClone(prior.inputs.request.value),args:{...structuredClone(saved[1].value.submittedArguments),...change,
      ...(contextRef?{contextRef}:{})},resultGuards:guards}}}},
    {operationState:{},checkpointOperation:async()=>{checkpoints++;}}).catch(error=>{
      if(error.message==='C23_NATIVE_CALLED')return null;
      if(error.message==='ROSTER_BUDGET_BRANCH_STALE_CANDIDATE')return {error:error.message};throw error;});
  return {result,nativeCalls,checkpoints,store,snapshot,artifacts,executor};
}
await check('real duplicate uses original receipt without Native replay',async()=>{
  const x=await execute();assert.equal(x.nativeCalls,0);assert.equal(x.result.value.executed,false);
  assert.deepEqual(x.result.value.receipt,saved[0].value.receipt);
  assert.equal(x.result.value.queryReuse.originalResultRef,refs[0]);
  assert.equal(x.result.value.queryReuse.newObservation,false);assert.equal(x.checkpoints,1);
  const ref=await x.store.put(x.result);x.snapshot.work.push({id:'c23:repeat',role:'roster_workflow_tool',resultRef:ref});
  x.snapshot.work.push({id:'c23:summary',inputs:{observation:{source:'work',id:'c23:repeat'}}});
  assert.equal((await projectRosterExperimentBatchProgressV1({state:x.snapshot,summaryIds:['c23:summary'],store:x.store})).noNewObservation,true);
});
await check('default normalization includes explicit equivalent bounds and valid cursor guards',async()=>{
  const x=await execute({change:{maximumEvaluations:24,startOffset:0,maximumMutationDepth:5,
    generationPolicy:'legacy_depth_first_v1',expectedSourceCandidateHash:saved[0].value.receipt.sourceCandidateHash,
    expectedMenuReceiptHash:saved[0].value.receipt.menuReceiptHash}});assert.equal(x.nativeCalls,0);
});
await check('caller postcondition is not bypassed by reuse',async()=>{
  const x=await execute({guards:[{pointer:'/value/receipt/branches/0',expected:{impossible:true}}]});
  assert.equal(x.nativeCalls,0);assert.equal(x.result.continuation,true);assert.equal(x.result.value.reason,'postcondition_mismatch');
});
await check('changed query, frozen source, version, failed result or stale cursor is not reused',async()=>{
  for(const params of [{change:{startOffset:24}},{change:{maximumEvaluations:25}},
    {change:{maximumMutationDepth:4}},{change:{generationPolicy:'breadth_first_v3'}},
    {change:{candidateEdits:{unitsToUpsert:[],unitIdsToRemove:['player1-medic'],tacticalCardEdits:{add:[],remove:[]}}}},
    {change:{expectedMenuReceiptHash:'stale'}},
    {scope:{...prior.bindings,rules:'changed'}},{bundle:'changed'},{queryVersion:'different'},
    {status:'returned_to_model'},{priorContextRef:'different-private-candidate'}]){
    assert.equal((await execute(params)).nativeCalls,1,JSON.stringify(params));
  }
  const stale=await execute({change:{expectedSourceCandidateHash:'stale'}});
  assert.equal(stale.nativeCalls,0);assert.equal(stale.result.error??stale.result.value?.code,'ROSTER_BUDGET_BRANCH_STALE_CANDIDATE');
});
await check('same bounded search exclusions reach executor and strategy capability projections',async()=>{
  const {executor}=await execute();const descriptor=executor.descriptor();
  const method=descriptor.operations.find(o=>o.operation==='builder_branches');
  const cap=rosterToolCapabilityCatalogueV1(descriptor).capabilities.find(o=>o.operation==='builder_branches');
  assert.deepEqual(cap.proofScope.searchScope.excludedOperations,saved[0].value.receipt.searchScope.excludedOperations);
  assert.deepEqual(method.proofScope.searchScope,cap.proofScope.searchScope);
  assert.match(ROSTER_BUILDER_INQUIRY_INSTRUCTION_V1,/remove_unit/);
  assert.match(ROSTER_BUILDER_INQUIRY_INSTRUCTION_V1,/candidateEdits|unitIdsToRemove/);
});
assert.equal(await fs.readFile(root+'/workflow.json','utf8'),original);
const out=await fs.mkdtemp(path.resolve('build/slice272-budget-query-reuse-c23-'));
const report={passed:failures.length===0,checks,failures,source:root,sourceRefs:refs,
  originalReceiptHash:saved[0].value.receipt.receiptHash,providerCalls:0,realNativeCalls:0,productionWrites:0,
  limitation:'Controlled Native spy plus real executor; not real-model strategy acceptance.'};
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
if(failures.length)process.exitCode=1;
