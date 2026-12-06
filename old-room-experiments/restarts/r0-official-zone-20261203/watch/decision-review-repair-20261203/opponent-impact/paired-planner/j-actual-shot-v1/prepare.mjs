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
const menuByState=new WeakMap();function menu(s){if(!menuByState.has(s))menuByState.set(s,bound.enumerate(s,{sideKey:s.activeSideKey,matchBinding:env.matchBinding}));return menuByState.get(s);}
function finite(s,r,m,type,to,piece){const c=m.candidates.find(c=>c.isEnabled&&c.actionType===type&&(!to||c.chosenFirstActorSideKey===to||c.sourceAction?.chosenFirstActorSideKey===to)&&(!piece||c.pieceId===piece));
if(!c)throw Error('missing '+type+' '+to+' '+piece+':'+m.candidates.filter(x=>x.isEnabled).map(c=>[c.actionType,c.chosenFirstActorSideKey,c.pieceId]));
return {action:projectStarcraftTmgFiniteActionV1(c,authority(s,r)).action,domain:null};}
function params(s,m,type,piece,p){const domain=m.parameterDomains.find(c=>c.actionType===type&&c.pieceId===piece);
if(!domain)throw Error('missing domain '+type+' '+piece+':'+m.parameterDomains.map(d=>[d.actionType,d.pieceId])); 
return {action:bound.instantiate(s,domain,p,{matchBinding:env.matchBinding}).action,domain};}
function advance(s,r,{action,domain}){const t=bound.apply(s,action,{postRevision:r+1,canonicalPath:null,parameterDomain:domain,matchBinding:env.matchBinding,chanceReveals:null});assert.ok(t.ok);const next=structuredClone(t.state);next.gameClock={schemaVersion:'starcraft_tmg_game_clock_v1',round:next.round,phase:next.phase,transition:r+1};return normalizeAuthorityState(next,r+1);}

