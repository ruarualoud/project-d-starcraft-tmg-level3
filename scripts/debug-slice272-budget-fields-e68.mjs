// Reproduce D's real remaining-gas extraction; use the same product workflow with explicit engineering injection.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterInventoryClaimsV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {projectRosterBuilderAuditNumericFactsV1} from '../packages/roster-strategist/roster-builder-candidate-facts-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-budget-fields-e68-'),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
const readOriginal=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse),bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original),stop=false,mode='capture',captured;
const target='final-review:r24:component_choices:check:1',before=original.work.find(w=>w.id===target),call=before.operationState.calls.at(-1),request=await readOriginal(call.requestRef),reply=await readOriginal(call.replyRef);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):readOriginal(ref),store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
 const native=await get(request.inventoryVerificationState.source.artifactRef),facts=projectRosterBuilderAuditNumericFactsV1({value:native,evidence:{...request.inventoryVerificationState.source,id:request.inventoryVerificationState.source.evidenceId,number:request.inventoryVerificationState.source.evidenceNumber}});
 assert.deepEqual(facts.budget?.vespeneUnspent,{numerator:900,denominator:10},'Native remaining gas must retain its exact rational representation');assert.equal(facts.budget.vespeneSpent,110);assert.deepEqual(facts.budget.vespeneLimit,{numerator:2000,denominator:10});
 const wrong=projectRosterInventoryClaimsV1({request,output:reply.output});assert.ok(wrong.errors.some(e=>e.code==='inventory_resource_accounting_field'),'Unspent quote must return to extractor, not accuse the Plan of an inventory contradiction');assert.equal(wrong.verification,null);
 report.checks.push('真实Native余额90/已花110/上限200完整保留；真实错提取回提取角色，不产生作者伪矛盾');
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native execution');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 let injected;
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e68-budget',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:q=>{captured=copy(q);if(mode==='capture')stop=true;},deliberation:{deliberate:async q=>{assert.equal(mode,'inject');assert.equal(q.roleCommunication.workId,target);report.injectedCalls++;return {output:copy(injected),receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,outputHash:hash(injected),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true}};}}});
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});assert.equal(captured?.roleCommunication.workId,target);
 assert.equal(captured.inventoryVerificationState.values.roster.vespeneUnspent,90);assert.equal(captured.inventoryVerificationState.values.roster.vespeneLimit,200);assert.ok(captured.responseFormat.schema.properties.claims.items.properties.field.enum.includes('vespeneUnspent'));
 assert.ok(captured.promptNodes.find(n=>n.kind==='inventory_claim_extraction').fieldSemantics.resourceBudget.vespeneUnspent);
 assert.equal(state.work.find(w=>w.id===target).operationState.consecutiveCorrections,before.operationState.consecutiveCorrections);
 await fs.writeFile(out+'/request.json',JSON.stringify(captured));
 injected=copy(reply.output);const gas=injected.claims.find(c=>c.quote==='The 90 unspent vespene');assert.ok(gas);gas.field='vespeneUnspent';
 const parsed=projectRosterInventoryClaimsV1({request:captured,output:injected});assert.deepEqual(parsed.errors,[]);assert.equal(parsed.output.checks[0].verdict,'supported');const comparison=parsed.verification.comparisons.find(c=>c.field==='vespeneUnspent');assert.equal(comparison.actual,90);assert.equal(comparison.nativePointer,'/audit/armyResourceBudgetResult/vespeneUnspent');
 const genuine=copy(injected);genuine.claims.find(c=>c.field==='vespeneUnspent').expectedValueJson='91';const bad=projectRosterInventoryClaimsV1({request:captured,output:genuine});assert.equal(bad.output.checks[0].verdict,'requires_revision');
 for(const [quote,field,wrongField]of [['remaining minerals','mineralUnspent','mineralSpent'],['spent vespene','vespeneSpent','vespeneUnspent'],['剩余气体','vespeneUnspent','vespeneSpent']]){
  const req=copy(captured),o=copy(injected);req.inventoryVerificationState.passages[0].text=quote;o.claims=o.claims.filter(c=>c.passageId!=='passage0');o.claims.push({passageId:'passage0',quote,subject:'roster',field:wrongField,operator:'equals',expectedValueJson:'90'});assert.ok(projectRosterInventoryClaimsV1({request:req,output:o}).errors.some(e=>e.code==='inventory_resource_accounting_field'&&e.expectedField===field));
 }
 report.checks.push('同Product当前停点生成新预算合同；原纠错计数不重置；余额正确匹配，真实数值矛盾及明确字段误选仍拒绝');
 stop=false;mode='inject';run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});
 const after=state.work.find(w=>w.id===target),result=await get(after.resultRef);assert.equal(after.status,'evidence_ready');assert.equal(result.value.checks[0].verdict,'supported');assert.equal(after.operationState.calls.length,before.operationState.calls.length+1);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,original.acceptanceGranted);
 await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result,null,2));const saved=copy(after);await make();assert.deepEqual(state.work.find(w=>w.id===target),saved);assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);assert.deepEqual(await readOriginal(call.replyRef),reply);
 report.checks.push('明确工程注入→Host真实预算核对→保存→冷恢复；原断点/回复/Plan不变，零真实调用');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
