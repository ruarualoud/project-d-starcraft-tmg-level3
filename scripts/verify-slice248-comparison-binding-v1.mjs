import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{gunzipSync}from'node:zlib';import{DatabaseSync}from'node:sqlite';
import{projectStarcraftTmgSubmittedPlanningV1,createStarcraftTmgLiveFlashDecisionPortV1}from'../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import{createSqliteStarcraftTmgLiveDecisionStoreV1}from'../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const[out,mode]=process.argv.slice(2),load=async f=>JSON.parse(gunzipSync(await fs.readFile(out+'/'+f)));
const original=await load('original-record.json.gz'),input=await load('product-input.json.gz'),key=Object.keys(original.decisions).find(k=>original.decisions[k].authority.stateRevision===24),old=original.decisions[key],paid=old.attempts[old.attemptKeys.at(-1)].safeOutput;
const pass=input.spatialActionSpace.finiteActions.find(x=>x.action.actionType==='pass'),report={mode,status:'running',externalCalls:0,checks:[]};let store;

if(mode==='remaining'){
 const boundary=JSON.parse(await fs.readFile(out+'/product-boundary.json','utf8'));
 const earlier=JSON.parse(await fs.readFile(out+'/green-result.json','utf8'));
 assert.equal(earlier.checks.length,1);
 const q=boundary.queries.find(q=>q.request.queryKind==='space.solve_formation').request;
 assert.equal(q.arguments.domainId,paid.recommendedCandidateId);assert.deepEqual(q.arguments.preferredAnchor,{xMilliInches:27000,yMilliInches:3000});
 const filename=out+'/green-product.sqlite';store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});const saved=await store.load(original.scope.scopeKey);store.close();store=null;
 assert.deepEqual(saved.decisions[key].attempts[old.attemptKeys.at(-1)].safeOutput,paid);
 assert.equal(saved.decisions[key].attempts[old.attemptKeys.at(-1)].localPlannerSemanticReplayVersion,'starcraft_tmg_live_planner_shape_normalization_v49_comparison_reference_binding');
 store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await store.load(original.scope.scopeKey),saved);store.close();store=null;
 const final={status:'passed',reusedChecks:earlier.checks,sourceFailure:'green-result.json',outgoingRequest:q,externalCalls:0,paidReplyReused:true,coldReadPassed:true,nativeQueriesReplayed:0,productRerun:false};await fs.writeFile(out+'/remaining-result.json',JSON.stringify(final,null,2));console.log(JSON.stringify(final));process.exit(0);
}
try{
 const projected=projectStarcraftTmgSubmittedPlanningV1(paid,input);
 if(mode==='red'){assert(!projected.candidateComparisons.some(x=>x.candidateId===pass.candidateId));report.checks.push('Original paid Pass comparison has one extra hex character; projection drops its current binding.');}
 else{
  assert(projected.candidateComparisons.some(x=>x.candidateId===pass.candidateId));assert.equal(projected.recommendedCandidateId,paid.recommendedCandidateId);
  const repaired=projected.candidateComparisonReferenceRepairs;assert.equal(repaired.length,1);assert.equal(repaired[0].strategyChanged,false);
  const stale=structuredClone(paid);stale.candidateComparisons.at(-1).candidateId='sc-finite-'+ 'f'.repeat(64);assert.equal(projectStarcraftTmgSubmittedPlanningV1(stale,input).candidateComparisons.at(-1).candidateId,stale.candidateComparisons.at(-1).candidateId);
  const ambiguous=structuredClone(input);const supplied=paid.candidateComparisons.at(-1).candidateId;const alternate=supplied.slice(0,-1);ambiguous.spatialActionSpace.finiteActions.push({...structuredClone(pass),candidateId:alternate});assert.equal(projectStarcraftTmgSubmittedPlanningV1(paid,ambiguous).candidateComparisons.at(-1).candidateId,supplied);
  report.checks.push('Unique current extra-character reference recovered; chosen action/text unchanged; valid-length stale and ambiguous references untouched.');
  const filename=out+'/green-product.sqlite';store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});const db=new DatabaseSync(filename);db.prepare('INSERT INTO sc_live_decision_records(scope_key,revision,record_json,updated_at) VALUES(?,?,?,?)').run(original.scope.scopeKey,original.revision,JSON.stringify(original),original.updatedAt);db.close();
  let queries=[],calls=0;const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:original.providerInteractionMode,profileCandidates:[original.selectedProfile],providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{calls++;return{ok:false,reason:'ENGINEERING_STOP',issue:{code:'ENGINEERING_STOP',severity:'Medium'}};}},promptArtifactStore:{put:({artifact})=>({ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'alias-proof',hash:artifact.promptArtifactHash}}),release:()=>{}},profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async request=>{queries.push(request);throw Error('ENGINEERING_QUERY_BOUNDARY');}}});
  let result;try{result=await port.decide(input)}catch(error){result={thrown:error.message}}
  await fs.writeFile(out+'/product-boundary.json',JSON.stringify({queries,result,calls},null,2));
  assert(queries.some(q=>q.request.queryKind==='space.solve_formation'&&q.request.arguments.preferredAnchor.xMilliInches===27000&&q.request.arguments.preferredAnchor.yMilliInches===3000));
  const saved=await store.load(original.scope.scopeKey);assert.deepEqual(saved.decisions[key].attempts[old.attemptKeys.at(-1)].safeOutput,paid);store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await store.load(original.scope.scopeKey),saved);store.close();store=null;report.calls=calls;report.queryCount=queries.length;report.checks.push('Actual decide consumes original paid reply and dispatches its new formation request; stop at outgoing-query boundary, no fabricated receipt; SQLite cold read preserves raw reply.');
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}finally{store?.close();await fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
