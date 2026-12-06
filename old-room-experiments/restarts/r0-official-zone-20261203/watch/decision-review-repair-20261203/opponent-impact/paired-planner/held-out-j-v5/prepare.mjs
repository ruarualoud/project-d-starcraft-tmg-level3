import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const root=process.cwd(), out=import.meta.dirname;
const local=f=>import(pathToFileURL(path.join(root,f)).href);
const {createStarcraftTmgPrivatePayloadCodec}=await local('packages/room-store/room-store-v1.mjs');
const {loadWave4AgentMatchInputsV1}=await local('scripts/support/wave4-agent-match-host-v1.mjs');
const {createWave4ScopedNativeRuntime}=await local('scripts/support/wave4-turret-room-v1.mjs');
const {createOfficialHumanConfirmedRuntimeV2}=await local('packages/product-composition/official-human-confirmed-runtime-v1.mjs');
const {applyOfficialPhaseInitiativeV1}=await local('packages/rule-atoms/official-phase-initiative-executor-v1.mjs');
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const restart=path.resolve(out,'../../../../..');
const launch=JSON.parse(await fs.readFile(path.join(restart,'launch.public.json'),'utf8'));
const host=JSON.parse(await fs.readFile(path.join(launch.roomDirectory,'host.private.json'),'utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});
const db=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true,timeout:15000});
const row=db.prepare('SELECT state_revision,aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId);db.close();assert.equal(row.state_revision,29);
const env=codec.decode(row.aggregate_cipher,'room:'+host.roomId+':aggregate').envelope;
assert.equal(env.stateHash,'1d40e4afe0d046cf3389c349c384a53c5f7125a5ef95cbf994143463cb668ab8');assert.equal(hash(env.state),env.stateHash);
const initial=codec.decode(row.initial_envelope_cipher,'room:'+host.roomId+':initial-envelope');assert.equal(initial.stateRevision,0);



const {gzipSync}=await import('node:zlib');
const publicFile=(name,data)=>fs.writeFile(path.join(out,name),JSON.stringify(data,null,2));
const {projectStarcraftTmgFiniteActionV1}=await local('packages/authoritative-engine/transition-v1.mjs');
const {createStarcraftTmgRoomRuntime}=await local('packages/room-runtime/in-memory-room-v1.mjs');
const {createStarcraftTmgPlayerSpatialObservationV1:observe}=await local('packages/online-agent-session/player-spatial-observation-v1.mjs');
const {createStarcraftTmgSceneQueryServiceV1:createScene}=await local('packages/online-agent-session/scene-query-service-v1.mjs');
const {publishWave4DualAuthoredSimulation:assemble}=await local('scripts/support/wave4-dual-authored-simulation-release.mjs');
const {bindOfficialReleaseRulesRuntimeV2:bind}=await local('packages/source-data/official-release-context-v2.mjs');
const {createSqliteStarcraftTmgMatchDecisionJournalV1:createJournal}=await local('packages/online-agent-session/sqlite-match-decision-journal-v1.mjs');
const {createStarcraftTmgMatchDecisionContinuityV1:createContinuity}=await local('packages/online-agent-session/match-decision-continuity-v1.mjs');
const {createStarcraftTmgTurnPlanRuntimeV1:createPlan}=await local('packages/online-agent-session/turn-plan-runtime-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const source=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true,timeout:15000});
const cp=n=>codec.decode(source.prepare('SELECT checkpoint_cipher FROM sc_checkpoints WHERE room_id=? AND state_revision=?').get(host.roomId,n).checkpoint_cipher,'room:'+host.roomId+':checkpoint:'+n);
const world=codec.decode(row.aggregate_cipher,'room:'+host.roomId+':aggregate');
const ledger=new DatabaseSync(path.join(launch.roomDirectory,'player1/live-decisions.sqlite'),{readOnly:true,timeout:15000});
const seatRecord=decode(ledger.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);ledger.close();

const {normalizeAuthorityState}=await local('packages/authoritative-engine/transition-v1.mjs');
const {gunzipSync}=await import('node:zlib');
const load=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const unpack=async file=>JSON.parse(gunzipSync(await fs.readFile(file)));
const save=async (n,s)=>fs.writeFile(path.join(out,n),gzipSync(JSON.stringify(s)),{mode:0o600});
const sourceD=await unpack(path.resolve(out,'../first-prompt-paired-v1/D.state.private.gz'));
const canonical=id=>structuredClone(sourceD.log.find(l=>l.action?.actionType==='deploy'&&l.action.pieceId===id).action.spatialPlan.canonicalParameters);
const release=await assemble({root,directory:path.join(out,'local-release')});
assert.equal(release.manifest.manifestHash,env.matchBinding.releaseBinding.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const bound=bind({context,runtime:context.resources.rulesRuntime.create({state:initial.state})});
const seat='player1', enemy='player2', hero='player1-exact-repair-2', foe='alarak';
const authority=(s,r)=>({matchBindingHash:env.matchBindingHash,stateHash:hash(s),stateRevision:r,sideKey:s.activeSideKey});
function menu(s){return bound.enumerate(s,{sideKey:s.activeSideKey,matchBinding:env.matchBinding});}
function finite(s,r,m,type,to,piece){const c=m.candidates.find(c=>c.isEnabled&&c.actionType===type&&(!to||c.chosenFirstActorSideKey===to||c.sourceAction?.chosenFirstActorSideKey===to)&&(!piece||c.pieceId===piece));
if(!c)throw Error('missing '+type+' '+to+' '+piece+':'+m.candidates.filter(x=>x.isEnabled).map(c=>[c.actionType,c.chosenFirstActorSideKey,c.pieceId]));
return {action:projectStarcraftTmgFiniteActionV1(c,authority(s,r)).action,domain:null};}
function params(s,m,type,piece,p){const domain=m.parameterDomains.find(c=>c.actionType===type&&c.pieceId===piece);
if(!domain)throw Error('missing domain '+type+' '+piece+':'+m.parameterDomains.map(d=>[d.actionType,d.pieceId])); 
return {action:bound.instantiate(s,domain,p,{matchBinding:env.matchBinding}).action,domain};}
function advance(s,r,{action,domain}){const t=bound.apply(s,action,{postRevision:r+1,canonicalPath:null,parameterDomain:domain,matchBinding:env.matchBinding,chanceReveals:null});assert.ok(t.ok);const next=structuredClone(t.state);next.gameClock={schemaVersion:'starcraft_tmg_game_clock_v1',round:next.round,phase:next.phase,transition:r+1};return normalizeAuthorityState(next,r+1);}

try {
const arm='J', scope=seatRecord.scope;
let state=initial.state,proof=[];let start=0;try{const part=await unpack(path.join(out,"partial.private.gz"));state=part.state;proof=part.proof;start=proof.length;}catch(e){if(e.code!=="ENOENT")throw e;}
for(let r=start;r<18 && state.phase!=="assault";r++){const m=menu(state);let v;console.log("options",r,state.activeSideKey,JSON.stringify({domains:m.parameterDomains.map(d=>[d.actionType,d.pieceId]),finite:m.candidates.map(c=>[c.actionType,c.isEnabled,c.disabledReason]).slice(0,20)}));
 if(r===0)v=finite(state,r,m,'resolve_mission_start_of_round');
 if(r===1)v=finite(state,r,m,'choose_first_actor',seat);
 if(r===2||r===4){const piece=r===2?hero:foe;const p=canonical(piece);const x=r===2?37100:25800;p.entryAlongEdgeMilliInches=x;Object.assign(p.path[0],{xMilliInches:x,yMilliInches:r===2?35212:35200});v=params(state,m,'deploy',piece,p);}
 if(r===3||r===5)v=params(state,m,'finish_activation',r===3?hero:foe,{});
 if(r>=6){const domain=m.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');v=domain?{action:bound.instantiate(state,domain,{},{matchBinding:env.matchBinding}).action,domain}:finite(state,r,m,'pass');}
 state=advance(state,r,v);proof.push({revision:r+1,action:v.action.actionType,actor:v.action.sideKey,piece:v.action.pieceId,stateHash:hash(state)});
 if(r<=1){const original=Object.values(seatRecord.decisions).find(c=>c.authority.stateRevision===r+1);assert.equal(hash(state),original.authority.stateHash,'signed prefix at '+(r+1));}
 await save("partial.private.gz",{state,proof});console.log(JSON.stringify(proof.at(-1)));}
assert.equal(state.phase,'assault');assert.equal(state.firstPlayerSideKey,seat);assert.equal(state.activeSideKey,seat);
await save('J.state.private.gz',state);
const revision=proof.length;const isolated=structuredClone(world);isolated.envelope.state=state;isolated.envelope.stateHash=hash(state);isolated.envelope.stateRevision=revision;isolated.stateRevision=revision;
const store={loadRoom:async()=>isolated,createRoom(){throw Error('READONLY')},commit(){throw Error('READONLY')},readJournal(){throw Error('READONLY')},loadReplayBundle(){throw Error('READONLY')},health(){return{ok:true}}};
const room=createStarcraftTmgRoomRuntime({roomStore:store,authorityEngine:{verifyFrozenDependencies:()=>false}});const rr=await room.readRoom({roomId:host.roomId,seatToken:host.credentials.player1.seatToken});assert.ok(rr.ok);const roomProjection=rr.projection;
const legal=bound.enumerate(state,{sideKey:seat,includeDisabled:true,matchBinding:env.matchBinding});const a=authority(state,revision);const finiteActions=legal.candidates.map(c=>projectStarcraftTmgFiniteActionV1(c,a)).filter(Boolean).sort((a,b)=>a.action.chosenFirstActorSideKey.localeCompare(b.action.chosenFirstActorSideKey));assert.equal(finiteActions.length,2);assert.equal(legal.parameterDomains.length,0);
const fields={...legal,...a,roomId:host.roomId,finiteActions};const legalSpace={...fields,legalSpaceHash:hash(fields)};const spatialObservation=observe({roomProjection,legalSpace});const scene=createScene({seatKey:seat,rulesRuntime:bound,roomStore:store});const viewInput={roomProjection,legalSpace,spatialObservation};const spatialActionSpace=await scene.actionSpace(viewInput);
const history=new DatabaseSync(path.join(launch.roomDirectory,'hosted-decisions.sqlite'),{readOnly:true,timeout:15000});const journalRows=history.prepare('SELECT record_json FROM sc_match_decision_journal WHERE scope_key=? ORDER BY sequence').all(scope.scopeKey).map(r=>JSON.parse(r.record_json));history.close();
const boundary=journalRows.findIndex(r=>r.authority?.stateRevision>=2);const branchHistory=boundary<0?journalRows:journalRows.slice(0,boundary);assert.ok(branchHistory.length);
const journal=createJournal({filename:':memory:'});for(const r of branchHistory)assert.ok((await journal.append(scope,r)).ok);const continuity=createContinuity({journal}),plan=createPlan({decisionContinuity:continuity});const input={scope,...viewInput,spatialActionSpace};const memory=await continuity.observe({...input,strategySkillSetHash:seatRecord.strategySkillSnapshot.skillSetHash});await plan.hydrate({scope});await plan.dispatch({...input,command:'observe_state'});const planState=plan.read({scope});assert.ok(planState.plan);journal.close();
await save('J.input.private.gz',{...input,matchMemory:memory.matchMemory,planState});
await publicFile('fixtures.public.json',{roomId:host.roomId,sourceRevision:29,revision,sourceStateHash:env.stateHash,boardReports:[{arm,proof,historyThrough:1,sharedHistoryHash:hash(branchHistory),planHash:planState.plan.planHash,stateHash:hash(state),viewHash:spatialObservation.observationHash,firstActor:seat,visible:spatialObservation.units.filter(u=>u.onMap||[hero,foe].includes(u.unitId)).map(u=>({id:u.unitId,name:u.unitName,side:u.sideKey}))}]});
} finally {source.close();release.close();}
