// Concrete R1-DS r299: a remaining balance was mistaken for a zero action cost.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {inspectStarcraftTmgSelectedActionResourceClaimsV1 as inspect,
  selectStarcraftTmgPlannerLocalReplayAttemptV1 as select,
  createStarcraftTmgLiveFlashDecisionPortV1 as createPort} from
  '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1 as createStore} from
  '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const [out,mode]=process.argv.slice(2);
const read=async f=>JSON.parse(gunzipSync(await fs.readFile(out+'/'+f)));
const original=await read('original-record.json.gz'), input=await read('product-input.json.gz');
const [key,choice]=Object.entries(original.decisions)[0],attemptKey=choice.attemptKeys.at(-1);
const paid=choice.attempts[attemptKey].safeOutput;
const check=(value,stage='planning')=>inspect({spatialActionSpace:input.spatialActionSpace,
  candidateId:paid.recommendedCandidateId,stage,value});
const report={status:'running',mode,checks:[],realModelCalls:0,originalRoomWrites:0};let store;
try{
 if(mode==='cold'){
  store=createStore({filename:out+'/remaining-product.sqlite'});
  const saved=await store.load(original.scope.scopeKey),c=saved.decisions[key];
  assert.equal(c.stage,'action');
  assert.equal(c.plannerResult.recommendedCandidateId,paid.recommendedCandidateId);
  assert.deepEqual(c.attempts[attemptKey].safeOutput,paid);
  assert.equal(c.semanticCorrectionRounds,choice.semanticCorrectionRounds);
  const expectedUsage={...original.usage,providerCalls:original.usage.providerCalls+1};
  assert.deepEqual(saved.usage,expectedUsage);
  report.checks.push('Cold reopen of already-passed successor; one registered intercepted successor attempt, no paid request, old cost/units/correction count unchanged.');
 }else if(mode==='red'){
  assert.equal(check(paid).status,'contradicted');
  assert.equal(check(paid).contradictions[0].text,paid.publicPlanSummary.calculations[0]);
  report.checks.push('Real paid reply incorrectly rejects paid 1 BM / remaining 0 BM.');
 }else{
  if(mode!=='remaining'){
  assert.equal(check(paid).status,'consistent');
  for(const phrase of ['pays 1 BM, leaving 0 BM for Assault','pays 1 BM; 0 BM remains',
   '支付1生物质，剩余0生物质','resourceCostReduction 0 BM; effectiveResourceCost 1 BM']){
   assert.equal(check({selectedReason:phrase},'action').status,'consistent',phrase);
  }
  for(const phrase of ['Domineering Presence costs 0 BM','0 BM cost for Domineering Presence',
   '无需支付生物质','pays 0 BM, leaving 0 BM']){
   assert.equal(check({selectedReason:phrase},'action').status,'contradicted',phrase);
  }
  assert.equal(select(choice,input,{eligibleAlreadyRevalidatedAttemptKeys:[attemptKey],onlyValid:true}),attemptKey);
  report.checks.push('Paid Planner and balance expressions accepted; explicit false zero costs still rejected.');
  }else report.checks.push('Reused passed claim checks; corrected fixture legalSpace binding only.');
  const filename=out+'/'+mode+'-product.sqlite';store=createStore({filename});
  const db=new DatabaseSync(filename);db.prepare('INSERT INTO sc_live_decision_records(scope_key,revision,record_json,updated_at) VALUES(?,?,?,?)').run(original.scope.scopeKey,original.revision,JSON.stringify(original),original.updatedAt);db.close();
  const sent=[];let prompt;
  const port=createPort({store,providerInteractionMode:original.providerInteractionMode,
   profileCandidates:[original.selectedProfile],providerSupervisor:{readState:async()=>({ok:true}),
    sendTurn:async packet=>{sent.push(packet);throw Error('STOP_AT_NEXT_PROVIDER_BOUNDARY');}},
   promptArtifactStore:{put:({artifact})=>{prompt=artifact;return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'balance-proof',hash:artifact.promptArtifactHash}};},release:()=>{}},
   profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
   spatialQueryPort:{query:async()=>{throw Error('UNEXPECTED_QUERY');}}});
  let result;try{result=await port.decide(input)}catch(e){result={thrown:e.message}}
  const saved=await store.load(original.scope.scopeKey),c=saved.decisions[key];
  await fs.writeFile(out+'/boundary.json',JSON.stringify({result,stage:c.stage,planner:c.plannerResult,sentCount:sent.length},null,2));
  assert.equal(c.plannerResult?.recommendedCandidateId,paid.recommendedCandidateId);
  assert.equal(c.stage,'action');assert.equal(sent.length,1);
  assert.deepEqual(c.attempts[attemptKey].safeOutput,paid);
  assert.equal(c.semanticCorrectionRounds,choice.semanticCorrectionRounds);
  assert.deepEqual(saved.usage,{...original.usage,providerCalls:original.usage.providerCalls+1});
  store.close();store=createStore({filename});assert.deepEqual(await store.load(original.scope.scopeKey),saved);
  report.checks.push('Outer decide consumes paid Planner -> Action request boundary; raw answer, old counters/fees and SQLite cold state preserved.');
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5)};}
finally{store?.close();await fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
