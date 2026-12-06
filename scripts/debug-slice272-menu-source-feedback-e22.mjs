import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {resolveRosterWorkflowNativeSelectionV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-menu-source-feedback-e22-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,requestCaptures:0};
try{
  let state=copy(original);state.events=[]; // Same retained graph; no production edits.
  const work=state.work.find(w=>w.id===id),oldOperation=copy(work.operationState);
  assert.equal(work.status,'needs_model_choice');assert.equal(oldOperation.pending,null);
  const reply=await get(oldOperation.correction.originalReplyRef);
  const selection=JSON.parse(reply.output.stepEdits.upsert[0].step.argumentsJson).selection;
  assert.equal(selection.sourceEvidenceNumber,1472);
  const viewEntry=state.evidence[selection.sourceEvidenceNumber-1],view=await get(viewEntry.artifactRef);
  const entry=state.evidence.find(e=>e.id===view.evidenceId),body=await get(entry.artifactRef);
  assert.equal(body.receipt.phase,'setup');assert.equal(body.receipt.actionSpace.parameterDomains.length,0);
  const artifacts=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async v=>{const ref=hash(v);artifacts.set(ref,copy(v));return ref;}};
  let stop=false,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e22-source-feedback',
    shouldStopReadQuery:()=>stop,onRequest:async request=>{captured=copy(request);report.requestCaptures++;stop=true;
      await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2)+'\n');throw Error('E22_CAPTURE_ONLY');},
    laboratory:{labDescriptor:()=>copy(work.inputs.tools.value.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  let run=await make();await run.advance({concurrency:1});assert(captured,'Same Product Run must capture the current repair request');
  const feedback=captured.promptNodes.find(n=>n.kind==='local_contract_feedback');
  const issue=feedback?.errors.find(e=>e.code==='ROSTER_WORKFLOW_NATIVE_SELECTION_MATCH_NOT_UNIQUE');
  assert(issue,'Original mismatch remains a mismatch');
  assert(issue.detail?.sourceObservation,'Actual repair request loses the selected source state and menu observation');
  const observation=issue.detail.sourceObservation;
  assert.deepEqual(observation.stateRef,body.stateRef);assert.equal(observation.phase,body.receipt.phase);
  assert.equal(observation.round,body.receipt.round);assert.equal(observation.activeSideKey,body.receipt.activeSideKey);
  assert.equal(observation.menuPointer,'/receipt/actionSpace/parameterDomains');
  assert.equal(observation.menuPresent,true);assert.equal(observation.entryCount,0);
  assert.equal(issue.number,selection.sourceEvidenceNumber);
  assert.equal(issue.sourceReference.selectedEvidenceId,viewEntry.id);
  assert.equal(issue.sourceReference.receiptEvidenceId,entry.id);
  assert.equal(issue.sourceReference.receiptArtifactRef,entry.artifactRef);
  assert.deepEqual(issue.detail.match,selection.match);assert.equal(issue.detail.matchCount,0);
  assert.deepEqual(issue.detail.availableIdentities,[]);
  assert.equal(feedback.originalReplyRef,oldOperation.correction.originalReplyRef);
  report.checks.push('真实旧错误经同Product请求刷新，精确空菜单/初始态/原件身份送达，不替换选择');
  const seen=[];
  for(const source of [{workId:entry.id,value:body},{source:'evidence',status:'read',validity:'current',kind:'tool_receipt',pointer:'',evidenceId:entry.id,value:body}]){
    assert.throws(()=>resolveRosterWorkflowNativeSelectionV1({selection},source),error=>{
      assert.equal(error.code,'ROSTER_WORKFLOW_NATIVE_SELECTION_MATCH_NOT_UNIQUE');seen.push(error.detail.sourceObservation);return true;
    });
  }
  assert.deepEqual(seen[0],observation);assert.deepEqual(seen[1],observation);
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.correction,oldOperation.correction);
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.calls,oldOperation.calls);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  const checkpoint=copy(state.work.find(w=>w.id===id).operationState);
  run=await make();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===id).operationState,checkpoint);
  assert.equal(report.requestCaptures,1);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('同源选择器两种来源运输一致拒绝；原错误/费用/稿不改，冷构造不重发');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
