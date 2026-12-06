// Actual paid D inventory reply: unquoted composition strings are literal values.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {projectRosterInventoryClaimsV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-inventory-literal-e67-'),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const readOriginal=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse),bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original);
const target='final-review:r24:component_choices:check:1',before=original.work.find(w=>w.id===target),call=before.operationState.calls.at(-1),request=await readOriginal(call.requestRef),reply=await readOriginal(call.replyRef);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):readOriginal(ref),store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
 const projected=projectRosterInventoryClaimsV1({request,output:reply.output});assert.deepEqual(projected.errors,[],'Explicit composition word small should not need another model call');
 const values=projected.projection.filter(p=>p.rule==='literal_composition_string_v1');assert.equal(values.length,7);assert.ok(projected.verification.comparisons.filter(c=>c.field==='compositionKind').every(c=>c.status==='matched'));
 assert.deepEqual(projected.verification.comparisons.filter(c=>c.status!=='matched').map(c=>({field:c.field,expected:c.expected,actual:c.actual})),[{field:'vespeneSpent',expected:90,actual:110}]);
 const sample=reply.output.claims.findIndex(c=>c.field==='compositionKind');
 const quoted=copy(reply.output);quoted.claims[sample].expectedValueJson='"small"';assert.deepEqual(projectRosterInventoryClaimsV1({request,output:quoted}).errors,[]);
 const broken=copy(reply.output);broken.claims[sample].expectedValueJson='"small';assert.ok(projectRosterInventoryClaimsV1({request,output:broken}).errors.some(e=>e.code==='inventory_claim_value_json'));
 const unknown=copy(reply.output);unknown.claims[sample].expectedValueJson='huge';const mismatch=projectRosterInventoryClaimsV1({request,output:unknown});assert.equal(mismatch.errors.length,0);assert.equal(mismatch.output.checks[0].verdict,'requires_revision');
 report.checks.push('真实两次付费回复中的7个字面规模值无歧义解析；规范JSON兼容，坏引号拒绝、未知规模仍按Native判矛盾');
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native execution');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e67-literal-string',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Paid reply must be reused without another Provider call');}}});
 let run=await make();await run.revalidateRoleReply({workId:target,reason:'E67 unambiguous composition string decoding; preserve exact paid output and counters, no Provider repeat'});run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});
 const after=state.work.find(w=>w.id===target),result=await get(after.resultRef);assert.equal(after.status,'evidence_ready');assert.equal(result.value.checks[0].verdict,'requires_revision');assert.ok(result.value.inventoryVerification.comparisons.filter(c=>c.field==='compositionKind').every(c=>c.status==='matched'));assert.deepEqual(after.operationState.calls,before.operationState.calls);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,original.acceptanceGranted);
 await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result,null,2));report.checks.push('同Product原纠错停点重解释原付费回复→Native逐项比较→结果保存；不加调用、不改军表/Plan、未获整体准出');
 const saved=copy(after);await make();assert.deepEqual(state.work.find(w=>w.id===target),saved);assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);assert.deepEqual(await readOriginal(call.replyRef),reply);report.checks.push('冷恢复结果/旧调用不变，原断点与付费原文逐字节保持');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
