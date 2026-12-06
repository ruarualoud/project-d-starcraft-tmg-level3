import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterWorkflowDelegatedScenesV1,bindRosterWorkflowDelegatedSceneV1} from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-evidence-parent-e19-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:order0:deploy-marine-1:input-repair:order0:solve-deploy-formation';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,queryCaptures:0};
try{
  const tool=original.work.find(w=>w.id===id),owner=original.work.find(w=>w.id===tool.experimentOwnerId);
  const failed=original.work.find(w=>w.id===owner.repairOf),failure=await get(failed.resultRef);
  const binding=failure.value.inputBindings.find(b=>b.argumentPointer==='/selection');
  assert(binding.sourceEvidenceId);assert.equal(binding.sourceResultRef,undefined);
  const expected=copy(binding.value.stateRef),args=copy(tool.inputs.request.value.args);
  const scenes=await projectRosterWorkflowDelegatedScenesV1({state:original,workId:id,readArtifact:get});
  const bound=bindRosterWorkflowDelegatedSceneV1({args,scenes});
  assert.deepEqual(bound.args.stateRef,expected,'Saved-evidence selection parent was discarded; query falls back to initial scene');
  assert.equal(bound.binding.normalization,'delegated_current_domain_parent_v1');
  assert.equal(bound.args.argumentsJson,args.argumentsJson);
  assert(scenes.some(s=>s.selectedSourceEvidenceId===binding.sourceEvidenceId));
  report.checks.push('真实evidence型选择继承原父态及domain，不改查询内容');
  const wrong=copy(failure);wrong.value.inputBindings.find(b=>b.argumentPointer==='/selection').value.stateRef.stateHash='f'.repeat(64);
  await assert.rejects(()=>projectRosterWorkflowDelegatedScenesV1({state:original,workId:id,
    readArtifact:ref=>ref===failed.resultRef?Promise.resolve(wrong):get(ref)}),/DELEGATED_SELECTION_SOURCE_MISMATCH/);
  assert.throws(()=>bindRosterWorkflowDelegatedSceneV1({scenes,args:{...args,argumentsJson:JSON.stringify({domainId:'not-the-selected-domain'})}}),/DELEGATED_DOMAIN_MISMATCH/);
  const explicit={...args,stateRef:{...expected,stateHash:'e'.repeat(64)}};
  assert.deepEqual(bindRosterWorkflowDelegatedSceneV1({args:explicit,scenes}).args,explicit);
  report.checks.push('错来源与错domain拒绝，显式父态不覆盖');
  // Scheduler fixture retains work and sources but omits historical Native
  // hydration events. Reset only this failed query and remove its unrun child.
  let state=copy(original),stop=false;
  state.events=[];state.work=state.work.filter(w=>!w.id.startsWith(id+':input-repair'));
  const target=state.work.find(w=>w.id===id);target.status='ready';
  delete target.operationState;delete target.inputRef;delete target.resultRef;
  const artifacts=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const descriptor=owner.inputs.tools.value.laboratory;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e19-evidence-parent',
    shouldStopReadQuery:()=>stop,laboratory:{labDescriptor:()=>copy(descriptor),querySpatial:async actual=>{
      report.queryCaptures++;report.captured=copy(actual);stop=true;
      // Stop before Native; this is explicitly injected transport evidence only.
      throw Object.assign(Error('E19_ENGINEERING_CAPTURE_ONLY'),{code:'E19_ENGINEERING_CAPTURE_ONLY'});
    }},builderPort:{evaluateRosterCandidate(){assert.fail('No Builder');}},
    createDraftContext(){assert.fail('No draft mutation');},deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  let run=await make();await run.advance({concurrency:1});
  assert.equal(report.queryCaptures,1);
  assert.deepEqual(report.captured.base,{kind:'branch',branchStateHash:expected.stateHash});
  assert.equal(report.captured.argumentsJson,args.argumentsJson);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  report.checks.push('同Product Run真实派发前参数为选定分支，不再初始场景；注入口停止，无Native结果伪造');
  run=await make();const cold=await run.inspect();
  const coldScenes=await projectRosterWorkflowDelegatedScenesV1({state:cold,workId:id,readArtifact:store.get});
  assert.deepEqual(bindRosterWorkflowDelegatedSceneV1({args,scenes:coldScenes}).args.stateRef,expected);
  assert.equal(report.queryCaptures,1);report.checks.push('冷构造来源不丢失，无重发');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
