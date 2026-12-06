// Exact D r24 unissued card-identity failure. Engineering injection, no live Provider/Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import * as inventory from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-card-identity-e66-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original),stop=false,mode='capture',captured;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
const target='final-review:r24:component_choices:check:1';
const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native execution');};
const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
let injected;
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e66-card-identity',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:q=>{captured=copy(q);if(mode==='capture')stop=true;},deliberation:{deliberate:async q=>{assert.equal(mode,'inject');assert.equal(q.roleCommunication.workId,target);report.injectedCalls++;return {output:copy(injected),receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,outputHash:hash(injected),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true}};}}});
try{
 const before=original.work.find(w=>w.id===target);assert.equal(before.failure.code,'ROSTER_INVENTORY_SOURCE_UNAVAILABLE');assert.equal(before.failure.dispatchOutcome,'not_dispatched');assert.equal(before.operationState,undefined);
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});
 assert.equal(captured?.roleCommunication.workId,target,'The unissued inventory failure was not recovered to its SAME product work item');
 assert.ok(captured.inventoryVerificationState,'The same product request must reach inventory extraction');
 const iv=captured.inventoryVerificationState,aliases=iv.identityBindings.filter(x=>x.kind==='unique_card_record_alias');assert.equal(aliases.length,3);
 for(const a of aliases){const s=iv.subjects.find(x=>x.handle===a.subject);assert.equal(a.fromInstanceId,s.recordKey);assert.equal(a.toInstanceId,s.cardInstanceId);}
 assert.deepEqual(state.work.find(w=>w.id===target).requestShapeRecoveries[0].originalFailure,before.failure);
 assert.equal(state.draftRef,original.draftRef);await fs.writeFile(out+'/request.json',JSON.stringify(captured));
 report.checks.push('真实未派发失败→同一Product工作项→三张卡唯一别名绑定；原失败/Plan保留');
 const card=iv.subjects.find(s=>s.kind==='card'&&s.recordKey==='tactical_cards:barracks__tech_lab_'),purpose={componentKind:'tactical_card',recordKey:card.recordKey,instanceId:card.recordKey};
 assert.equal(inventory.resolveRosterInventoryComponentSubjectV1({...purpose,instanceId:card.cardInstanceId},iv.subjects)?.subject,card.handle);
 assert.equal(inventory.resolveRosterInventoryComponentSubjectV1(purpose,[...iv.subjects,{...card,handle:'duplicate',cardInstanceId:'other'}]),null);
 assert.equal(inventory.resolveRosterInventoryComponentSubjectV1({...purpose,instanceId:'invented-card'},iv.subjects),null);
 assert.equal(inventory.resolveRosterInventoryComponentSubjectV1({...purpose,instanceId:iv.subjects.find(s=>s.kind==='card'&&s.handle!==card.handle).cardInstanceId},iv.subjects),null);
 const passage=iv.passages.find(p=>p.boundSubject===card.handle&&p.text.includes('45 vespene'));assert.ok(passage);
 injected={action:'finish',publicReason:'Engineering fixture: verify the known 45-gas card only; all other passages remain explicitly unassessed.',coverage:iv.passages.map(p=>({passageId:p.id,status:p.id===passage.id?'claims':'ambiguous',publicReason:p.id===passage.id?'Exact declared 45 vespene.':'Engineering fixture does not evaluate this separate passage.'})),claims:[{passageId:passage.id,quote:'45 vespene',subject:card.handle,field:'vespeneGasCost',operator:'equals',expectedValueJson:'45'}]};
 mode='inject';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});
 const after=state.work.find(w=>w.id===target),result=await get(after.resultRef);assert.equal(after.status,'evidence_ready');assert.equal(result.value.inventoryVerification.comparisons[0].status,'matched');assert.equal(result.value.inventoryVerification.comparisons[0].cardInstanceId,card.cardInstanceId);assert.equal(result.value.checks[0].verdict,'requires_revision');
 assert.equal(after.operationState.calls.length,1);assert.equal(state.draftRef,original.draftRef);await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result,null,2));
 report.checks.push('规范身份/唯一别名支持，重号/不存在/冲突拒绝；一次明确工程注入核对真实Native费用，其余未知不获批准');
 const saved=copy(after);await make();assert.deepEqual(state.work.find(w=>w.id===target),saved);assert.equal(saved.requestShapeRecoveries.length,1);assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
 report.checks.push('冷恢复同一结果且不重放；生产原断点/费用/Plan未写入');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
