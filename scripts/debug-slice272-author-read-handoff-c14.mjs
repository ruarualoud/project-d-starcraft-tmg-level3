// Actual D r5: a valid compact author command carries an explicit source read.
// Test its existing read/confirm handoff, not model strategy or native legality.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),source=JSON.parse(bytes);
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'/build/slice272-author-read-handoff-c14-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const work=source.work.find(w=>w.id==='product:after-teach:r5:subject-v1');
  assert.equal(work.status,'needs_repair');
  const call=work.operationState.calls.at(-1),request=await read(call.requestRef),reply=await read(call.replyRef);
  assert.equal(call.replyRef,'97bcda58201fb2594a1f31a92de6580aac8ad9c9f68835292e2b70513e8a2bc3');
  assert.equal(reply.output.action,'decide');assert.equal(reply.output.reads.length,1);
  const mapped=projectRosterAuthorCommandV1({request,output:reply.output});
  assert.deepEqual(mapped.errors,[],'explicit decide+read must reach normal source confirmation, not decision-missing correction');
  assert.equal(mapped.output.action,'finish');
  assert.deepEqual(mapped.output.reads,reply.output.reads);
  const {dataQuestions,...decision}=mapped.output.decisions[0];
  assert.deepEqual(decision,reply.output.decision,'do not alter the model-owned choice');
  assert.ok(dataQuestions.length);assert.ok(mapped.projection.some(p=>p.rule==='author_command_pending_source_read_v1'));
  assert.equal(mapped.acceptanceGranted,undefined);
  const noRead=projectRosterAuthorCommandV1({request,output:{...reply.output,reads:[]}});
  assert.deepEqual(noRead.errors,[]);assert.deepEqual(noRead.output.decisions,mapped.output.decisions);
  assert.ok(projectRosterAuthorCommandV1({request,output:{...reply.output,decision:null}}).errors.length);
  assert.ok(projectRosterAuthorCommandV1({request,output:{...reply.output,action:'read'}}).errors.length);
  report.checks.push('actual command preserves explicit reads, choice and ledger; missing/mixed read-only commands still rejected');
  const grant=projectRosterWorkflowSavedSchemaRevalidationV1({state:source,work,reply,request,directory:source.evidence});
  assert.equal(grant?.repairKind,'author_command_pending_source_read');
  assert.equal(grant.providerReplayed,false);assert.equal(grant.finalApprovalGranted,false);
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:source,
    work:{...work,operationState:{...work.operationState,pending:{requestRef:call.requestRef}}},reply,request}),null);
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:{...source,scope:{...source.scope,army:'changed'}},work,reply,request}),null);
  report.checks.push('only the exact completed old failure qualifies; in-flight and stale contexts excluded');
  let state=structuredClone(source);const artifacts=new Map();
  const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},
    get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,structuredClone(value));return ref;}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'author-read-handoff-c14',
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
      restoreHypotheticalBranch:async()=>{},restoreFormationSelectionBranch:async()=>{},restoreProjectedScenarioBranch:async()=>{},restoreNativeActionBranch:async()=>{}},
    builderPort:{evaluateRosterCandidate:()=>{report.nativeCalls++;throw Error('NO_NATIVE');}},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER_DURING_SAVED_READ');}}});
  await run.revalidateRoleReply({workId:work.id,reason:'Concrete compact-command read/confirm wiring fix; exact old paid reply only.'});
  await run.advance({concurrency:1});
  const after=await run.inspect(),current=after.work.find(w=>w.id===work.id);
  assert.equal(current.failure,null,JSON.stringify(current.failure));
  assert.equal(current.status,'needs_model_choice');
  assert.equal(current.operationState.evidenceDelivery.originalReplyRef,call.replyRef);
  assert.equal(current.operationState.evidenceDelivery.conclusionAccepted,false);
  assert.equal(current.operationState.calls.length,work.operationState.calls.length);
  assert.equal(current.operationState.correction,null,'the read must be normal preparation, not a purchased correction');
  assert.equal(current.failureHistory.at(-1).operationState.consecutiveCorrections,work.operationState.consecutiveCorrections);
  assert.equal(after.draftRef,source.draftRef);assert.deepEqual(after.scope,source.scope);
  const reads=current.operationState.evidenceDelivery.reads;
  assert.ok(reads.some(r=>r.evidenceId===source.evidence[298].id&&r.pointer==='/receipt/branches/0/candidateInput'));
  for(const r of reads)assert.equal((await store.get(r.resultRef)).status,'read');
  report.checks.push('real product Run consumes saved reply, fetches actual source, waits for author confirmation; no draft write or paid replay');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.status='passed';report.sourceReplyRef=call.replyRef;report.endEvent=after.events.at(-1)?.sequence;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
