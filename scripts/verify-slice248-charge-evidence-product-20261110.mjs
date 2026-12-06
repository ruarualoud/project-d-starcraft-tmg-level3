import fs from 'node:fs';
import path from 'node:path';
import z from 'node:zlib';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1,planStarcraftTmgChargePathEvidenceReviewV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const seed=JSON.parse(z.gunzipSync(fs.readFileSync(path.resolve(out,'../charge-seed.json.gz'))));
const choice=seed.record.decisions[seed.choiceKey],a=choice.authority;
if(process.argv.includes('--native')){
seed.record.providerInteractionMode='native_tools';
const at=choice.attempts[choice.attemptKeys[1]];
at.safeOutput={providerTurn:{kind:'tool_calls',toolCalls:at.safeOutput.query_requests.requests.map(q=>({callId:q.requestId,name:'query_spatial_rules',arguments:{requestId:q.requestId,queryKind:q.queryKind,argumentsJson:JSON.stringify(q.arguments)}}))}};
}
const space={authority:seed.receipts[0].authority,actionSpaceHash:a.spatialActionSpaceHash,finiteActions:choice.actionIndex.filter(e=>e.kind==='finite').map(e=>({candidateId:e.id,action:e.action})),parameterDomains:choice.actionIndex.filter(e=>e.kind==='parameterized').map(e=>e.action)};
const input={scope:seed.record.scope,roomProjection:{room:{roomId:a.roomId,stateRevision:a.stateRevision,stateHash:a.stateHash},matchBinding:{bindingHash:a.matchBindingHash},viewer:{seatKey:a.seatKey},state:{phase:'assault',round:2,pieces:[],markers:[],terrain:[]}},legalSpace:{roomId:a.roomId,matchBindingHash:a.matchBindingHash,stateRevision:a.stateRevision,stateHash:a.stateHash,legalSpaceHash:a.legalSpaceHash,actions:[]},spatialActionSpace:space,spatialObservation:{observationHash:a.spatialObservationHash,units:[],offTableUnits:[],terrain:[]}};
// Tests the real product scheduler with original paid reply/Rules receipts;
// no Rules calculations are mocked as new evidence. Scene rendering is outside
// this handoff proof, so only the original authoritative identity is needed.
let store,queries=0,localCalls=0,prompt,interrupt=true;
const report={status:'running',checks:[],modelCalls:0,originalWrites:0};
const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
function port(){return createStarcraftTmgLiveFlashDecisionPortV1({profileCandidates:[seed.record.selectedProfile],providerInteractionMode:seed.record.providerInteractionMode,providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{localCalls++;return {ok:false,reason:'ISOLATED_PROMPT_BOUNDARY'};}},promptArtifactStore:{put:({artifact})=>{prompt=structuredClone(artifact);return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'isolated-prompt',hash:artifact.promptArtifactHash}};},release(){}},profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async req=>{queries++;const r=seed.receipts.find(r=>r.queryKind===req.request.queryKind);assert(r,'unexpected query '+req.request.queryKind);return structuredClone(r);}},store:{durability:'sqlite',load:k=>store.load(k),commit:async(k,expected,next)=>{const r=await store.commit(k,expected,next);assert(r.ok,r.reason);if(interrupt&&next.decisions[seed.choiceKey].queryReceipts.length===2){interrupt=false;throw new Error('INJECTED_PROCESS_EXIT_AFTER_RECEIPT_COMMIT');}return r;}}});}
try{
store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:out+'/decision.sqlite'});assert((await store.commit(seed.record.scope.scopeKey,null,seed.record)).ok);
try{await port().decide(input);}catch(e){assert.match(e.message,/INJECTED_PROCESS_EXIT_AFTER_RECEIPT_COMMIT/);}
let persisted=await store.load(seed.record.scope.scopeKey);
assert.equal(queries,2);assert.equal(localCalls,0);assert.deepEqual(persisted.decisions[seed.choiceKey].queryReceipts,seed.receipts);assert.deepEqual(persisted.decisions[seed.choiceKey].plannerEvidenceReceiptHashes,[]);
report.checks.push('outer_decide_consumes_original_paid_query_reply_and_commits_evidence_boundary');save();
store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:out+'/decision.sqlite'});
const result=await port().decide(input);
assert.equal(localCalls,1,'exactly one Planner boundary capture, got '+result.reason);assert.equal(queries,2,'cold resume must not repeat Rules queries');
assert.equal(prompt.nodes.find(n=>n.nodeId==='agent-stage')?.content.stage,'planning');
const text=JSON.stringify(prompt);assert(text.includes('occupied_cross_section_distance_shortfall'));assert(text.includes('player2-adept-7-model-1'));
persisted=await store.load(seed.record.scope.scopeKey);const after=persisted.decisions[seed.choiceKey];assert.equal(after.chargePathReviewHistory.length,1);assert.equal(after.stage,'planning');assert.equal(after.plannerResult,null);assert.deepEqual(after.currentPlan,choice.currentPlan);assert.deepEqual(after.failedPlannerResults.at(-1).plannerResult,choice.plannerResult);assert.equal(after.unavailableCandidateIds.length,0);for(const k of choice.attemptKeys)assert.deepEqual(after.attempts[k],choice.attempts[k]);
report.checks.push('cold_outer_entry_returns_new_exact_fact_and_preserved_plan_to_Planner_once');save();
const proposal={kind:'parameterized',domainId:seed.receipts[0].result.domainId,parameters:seed.receipts[0].result.canonicalParameters};
const base={spatialActionSpace:space,proposal,queryReceipts:seed.receipts,previousQueryReceipts:[]};
assert.equal(planStarcraftTmgChargePathEvidenceReviewV1({...base,previousQueryReceipts:seed.receipts}),null);
assert.equal(planStarcraftTmgChargePathEvidenceReviewV1({...base,history:after.chargePathReviewHistory}),null);
assert.equal(planStarcraftTmgChargePathEvidenceReviewV1({...base,proposal:{...proposal,parameters:{...proposal.parameters,leadingModelId:'player2-adept-7-model-2'}}}),null);
const stale=structuredClone(seed.receipts);stale[0].authority.stateRevision--;
assert.equal(planStarcraftTmgChargePathEvidenceReviewV1({...base,queryReceipts:stale}),null);
report.checks.push('known_duplicate_other_leader_stale_facts_do_not_trigger_new_replan');
fs.writeFileSync(out+'/planner-handoff-prompt.json',JSON.stringify(prompt,null,2),{mode:0o600});
report.status='passed';report.localBoundaryCaptures=localCalls;report.recordedQueriesConsumed=queries;
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{store?.close();save();console.log(JSON.stringify(report));}
