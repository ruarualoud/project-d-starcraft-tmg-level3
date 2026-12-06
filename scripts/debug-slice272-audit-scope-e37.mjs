// Concrete C regression: audit-only removal candidate silently triggered a
// five-minute budget search before its summary. No paid/Native replay.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-audit-scope-e37-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),captured=null,stop=true;
try{
 const audit=state.work.find(w=>w.resultRef==='4d27d7a0afb011fb3672c981e25773683684fa0689fffb263858dba89d6ce9b9');assert(audit);
 const generated=state.work.find(w=>w.id.startsWith('private-budget-recovery:')&&w.inputs.builderRecoverySource?.value?.auditWorkId===audit.id);assert(generated);
 const summary=state.work.find(w=>w.id===audit.id.replace(/:removal-only-audit$/u,':summary'));assert.equal(summary.status,'ready');
 // Isolated pre-discovery projection: remove ONLY the unauthorized derived job
 // and its publications. All paid calls, selected candidate and actual audit stay.
 state.work=state.work.filter(w=>w.id!==generated.id);
 state.evidence=state.evidence.filter(e=>!e.id.includes(generated.id));
 state.events=state.events.filter(e=>!JSON.stringify(e).includes(generated.id));
 report.isolatedProjection={omittedDerivedWorkId:generated.id,sourceAuditRef:audit.resultRef};
 const originalDraft=state.draftRef,auditBefore=copy(audit),receipt=await get(audit.resultRef);
 assert.equal(receipt.value.receipt.summary.mineralUnspent,220);
 const descriptor=state.work.find(w=>w.id===audit.id.slice(0,audit.id.lastIndexOf(':order0:'))).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No unrequested Native/Builder operation');};
 const restore=async ({receipt:r})=>{assert.equal(typeof r.branchStateHash,'string');};
 const lab={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
  labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
  describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
  restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
  restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get,
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e37-audit-only',
  laboratory:lab,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
  deliberation:{deliberate(){report.providerCalls++;assert.fail('Stop before Provider');}}});
 const run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:summary.id});
 assert(!state.work.some(w=>w.id===generated.id),'An audit-only authorization must not enqueue an unrequested builder_branches search');
 report.checks.push('同Product预算剩余220不会自动排入builder_branches；只读审计不是补满预算任务');
 stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:summary.id});
 const assigned=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(assigned?.workId,summary.id);
 assert(JSON.stringify(assigned.inputs).includes('1780'));assert(JSON.stringify(assigned.inputs).includes('220'));
 assert(!assigned.inputs.privateCandidateRecoveryOptions);
 assert.equal(state.draftRef,originalDraft);assert.deepEqual(state.work.find(w=>w.id===audit.id),auditBefore);
 assert.deepEqual(await get(audit.resultRef),receipt);
 const beforeCold=copy(state.work),cold=await make();assert.deepEqual((await cold.inspect()).work,beforeCold);
 assert.equal(report.nativeCalls,0);assert.equal(report.providerCalls,0);
 report.checks.push('实际摘要请求收到原1780/220审计；军表、已付费记录及Native原件不变，冷读取不触发搜索');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/checkpoint.json',JSON.stringify({state,artifacts:[...memory],captured}));
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
