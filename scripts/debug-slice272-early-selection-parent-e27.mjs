import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {projectRosterWorkflowDelegatedScenesV1,bindRosterWorkflowDelegatedSceneV1} from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-early-selection-parent-e27-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const prefix='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0:strategy-frontier:investigation:source-revision';
const failedId=prefix+':order0:deploy-marine-1',id=failedId+':input-repair:order0:solve-deploy-formation';
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,queryCaptures:0};
try{
  const tool=original.work.find(w=>w.id===id),owner=original.work.find(w=>w.id===tool.experimentOwnerId);
  const failed=original.work.find(w=>w.id===failedId),saved=await get(failed.inputRef);
  const source=saved.inputs.nativeActionSource.value,expected=source.stateRef;
  assert(expected?.stateHash?.startsWith('0100d6e0'));
  const args=copy(tool.inputs.request.value.args);
  const scenes=await projectRosterWorkflowDelegatedScenesV1({state:original,workId:id,readArtifact:get});
  assert.deepEqual(bindRosterWorkflowDelegatedSceneV1({args,scenes}).args.stateRef,expected,
    'Early input rejection lost the already selected parent; the prerequisite queries initial state');
  report.checks.push('原缺参错误不改写；原保存assignment精确复投选定场景');
  const executor=createRosterWorkflowLaboratoryExecutorV1({store:{get},
    laboratory:{labDescriptor:()=>copy(owner.inputs.tools.value.laboratory),runScenarioBranch(){report.nativeCalls++;assert.fail('No Native');}}});
  const freshFailure=await executor.execute(copy(saved),{});
  assert.equal(freshFailure.value.code,'ROSTER_WORKFLOW_NATIVE_DOMAIN_PARAMETERS_INVALID');
  const binding=freshFailure.value.inputBindings.find(b=>b.argumentPointer==='/selection');
  assert.deepEqual(binding.value.stateRef,expected);assert(binding.sourceEvidenceId);
  report.checks.push('新早期缺参回执同样保留原选定场景与证据ID，无Native调用');
  const wrong=copy(saved);wrong.inputs.request.value.args.selection.match.domainId='not-selected';
  await assert.rejects(()=>projectRosterWorkflowDelegatedScenesV1({state:original,workId:id,
    readArtifact:ref=>ref===failed.inputRef?Promise.resolve(wrong):get(ref)}),/DELEGATED_SELECTION_INPUT_MISMATCH/);
  assert.throws(()=>bindRosterWorkflowDelegatedSceneV1({scenes,args:{...args,argumentsJson:'{"domainId":"wrong"}'}}),/DELEGATED_DOMAIN_MISMATCH/);
  const explicit={...args,stateRef:{...expected,stateHash:'e'.repeat(64)}};
  assert.deepEqual(bindRosterWorkflowDelegatedSceneV1({scenes,args:explicit}).args,explicit);
  report.checks.push('错原输入/错域拒绝，显式父态不覆盖');
  let state=copy(original),stop=false;state.events=[];
  state.work=state.work.filter(w=>!w.id.startsWith(id+':input-repair'));
  const target=state.work.find(w=>w.id===id);target.status='ready';
  delete target.operationState;delete target.inputRef;delete target.resultRef;
  const memory=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
    get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e27-early-selection-parent',
    shouldStopReadQuery:()=>stop,laboratory:{labDescriptor:()=>copy(owner.inputs.tools.value.laboratory),querySpatial(actual){
      report.queryCaptures++;report.captured=copy(actual);stop=true;
      throw Object.assign(Error('E27_CAPTURE_ONLY'),{code:'E27_CAPTURE_ONLY'});
    }},builderPort:{evaluateRosterCandidate(){assert.fail('No Builder');}},createDraftContext(){assert.fail('No draft mutation');},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  const run=await make();await run.advance({concurrency:1});
  assert.equal(report.queryCaptures,1);
  assert.deepEqual(report.captured.base,{kind:'branch',branchStateHash:expected.stateHash});
  assert.equal(report.captured.argumentsJson,args.argumentsJson);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  await make();assert.equal(report.queryCaptures,1);
  report.checks.push('同Product实际派发参数回到0100d6e0；捕获即停/冷构造不重发，无Native结果伪造');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message.slice(0,1400),stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
