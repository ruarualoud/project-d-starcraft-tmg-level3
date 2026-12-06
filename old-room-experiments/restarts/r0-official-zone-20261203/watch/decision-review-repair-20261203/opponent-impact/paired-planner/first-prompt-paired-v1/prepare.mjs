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
const db=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true});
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
const source=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true});
const cp=n=>codec.decode(source.prepare('SELECT checkpoint_cipher FROM sc_checkpoints WHERE room_id=? AND state_revision=?').get(host.roomId,n).checkpoint_cipher,'room:'+host.roomId+':checkpoint:'+n);
const world=codec.decode(row.aggregate_cipher,'room:'+host.roomId+':aggregate');
const ledger=new DatabaseSync(path.join(launch.roomDirectory,'player2/live-decisions.sqlite'),{readOnly:true});
const seatRecord=decode(ledger.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);ledger.close();
const scope=seatRecord.scope,initialState=cp(25).state, deployment=JSON.parse(await fs.readFile(path.resolve(out,'../../kerrigan-deployment.public.json'),'utf8'));
const history=new DatabaseSync(path.join(launch.roomDirectory,'hosted-decisions.sqlite'),{readOnly:true});
const journalRows=history.prepare('SELECT record_json FROM sc_match_decision_journal WHERE scope_key=? ORDER BY sequence').all(scope.scopeKey).map(r=>JSON.parse(r.record_json));history.close();
const boundary=journalRows.findIndex(r=>r.authority?.stateRevision>25);const sharedHistory=boundary<0?journalRows:journalRows.slice(0,boundary);
const release=await assemble({root,directory:path.join(out,'local-release')});assert.equal(release.manifest.manifestHash,env.matchBinding.releaseBinding.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});const bound=bind({context,runtime:context.resources.rulesRuntime.create({state:initial.state})});
const boardReports=[];
try{for(const [arm,x] of [['D',42000],['F',45500],['E',38275]]){
  let state=structuredClone(initialState);const proof=[];const actor=arm==='D'?'goliath':'player1-exact-repair-2';
  for(let next=26;next<=29;next++){
    const side=state.activeSideKey;const menu=bound.enumerate(state,{sideKey:side,matchBinding:env.matchBinding});let action,domain=null;
    if(next===26){
      domain=menu.parameterDomains.find(d=>d.pieceId===actor&&d.actionType==='deploy');
      console.log('deployment',arm,actor,!!domain,menu.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>d.pieceId));
      if(!domain)break;
      const u=state.pieces.find(p=>p.id===actor);const y=36000-Math.ceil(u.models[0].baseWidthInches*500);
      const variants=arm==='D'?[[42000],[41500],[41000],[43000],[44000]]:arm==='F'?[[45500],[44200],[43200]]:[[38275],[38250],[38300,38250,34800],[39200,39100,32000,36700,28500],[40700,39800,31600,36700,29000],[40200,40000,31900,37200,29700],[28800,27790,32000,33000,28500],[28100,28000,31100,31900,28000]];
      for(const [start,...points] of variants){
        const params=structuredClone(deployment.parameters);params.leadingModelId=u.models[0].id;params.entryAlongEdgeMilliInches=start;const base={...params.path[0],xMilliInches:start,yMilliInches:y};params.path=[base];for(let j=0;j<points.length;j+=2)params.path.push({...base,xMilliInches:points[j],yMilliInches:points[j+1]});
        try{action=bound.instantiate(state,domain,params,{matchBinding:env.matchBinding}).action;console.log('chosen-path',arm,start,points);break}catch(e){console.log('candidate',arm,start,e.message.slice(0,125))}
      }if(!action)break;
    }else if(next===27){domain=menu.parameterDomains.find(d=>d.actionType==='finish_activation'&&d.pieceId===actor);assert.ok(domain);action=bound.instantiate(state,domain,{},{matchBinding:env.matchBinding}).action;}else{
      const required='pass';const selectable=menu.candidates.filter(c=>c.isEnabled&&c.actionType===required);assert.equal(selectable.length,1);action=projectStarcraftTmgFiniteActionV1(selectable[0],{matchBindingHash:env.matchBindingHash,stateHash:hash(state),stateRevision:next-1,sideKey:side}).action;
    }
    const transition=bound.apply(state,action,{postRevision:next,canonicalPath:null,parameterDomain:domain,matchBinding:env.matchBinding,chanceReveals:null});assert.ok(transition.ok);state=structuredClone(transition.state);
    const original=cp(next);assert.equal(state.log.length,original.state.log.length);state.gameClock=structuredClone(original.state.gameClock);
    for(const [index,entry] of state.log.entries()){delete entry.createdAt;delete entry.occurredAt;delete entry.wallClock;entry.logicalSequence=original.state.log[index].logicalSequence;}
    if(arm==='A'&&hash(state)!==original.stateHash){throw Error('BASELINE_DIFF_AT_'+next+':'+Object.keys(state).filter(k=>hash(state[k]??null)!==hash(original.state[k]??null)).join(','));}proof.push({next,actionType:action.actionType,stateHash:hash(state)});
  }
  if(proof.length!==4)continue;
  await fs.writeFile(path.join(out,arm+'.state.private.gz'),gzipSync(JSON.stringify(state)));
  const isolated=structuredClone(world);isolated.envelope.state=state;isolated.envelope.stateHash=hash(state);const store={loadRoom:async()=>isolated,createRoom(){throw Error('READONLY')},commit(){throw Error('READONLY')},readJournal(){throw Error('READONLY')},loadReplayBundle(){throw Error('READONLY')},health(){return{ok:true}}};
  const room=createStarcraftTmgRoomRuntime({roomStore:store,authorityEngine:{verifyFrozenDependencies:()=>false}});const read=await room.readRoom({roomId:host.roomId,seatToken:host.credentials.player2.seatToken});assert.ok(read.ok);const roomProjection=read.projection;
  const legal=bound.enumerate(state,{sideKey:'player2',includeDisabled:true,matchBinding:env.matchBinding});const authority={matchBindingHash:env.matchBindingHash,stateHash:hash(state),stateRevision:29,sideKey:'player2'};
  const finiteActions=legal.candidates.map(c=>projectStarcraftTmgFiniteActionV1(c,authority)).filter(Boolean).sort((a,b)=>a.action.chosenFirstActorSideKey.localeCompare(b.action.chosenFirstActorSideKey));assert.equal(finiteActions.length,2);assert.equal(legal.parameterDomains.length,0);
  const fields={...legal,...authority,roomId:host.roomId,finiteActions};const legalSpace={...fields,legalSpaceHash:hash(fields)};
  const spatialObservation=observe({roomProjection,legalSpace});const scene=createScene({seatKey:'player2',rulesRuntime:bound,roomStore:store});const viewInput={roomProjection,legalSpace,spatialObservation};const spatialActionSpace=await scene.actionSpace(viewInput);
  const journal=createJournal({filename:':memory:'});for(const r of sharedHistory)assert.ok((await journal.append(scope,r)).ok);const continuity=createContinuity({journal});const plan=createPlan({decisionContinuity:continuity});const input={scope,...viewInput,spatialActionSpace};const memory=await continuity.observe({...input,strategySkillSetHash:seatRecord.strategySkillSnapshot.skillSetHash});await plan.hydrate({scope});await plan.dispatch({...input,command:'observe_state'});const planState=plan.read({scope});assert.ok(planState.plan);journal.close();
  await fs.writeFile(path.join(out,arm+'.input.private.gz'),gzipSync(JSON.stringify({...input,matchMemory:memory.matchMemory,planState})));
  boardReports.push({arm,x,proof,planContentHash:hash(Object.fromEntries(Object.entries(planState.plan).filter(([k])=>!['createdAt','updatedAt','lastValidatedAuthority','planHash'].includes(k)))),planHash:planState.plan.planHash,sharedHistoryHash:hash(sharedHistory),order:finiteActions.map(c=>c.action.chosenFirstActorSideKey),stateHash:hash(state),viewHash:spatialObservation.observationHash});console.log(JSON.stringify({stage:'prepared',arm,stateHash:hash(state),menu:boardReports.at(-1).order}));
}await publicFile('fixtures.public.json',{roomId:host.roomId,sourceRevision:29,sourceStateHash:env.stateHash,boardReports,providerCalls:0});}finally{release.close();source.close();}
