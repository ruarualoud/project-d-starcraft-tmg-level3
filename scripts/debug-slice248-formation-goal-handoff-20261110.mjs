import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {decodeStarcraftTmgLiveDecisionRecordV1,createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const source='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-daelaam';
const report={status:'running',checks:[],modelCalls:0,originalWrites:0};const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));let db;
try {
 const retainReviewed=process.argv.includes('--retain-reviewed');
 const sourceDb=new DatabaseSync(retainReviewed?'build/systematic-repair-20261110/terminal-engineering/formation-green/decision.sqlite':source+'/seats/player1/provider/live-decisions.sqlite',{readOnly:true});
 const record=decodeStarcraftTmgLiveDecisionRecordV1(sourceDb.prepare('select record_json from sc_live_decision_records limit 1').get().record_json);sourceDb.close();
 const choice=Object.values(record.decisions).find(d=>d.authority.stateRevision===216);assert(choice);
 if(retainReviewed)choice.plannerResult=structuredClone(choice.formationGoalReviews.at(-1).plannerResult);
 // Isolated step boundary immediately before the old Action submission. Keep
 // the paid Planner and real tool evidence, never touch the source store.
 record.decisions={[choice.choiceKey]:choice};choice.status='generating';choice.stage='action';choice.completedDecision=null;
 const changedIntent=process.argv.includes('--changed-intent');
 if(changedIntent)choice.plannerResult.formationSearchRequest.preferredAnchor.xMilliInches-=1000;
 const retained=choice.attemptKeys.filter(k=>choice.attempts[k].stage!=='action');choice.attempts=Object.fromEntries(retained.map(k=>[k,choice.attempts[k]]));choice.attemptKeys=retained;choice.processedAttemptKeys=(choice.processedAttemptKeys||[]).filter(k=>retained.includes(k));
 const step=JSON.parse(zlib.gunzipSync(fs.readFileSync(source+'/training/steps/000216.json.gz')));const a=choice.authority;
 const roomProjection={room:{roomId:a.roomId,stateRevision:216,stateHash:a.stateHash},matchBinding:{bindingHash:a.matchBindingHash},viewer:{seatKey:'player1'},state:step.actorInput.viewerState};
 const legalSpace=step.actorInput.legalSpace;
 const input={scope:record.scope,retryApproved:true,planState:{plan:choice.currentPlan},roomProjection,legalSpace,
 spatialObservation:{...createStarcraftTmgPlayerSpatialObservationV1({roomProjection,legalSpace}),observationHash:a.spatialObservationHash},
 spatialActionSpace:{authority:a,actionSpaceHash:a.spatialActionSpaceHash,finiteActions:choice.actionIndex.filter(x=>x.kind==='finite').map(x=>({candidateId:x.id,action:x.action})),parameterDomains:choice.actionIndex.filter(x=>x.kind==='parameterized').map(x=>x.action)}};
 db=new DatabaseSync(out+'/decision.sqlite');const store=createSqliteStarcraftTmgLiveDecisionStoreV1({database:db});
 db.prepare('insert into sc_live_decision_records(scope_key,revision,record_json,updated_at) values(?,?,?,?)').run(record.scope.scopeKey,record.revision,JSON.stringify(record),record.updatedAt);
 let captured;const forbidden=async()=>{throw Error('NO_EXTERNAL_REQUEST_ALLOWED');};
 const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],providerSupervisor:{sendTurn:forbidden,readState:forbidden},promptArtifactStore:{put:({artifact})=>{captured=artifact;return {ok:false,reason:'OFFLINE_PROMPT_BOUNDARY'};},release(){}},profileAvailabilityPort:{check:forbidden},strategySkillPort:{resolve:forbidden},spatialQueryPort:{query:changedIntent?async q=>{report.queryCalls=(report.queryCalls||0)+1;report.queriedAnchor=q.request.arguments.preferredAnchor;return {status:'unknown',queryKind:q.request.queryKind,reason:'OFFLINE_QUERY_BOUNDARY',queryReceiptHash:'offline-query-boundary',authority:a};}:forbidden}});
 const outcome=await port.decide(input);assert(captured,JSON.stringify({reason:outcome.reason}));
 report.stage=captured.nodes.find(n=>n.nodeId==='agent-stage')?.content?.stage;
 fs.writeFileSync(out+'/successor-prompt.json',JSON.stringify(captured,null,2));
 if(changedIntent){assert.equal(report.queryCalls,1,'changed computational intent must query new geometry, not reuse the old domain receipt');assert.equal(report.queriedAnchor.xMilliInches,35000);report.checks.push('changed_intent_reaches_new_query_once');report.status='passed';save();console.log(JSON.stringify(report));db.close();process.exit(0);}
 if(retainReviewed){assert.equal(report.stage,'action','Planner may retain a legal formation after factual review');const saved=await store.load(record.scope.scopeKey);assert.equal(saved.decisions[choice.choiceKey].formationGoalReviews.length,1);assert.deepEqual(saved.usage,record.usage);report.checks.push('retained_choice_reaches_action_without_repeat_review_or_new_query');report.status='passed';save();console.log(JSON.stringify(report));db.close();process.exit(0);}
 assert.equal(report.stage,'planning','failed control intent must return actual option facts to Planner before Action');
 const facts=captured.nodes.find(n=>n.nodeId==='formation-goal-review');assert(facts,'typed fact handoff');
 assert(facts.content.targets.some(t=>t.targetId==='mission-marker-3'&&t.allOptionsIneligible));
 report.checks.push('original_paid_planner_and_real_options_return_to_planner');
 const cold=new DatabaseSync(out+'/decision.sqlite',{readOnly:true});const saved=await createSqliteStarcraftTmgLiveDecisionStoreV1({database:cold}).load(record.scope.scopeKey);cold.close();
 assert.equal(saved.decisions[choice.choiceKey].formationGoalReviews.length,1);assert.deepEqual(saved.usage,record.usage);report.checks.push('cold_handoff_and_original_usage_retained');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{db?.close();save();console.log(JSON.stringify(report));}