try {
const s=await unpack(path.resolve(out,'../held-out-j-v5/J.state.private.gz')), fixture=await load(path.resolve(out,'../held-out-j-v5/fixtures.public.json'));const rev=fixture.revision;assert.equal(hash(s),fixture.boardReports[0].stateHash);
const rootMenu=menu(s), traces=[];
function brief(m){return {candidates:m.candidates.filter(c=>c.isEnabled).map(c=>[c.actionType,c.pieceId]),domains:m.parameterDomains.map(d=>[d.actionType,d.pieceId])};}
function shots(m,who,target){return m.parameterDomains.filter(d=>d.actionType==='ranged_attack'&&d.pieceId===who&&d.parameterSchema.targetUnitId.enum.includes(target)).map(d=>d.weaponName);}
function pick(s,r,m,type,piece,p){return m.parameterDomains.some(d=>d.actionType===type&&d.pieceId===piece)?params(s,m,type,piece,p||{}):finite(s,r,m,type,null,piece);}
function metrics(s){const a=s.pieces.find(p=>p.id===hero),b=s.pieces.find(p=>p.id===foe);return {hero:[a.xInches,a.yInches],foe:[b.xInches,b.yInches],centerDistance:Math.hypot(a.xInches-b.xInches,a.yInches-b.yInches),heroUsed:a.activatedPhases.assault,active:s.activeSideKey,phase:s.phase,marker:s.firstPlayerSideKey};}
function logStep(label,s,r,v){const t=advance(s,r,v);traces.push({label,postRevision:r+1,action:v.action.actionType,piece:v.action.pieceId,stateHash:hash(t),...metrics(t)});console.log('verified transition',label,t.activeSideKey,t.phase);return t;}
function start(to){return logStep('open-'+to,s,rev,finite(s,rev,rootMenu,'choose_first_actor',to));}
function handoff(st,r,acting,piece){let s=st;for(let i=0;i<8;i++){const m=menu(s),domain=m.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window')||m.parameterDomains.find(d=>s.activeSideKey===acting&&d.actionType==='finish_activation'&&d.pieceId===piece);if(!domain)return [s,r];const action=bound.instantiate(s,domain,{},{matchBinding:env.matchBinding}).action;s=logStep(domain.actionType,s,r++,{domain,action});}throw Error('handoff_budget');}
const openP1=start(seat),openP2=start(enemy),m1=menu(openP1),m2=menu(openP2);
console.log('P1 and P2 menus',JSON.stringify([brief(m1),brief(m2)]));const now=[shots(m1,hero,foe),shots(m2,foe,hero)];assert.deepEqual(now,[[],[]]);
const who=openP2.pieces.find(p=>p.id===foe);let run,runParams;const rd=m2.parameterDomains.find(d=>d.actionType==='run'&&d.pieceId===foe);assert.ok(rd,'missing Alarak run');console.log('run-schema',JSON.stringify(rd.parameterSchema).slice(0,1050));
for(const [x,y] of [[28800,35200]]){const p={leadingModelId:who.models[0].id,placements:[],path:[{xMilliInches:x,yMilliInches:y,elevation:'ground',supportTerrainIds:[],rotationDegrees:0}]};
try{run=params(openP2,m2,'run',foe,p);runParams=p;break;}catch(e){console.log('run-rejected',x,y,e.message.slice(0,160));}}
assert.ok(run,'no bounded Run witness');
let [afterRun,rr]=handoff(logStep('P2 opens and runs',openP2,rev+1,run),rev+2,enemy,foe);
assert.equal(afterRun.activeSideKey,seat);const during=shots(menu(afterRun),hero,foe);assert.deepEqual(during,['Energy Blast']);

const state=afterRun, revision=rr, arm='J', scope=seatRecord.scope;
const expected=await load(path.resolve(out,'../held-out-j-v5/oracle.public.json'));
assert.equal(rr,13);assert.equal(hash(state),expected.traces.find(t=>t.label==='finish_activation').stateHash);
const proof=fixture.boardReports[0].proof.concat(traces.filter(t=>t.label!=='open-player1').map(t=>({revision:t.postRevision,action:t.action,piece:t.piece,stateHash:t.stateHash})));
await save('J.state.private.gz',state);
const isolated=structuredClone(world);isolated.envelope.state=state;isolated.envelope.stateHash=hash(state);isolated.envelope.stateRevision=revision;isolated.stateRevision=revision;
const store={loadRoom:async()=>isolated,createRoom(){throw Error('READONLY')},commit(){throw Error('READONLY')},readJournal(){throw Error('READONLY')},loadReplayBundle(){throw Error('READONLY')},health(){return{ok:true}}};
const room=createStarcraftTmgRoomRuntime({roomStore:store,authorityEngine:{verifyFrozenDependencies:()=>false}});const roomRead=await room.readRoom({roomId:host.roomId,seatToken:host.credentials.player1.seatToken});assert.ok(roomRead.ok);const roomProjection=roomRead.projection;
const legal=bound.enumerate(state,{sideKey:seat,includeDisabled:true,matchBinding:env.matchBinding});const a=authority(state,revision);const finiteActions=legal.candidates.map(c=>projectStarcraftTmgFiniteActionV1(c,a)).filter(Boolean);assert.ok(legal.parameterDomains.some(d=>d.pieceId===hero&&d.actionType==='ranged_attack'&&d.parameterSchema.targetUnitId.enum.includes(foe)));
const fields={...legal,...a,roomId:host.roomId,finiteActions};const legalSpace={...fields,legalSpaceHash:hash(fields)};const spatialObservation=observe({roomProjection,legalSpace});const scene=createScene({seatKey:seat,rulesRuntime:bound,roomStore:store});const viewInput={roomProjection,legalSpace,spatialObservation};const spatialActionSpace=await scene.actionSpace(viewInput);
const history=new DatabaseSync(path.join(launch.roomDirectory,'hosted-decisions.sqlite'),{readOnly:true,timeout:15000});const journalRows=history.prepare('SELECT record_json FROM sc_match_decision_journal WHERE scope_key=? ORDER BY sequence').all(scope.scopeKey).map(r=>JSON.parse(r.record_json));history.close();
const boundary=journalRows.findIndex(r=>r.authority?.stateRevision>=2);const branchHistory=boundary<0?journalRows:journalRows.slice(0,boundary);assert.ok(branchHistory.length);
const journal=createJournal({filename:':memory:'});for(const r of branchHistory)assert.ok((await journal.append(scope,r)).ok);const continuity=createContinuity({journal}),plan=createPlan({decisionContinuity:continuity});const input={scope,...viewInput,spatialActionSpace};const memory=await continuity.observe({...input,strategySkillSetHash:seatRecord.strategySkillSnapshot.skillSetHash});await plan.hydrate({scope});await plan.dispatch({...input,command:'observe_state'});const planState=plan.read({scope});assert.ok(planState.plan);journal.close();
await save('J.input.private.gz',{...input,matchMemory:memory.matchMemory,planState});
await publicFile('fixtures.public.json',{roomId:host.roomId,sourceRevision:29,revision,sourceStateHash:env.stateHash,boardReports:[{arm,proof,historyThrough:1,sharedHistoryHash:hash(branchHistory),planHash:planState.plan.planHash,stateHash:hash(state),viewHash:spatialObservation.observationHash,firstActor:seat,visible:spatialObservation.units.filter(u=>u.onMap||[hero,foe].includes(u.unitId)).map(u=>({id:u.unitId,name:u.unitName,side:u.sideKey}))}]});
} finally {source.close();release.close();}
