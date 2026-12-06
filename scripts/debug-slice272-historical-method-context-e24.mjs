import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-historical-method-context-e24-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0:strategy-frontier:investigation';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  let state=copy(original);state.events=[];const saved=copy(state.work.find(w=>w.id===id)),memory=new Map();let captured;
  assert.equal(saved.operationState.calls.at(-1).replyRef,'c2c553eba4172f43bd223299d205c1515c912e16e2a589392431e1c65befbac1');
  const previous=await get(saved.operationState.calls.at(-1).requestRef);
  const oldInputs=previous.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const oldHistory=oldInputs.priorInvestigationEvidence.value.controlReturns;
  assert(oldHistory.some(x=>x.originalQuestion?.instruction?.includes('Correct ONLY')),'Actual old command must be present in the saved failing prompt');
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e24-history-context',
    laboratory:{labDescriptor:()=>copy(saved.inputs.tools.value.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},onRequest:async request=>{
      captured=copy(request);await fs.writeFile(path.join(out,'request.json'),JSON.stringify(request,null,2)+'\n');
      throw Object.assign(new Error('E24_CAPTURE_ONLY'),{code:'E24_CAPTURE_ONLY'});
    },deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  await run.advance({concurrency:1}).catch(error=>{if(error.code!=='E24_CAPTURE_ONLY')throw error;});
  assert(captured,'The same Product Run must produce the next actual request');
  const inputs=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const control=inputs.priorInvestigationEvidence.value.controlReturns;
  assert(control.every(x=>x.originalQuestion?.source==='deferred_context'),
    'Historical repair instructions must not remain inline as the new method task');
  const context=captured.promptNodes.find(n=>n.kind==='fact_method_context');
  const entry=state.evidence[context.source.evidenceNumber-1];
  const background=await store.get(entry.artifactRef);
  const at=(obj,pointer)=>pointer.split('/').slice(1).reduce((v,k)=>v[k.replaceAll('~1','/').replaceAll('~0','~')],obj);
  for(let i=0;i<control.length;i++){
    for(const field of ['originalQuestion','unresolvedQuestions','sourceControlDispute']){
      if(!Object.hasOwn(oldHistory[i],field))continue;
      const ref=control[i][field];assert.equal(ref.evidenceNumber,context.source.evidenceNumber);
      assert.deepEqual(at(background.value??background,ref.pointer),oldHistory[i][field]);
    }
    for(const field of ['returnWorkId','ownerWorkId','goalId','resultRef','sourceEvidenceNumber','returnReason','originalBindings'])
      assert.deepEqual(control[i][field],oldHistory[i][field]);
  }
  report.checks.push('旧纠错正文按精确指针保留，当前方法只收其身份/来源/停止原因，不内嵌旧命令');
  for(const key of ['question','originalNecessaryQuestions','currentArmyConfiguration','currentSourceContext'])
    assert.deepEqual(inputs[key],oldInputs[key]);
  assert.deepEqual(captured.promptNodes.find(n=>n.kind==='authorized_inquiry_window'),previous.promptNodes.find(n=>n.kind==='authorized_inquiry_window'));
  const feedback=captured.promptNodes.find(n=>n.kind==='local_contract_feedback');
  assert(feedback,'Current rejected reply still requires correction');
  assert(feedback.errors.some(e=>e.code==='ROSTER_WORKFLOW_NATIVE_SELECTION_MATCH_NOT_UNIQUE'));
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.calls,saved.operationState.calls);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('同Product下一请求保留当前任务/父级义务/原稿/当前错误/旧账，0Provider/Native/生产写');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
