import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
export async function run(c){
 const {D,local,engine,grant,hash,host}=c,scope=c.completed.record.scope;
 const {createStarcraftTmgRoomRuntime}=await local('packages/room-runtime/in-memory-room-v1.mjs');
 const {createStarcraftTmgPlayerSpatialObservationV1:observe}=await local('packages/online-agent-session/player-spatial-observation-v1.mjs');
 const {createSqliteStarcraftTmgMatchDecisionJournalV1:createJournal}=await local('packages/online-agent-session/sqlite-match-decision-journal-v1.mjs');
 const {createStarcraftTmgMatchDecisionContinuityV1:createContinuity}=await local('packages/online-agent-session/match-decision-continuity-v1.mjs');
 const {createStarcraftTmgTurnPlanRuntimeV1:createPlan}=await local('packages/online-agent-session/turn-plan-runtime-v1.mjs');
 const launch=await c.load(path.resolve(c.lab,'../../../../../launch.public.json'));
 const db=new DatabaseSync(path.join(launch.roomDirectory,'hosted-decisions.sqlite'),{readOnly:true});let records;
 try{records=db.prepare('SELECT record_json FROM sc_match_decision_journal WHERE scope_key=? ORDER BY sequence').all(scope.scopeKey).map(r=>JSON.parse(r.record_json));}finally{db.close();}
 const stop=records.findIndex(r=>r.authority?.stateRevision>=23);assert(stop>=0);records=records.slice(0,stop);
 const {createStarcraftTmgSpatialActionQueryRuntimeV1:createQ}=await local('packages/online-agent-session/spatial-action-query-runtime-v1.mjs');
 const prep=async tag=>{
 const env=engine.createEnvelope({...c.env,state:c.arms[tag].state});const isolated={...c.isolated,envelope:env};
 const store={loadRoom:async()=>isolated,createRoom(){throw Error('READONLY')},commit(){throw Error('READONLY')},readJournal(){throw Error('READONLY')},loadReplayBundle(){throw Error('READONLY')},health(){return {ok:true}}};
 const room=createStarcraftTmgRoomRuntime({roomStore:store,authorityEngine:{verifyFrozenDependencies:()=>false}});
 const read=await room.readRoom({roomId:host.roomId,seatToken:host.credentials.player2.seatToken});assert(read.ok);const roomProjection=read.projection,legalSpace=engine.legalSpace(env,{seatAuthority:grant('player2')});
 const spatialObservation=observe({roomProjection,legalSpace});const scene=c.createScene({seatKey:'player2',rulesRuntime:c.bound,roomStore:store});
 const view={roomProjection,legalSpace,spatialObservation};const spatialActionSpace=await scene.actionSpace(view);
 const journal=createJournal({filename:':memory:'});for(const r of records)assert((await journal.append(scope,r)).ok);
 const continuity=createContinuity({journal});const plan=createPlan({decisionContinuity:continuity});const partial={scope,...view,spatialActionSpace};
 const memory=await continuity.observe({...partial,strategySkillSetHash:c.completed.record.strategySkillSnapshot.skillSetHash});
 await plan.hydrate({scope});await plan.dispatch({...partial,command:'observe_state'});const planState=plan.read({scope});assert(planState.plan);journal.close();
 const input={...partial,matchMemory:memory.matchMemory,planState};
 const query=createQ({seatKey:'player2',rulesRuntime:c.bound,rulesQuery:scene.rulesQueryAdapter.query,assertCurrentAuthority:scene.rulesQueryAdapter.assertCurrentAuthority,rulesQueryBatch:scene.rulesQueryAdapter.queryBatch});
 const source=c.evidence.result,receipts=[];
 for(const prev of c.options){const dom=spatialActionSpace.parameterDomains.find(d=>d.pieceId===prev.pieceId&&d.actionType==='deploy');assert(dom);
 const request={queryKind:'space.solve_formation',requestId:'r23-deployment-'+prev.pieceId,arguments:{domainId:dom.domainId,preferredAnchor:source.preferredAnchor,formationObjectives:source.formationIntent.objectives,maximumOptions:1,maximumCandidateAttempts:16,tacticalPurpose:'Compare legal reserve deployments at the same preferred anchor.'}};
 const q=await query.query({...input,request});console.log(tag,'query',prev.pieceId,q.status,q.reason,!!q.result?.formationOptions?.length);assert.equal(q.status,'exact',q.reason);const o=q.result.formationOptions[0];assert.deepEqual(o.canonicalParameters,prev.canonicalParameters);
 const preview=engine.preview({envelope:env,seatAuthority:grant('player2'),proposal:{kind:'parameterized',domainId:dom.domainId,parameters:o.canonicalParameters}});assert(preview.ok,preview.reason);
 receipts.push(q);
 }
 await fs.writeFile(path.join(D,'state',tag+'-input.gz'),gzipSync(JSON.stringify({input,receipts,historyHash:hash(records)})),{mode:0o600});console.log(tag,'input ready',env.stateHash);
 };c.prep=prep;await prep('Near');await prep('Far');return 'wait';
}
