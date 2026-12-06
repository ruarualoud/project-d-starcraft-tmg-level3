import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterWorkflowDelegatedScenesV1} from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
import {projectRosterWorkflowRepairDependenciesV1} from '../packages/roster-strategist/roster-workflow-repair-dependencies-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-selected-source-e21-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:order0:deploy-marine-1:input-repair:order0:solve-deploy-formation:input-repair';
const goal='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,requestCaptures:0};
try{
  // Explicit scheduler fixture reconstructs the boundary before the saved bad
  // response. Only memory is rewound; no production history is resumed/edited.
  let state=copy(original);state.events=[];
  state.work=state.work.filter(w=>!w.id.startsWith(id+':order0:')&&w.id!==goal+':strategy-frontier');
  delete state.work.find(w=>w.id===goal).investigationHandoff;
  const source=state.work.find(w=>w.id===id);source.status='ready';delete source.resultRef;delete source.failure;
  source.operationState.calls=source.operationState.calls.slice(0,3);
  source.operationState.pending=null;
  const directory=state.evidence.map((e,index)=>({...e,number:index+1,validity:'current'}));
  const scenes=await projectRosterWorkflowDelegatedScenesV1({state,workId:id,readArtifact:get});
  const selected=scenes.find(s=>s.selectedSourceEvidenceId);assert(selected);
  const dependencies=await projectRosterWorkflowRepairDependenciesV1({state,workId:id,directory,delegatedScenes:scenes,readArtifact:get});
  const inherited=dependencies.filter(d=>d.evidenceId===selected.selectedSourceEvidenceId);
  const entry=directory.find(e=>e.id===selected.selectedSourceEvidenceId),body=await get(entry.artifactRef);
  const index=body.receipt.actionSpace.parameterDomains.findIndex(d=>d.domainId===selected.selectedDomainId);
  const expected=body.receipt.actionSpace.parameterDomains[index];assert(index>=0);
  if(!process.argv.includes('--delivery-only')){
  assert(inherited.some(d=>d.resultPointer.includes('/actionSpace/parameterDomains/')),
    'Selected saved-evidence domain is navigable but not inherited as an actual read dependency');
  assert(inherited.some(d=>d.resultPointer==='/receipt/actionSpace/parameterDomains/'+index));
  assert(inherited.some(d=>d.resultPointer==='/receipt/actionParameterContracts/'+selected.selectedDomainId));
  const inconsistent=scenes.map(s=>s===selected?{...s,selectedDomainId:'not-the-selected-domain'}:s);
  await assert.rejects(()=>projectRosterWorkflowRepairDependenciesV1({state,workId:id,directory,delegatedScenes:inconsistent,readArtifact:get}),
    {code:'ROSTER_WORKFLOW_DELEGATED_SOURCE_READ_MISMATCH'});
  const missing=directory.filter(e=>e.id!==selected.selectedSourceEvidenceId);
  await assert.rejects(()=>projectRosterWorkflowRepairDependenciesV1({state,workId:id,directory:missing,delegatedScenes:scenes,readArtifact:get}),
    {code:'ROSTER_WORKFLOW_DELEGATED_SOURCE_READ_MISMATCH'});
  report.checks.push('保存证据精确domain/参数合同进入原读取依赖；错domain和缺源拒绝，不猜测');
  }
  const artifacts=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async v=>{const ref=hash(v);artifacts.set(ref,copy(v));return ref;}};
  let stop=false,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e21-selected-source-delivery',
    shouldStopReadQuery:()=>stop,onRequest:async request=>{captured=copy(request);report.requestCaptures++;stop=true;
      await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2)+'\n');throw Error('E21_REQUEST_CAPTURE_ONLY');},
    laboratory:{labDescriptor:()=>copy(source.inputs.tools.value.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  let run=await make();await run.advance({concurrency:1});assert(captured,'Actual product role request must be captured');
  const reads=rosterExactReadRowsV1(captured.promptNodes.find(n=>n.kind==='exact_read_results'));
  const delivered=reads.find(r=>r.evidenceId===entry.id&&r.pointer==='/receipt/actionSpace/parameterDomains/'+index);
  assert(delivered,'Selected menu must reach the actual prompt, not just the read ledger');
  assert.equal(delivered.status,'read');assert.deepEqual(delivered.value,expected);
  const contract=reads.find(r=>r.evidenceId===entry.id&&r.pointer==='/receipt/actionParameterContracts/'+selected.selectedDomainId);
  assert.deepEqual(contract.value,body.receipt.actionParameterContracts[selected.selectedDomainId]);
  const window=captured.promptNodes.find(n=>n.kind==='experiment_evidence_window');
  assert.equal(window.usedReadBatches,3);assert.equal(window.phase,'synthesize');
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  const savedReads=state.work.find(w=>w.id===id).operationState.reads;
  report.checks.push('同Product请求逐值交付已选菜单/参数合同，原三次窗口与稿保持，未执行Native/Provider');
  run=await make();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===id).operationState.reads,savedReads);
  assert.equal(report.requestCaptures,1);assert.equal(report.providerCalls,0);
  report.checks.push('冷构造保留读账与原角色，无重发，无新授权或策略判定');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
