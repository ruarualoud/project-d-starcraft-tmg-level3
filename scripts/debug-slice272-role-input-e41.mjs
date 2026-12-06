// Reproduce C's repeated full lineage/capability inputs in the real Product
// preparation path; never call a provider, execute Native, or mutate production.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const originalRequest=JSON.parse(await fs.readFile(source+'/artifacts/24aedc556367344de1d390d3eaaa07e30fc484bde4585be7e5573cfc2b4ba077.json','utf8'));
const priorAssignment=originalRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const work=original.work.find(w=>w.id===priorAssignment.workId);
assert(work,'Original C author work required');
const out=await fs.mkdtemp(root+'/build/slice272-role-input-e41-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),captured,stop=false;
try{
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder or draft mutation');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e41-role-input',shouldStopReadQuery:()=>stop,laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    onRequest:request=>{captured=copy(request);stop=true;}});
  const run=await make();
  const id='e41-offline-original-author';
  await run.requestDecision({id,question:copy(work.inputs.question.value),inputs:copy(work.inputs)});
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  assert.equal(captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.workId,id);
  const request=copy(captured),assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  await fs.writeFile(out+'/author-request.json',JSON.stringify(request)+'\n');
  report.inputCharacters=encodeRosterProviderInputV1(request).input.length;
  report.originalSavedInputCharacters=encodeRosterProviderInputV1(originalRequest).input.length;
  const graphs=['decisionEvidenceDirectory','retainedDecisionEvidenceDirectory'];
  for(const key of graphs){
    const input=assignment.inputs[key];
    assert.equal(input?.value?.schema,'roster_evidence_lineage_navigation_v1',key+' must be navigation, not the complete historical graph');
    assert.equal(input.bodyRead,false);
    const published=state.evidence.find(e=>e.id===input.evidenceId);
    assert(published);const full=await get(published.artifactRef);
    assert.equal(full.entries.length,input.value.entryCount);assert.equal(full.edges.length,input.value.edgeCount);
    assert.deepEqual(full.roots,input.value.roots);assert.deepEqual(full.unresolvedReferences,input.value.unresolvedReferences);
    // Exercise the ordinary product consumer with a real registered source,
    // not just store.get or a hand-built request.
    const readId='e41-offline-read-'+key;
    await run.requestDecision({id:readId,question:'Read the exact registered graph entry; no strategy mutation.',
      inputs:{graphEntry:{source:'evidence',id:published.id,pointer:'/entries/0'}}});
    stop=false;captured=null;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:readId});
    const readInput=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.graphEntry;
    assert.deepEqual(readInput.value,full.entries[0]);
    report.checks.push(key+': 原图持久化且同Product消费者精确读回');
  }
  for(const key of ['wholeDraft','decisionValueReview','priorAuthorDecision','priorDecisionProposal','requirements']){
    const expected=key==='requirements'?null:priorAssignment.inputs[key];
    if(expected)assert.deepEqual(assignment.inputs[key].value,expected.value,key+' must not lose current decision context');
    else assert(assignment.inputs[key]?.value,'Current requirements remain present');
  }
  const capability=assignment.inputs.currentToolCapabilities.value.nativeInterventions;
  const choice=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract').choiceSource;
  assert(!Array.isArray(capability.definitions),'Do not send the same Native definition index twice');
  for(const field of ['definitions','purchasableUpgrades']){
    assert.equal(capability[field].rowCount,choice[field].length);
    const previous=originalRequest.promptNodes.find(n=>n.kind==='comparison_redesign_contract').choiceSource[field];
    assert.deepEqual(choice[field].map(({sourceContract,...row})=>row),previous);
    for(const row of choice[field]){
      const entry=request.roleCommunication.evidenceNumbers.find(e=>e.number===row.sourceContract.evidenceNumber);
      assert(entry);const full=await get(entry.artifactRef);
      const raw=row.sourceContract.pointer.split('/').slice(1).reduce((v,k)=>v[k],full);
      const identity=field==='definitions'?'definitionId':'purchasableUpgradeProfileId';
      assert.equal(raw[identity],row[identity]);
    }
  }
  // Exact shared data may collapse; a changed source must never be silently
  // declared equivalent. Use the same actual captured request for this case.
  const {prepareRosterRoleSourceNavigationV1}=await import('../packages/roster-strategist/roster-role-communication-v1.mjs');
  const mismatch=copy(originalRequest);
  mismatch.promptNodes.find(n=>n.kind==='comparison_redesign_contract').choiceSource.rulesRuntimeHash+='-different';
  const projected=await prepareRosterRoleSourceNavigationV1({request:mismatch,directory:[],publishContext:async()=>null});
  assert.deepEqual(projected.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentToolCapabilities,
    mismatch.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentToolCapabilities);
  const cold=await make(),coldState=await cold.inspect();assert.equal(coldState.draftRef,original.draftRef);
  for(const w of original.work)assert.deepEqual(coldState.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('完整Plan/当前审核/原选择保留；重复候选单一索引、每项原件可读；跨规则不折叠；冷读取保留旧账与稿');
  if(process.argv[2]){
    const before=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
    report.sameProductBeforeCharacters=before.inputCharacters;
    report.sameProductReduction=1-report.inputCharacters/before.inputCharacters;
    assert(report.inputCharacters<before.inputCharacters,'The same product input must actually shrink');
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
