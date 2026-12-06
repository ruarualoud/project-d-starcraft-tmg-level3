import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),out=import.meta.dirname,local=f=>import(pathToFileURL(path.join(root,f)).href);
const {createSqliteStarcraftTmgLiveDecisionStoreV1,decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const {createStarcraftTmgLiveOpponentProviderStackV1,routedStrategySnapshot}=await local('packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
const {DECISION_CHANGE_REVIEW_V1}=await local('packages/online-agent-session/decision-change-review-v1.mjs');
const {createStarcraftTmgSceneQueryServiceV1:createScene}=await local('packages/online-agent-session/scene-query-service-v1.mjs');
const {publishWave4DualAuthoredSimulation:assemble}=await local('scripts/support/wave4-dual-authored-simulation-release.mjs');
const {bindOfficialReleaseRulesRuntimeV2:bind}=await local('packages/source-data/official-release-context-v2.mjs');
const {createStarcraftTmgPrivatePayloadCodec}=await local('packages/room-store/room-store-v1.mjs');
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const {wave4OriginalBattleProfile}=await local('scripts/support/wave4-original-openai-worker.mjs');
const {readWave4DevelopmentCredential}=await local('scripts/support/wave4-development-keychain.mjs');
const {atomicWrite}=await local('scripts/lib/development-context.mjs');
const hitLog=process.argv.includes('--public-hit-log');
const armName=hitLog?'public_hit_log':'scoped_forecast';
const restart=path.resolve(out,'../../../../..');const load=async p=>JSON.parse(await fs.readFile(p,'utf8'));const unpack=async p=>JSON.parse(gunzipSync(await fs.readFile(p)));const launch=await load(path.join(restart,'launch.public.json'));const fixture=await load(path.join(out,'fixture.public.json'));console.log('loading signed L fixture',fixture.revision);const host=await load(path.join(launch.roomDirectory,'host.private.json'));const source=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true,timeout:15000});
function dbRows(){const head=source.prepare('SELECT state_revision,aggregate_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId);return {revision:head.state_revision,roomHash:hash(head),originalProviderRows:['player1','player2'].map(seat=>{const db=new DatabaseSync(path.join(launch.roomDirectory,seat,'provider-attempts.sqlite'),{readOnly:true,timeout:15000});try{const rows=db.prepare('SELECT * FROM sc_provider_attempts ORDER BY attempt_id').all();return {seat,count:rows.length,hash:hash(rows)};}finally{db.close();}})};}
const before=dbRows();assert.equal(before.revision,29);const hold=()=>load(path.join(restart,'watch/runner-maintenance.request.public.json')).then(x=>x.hold);assert.equal(await hold(),true);
const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});const envelope0=codec.decode(source.prepare('SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId).initial_envelope_cipher,'room:'+host.roomId+':initial-envelope');const sourceDecisions=new DatabaseSync(path.join(launch.roomDirectory,'player2/live-decisions.sqlite'),{readOnly:true,timeout:15000});const record=decode(sourceDecisions.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);sourceDecisions.close();
const release=await assemble({root,directory:path.join(out,'local-release')});assert.equal(release.manifest.manifestHash,launch.release.manifestHash);const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});const bound=bind({context,runtime:context.resources.rulesRuntime.create({state:envelope0.state})});
const profile=wave4OriginalBattleProfile;const rulesBudget=1;const planningCallCap=5;const snapshot=record.strategySkillSnapshot;const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));assert.equal(routedStrategySnapshot(entries,snapshot.ownFaction,snapshot.opponentFaction).skillSetHash,snapshot.skillSetHash);


const {gzipSync}=await import('node:zlib');
const {createStarcraftTmgRoomRuntime}=await local('packages/room-runtime/in-memory-room-v1.mjs');
const {createStarcraftTmgPlayerSpatialObservationV1:observe}=await local('packages/online-agent-session/player-spatial-observation-v1.mjs');
const {createSqliteStarcraftTmgMatchDecisionJournalV1:createJournal}=await local('packages/online-agent-session/sqlite-match-decision-journal-v1.mjs');
const {createStarcraftTmgMatchDecisionContinuityV1:createContinuity}=await local('packages/online-agent-session/match-decision-continuity-v1.mjs');
const {createStarcraftTmgTurnPlanRuntimeV1:createPlan}=await local('packages/online-agent-session/turn-plan-runtime-v1.mjs');
const world=codec.decode(source.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId).aggregate_cipher,'room:'+host.roomId+':aggregate');

const {openBranchAuthority}=await import('../j-actual-shot-v1/authority.mjs');
function grantFor(side){return Object.values(world.grants).find(g=>g.grantId===host.credentials[side].grantId).authority;}
function sign(engine, envelope, side, proposal){
 const seatAuthority=grantFor(side);
 const p=engine.preview({envelope,seatAuthority,proposal});assert.ok(p.ok,p.reason+' '+p.message);
 const confirmation=engine.confirmPreview({envelope,seatAuthority,preview:p.preview});assert.ok(confirmation.ok,confirmation.reason);
 const lease=engine.issueControlLease({seatAuthority,sessionId:'isolated-L-'+side,leaseFence:1,issuedAtRoomRevision:envelope.stateRevision});
 const a=engine.apply({envelope,expectedStateRevision:envelope.stateRevision,seatAuthority,controlLease:lease,preview:p.preview,confirmation:confirmation.confirmation,idempotencyKey:'isolated-L-'+p.preview.previewId});
 assert.ok(a.ok,a.reason+' '+a.message);return a;
}

const seat='player2', original=await unpack(path.join(out,'branch-envelope.private.gz'));
const revision=original.stateRevision,state=original.state,scope=record.scope;
assert.equal(fixture.stateHash,hash(state));assert.equal(revision,15);
const native=await openBranchAuthority({restart,host,launch,context,bound,source,codec,state,revision});
console.log('frozen authority loaded');const engine=native.engine,envelope=engine.createEnvelope(original);assert.equal(envelope.journalHeadHash,original.journalHeadHash);
const seatAuthority=grantFor(seat),legalSpace=engine.legalSpace(envelope,{seatAuthority});
const isolated={...world,envelope,stateRevision:revision,roomRevision:revision,privateJournalSequence:envelope.privateJournalSequence,acceptedReceiptCount:revision};
const readonly=()=>{throw Error('READONLY');};
const store={loadRoom:async id=>id===host.roomId?isolated:null,createRoom:readonly,commit:readonly,readJournal:readonly,loadReplayBundle:readonly,health:async()=>({ok:true})};
const room=createStarcraftTmgRoomRuntime({roomStore:store,authorityEngine:engine});
const result=await room.readRoom({roomId:host.roomId,seatToken:host.credentials[seat].seatToken});assert.ok(result.ok,result.reason);
const roomProjection=result.projection;assert.equal(roomProjection.viewer.seatKey,seat);assert.equal(roomProjection.room.stateHash,fixture.stateHash);
const scene=createScene({seatKey:seat,rulesRuntime:bound,roomStore:store});
const spatialObservation=observe({roomProjection,legalSpace}),inp={roomProjection,legalSpace,spatialObservation};
const spatialActionSpace=await scene.actionSpace(inp),current={scope,...inp,spatialActionSpace};
const history=new DatabaseSync(path.join(launch.roomDirectory,'hosted-decisions.sqlite'),{readOnly:true});
const rows=history.prepare('SELECT record_json FROM sc_match_decision_journal WHERE scope_key=? ORDER BY sequence').all(scope.scopeKey).map(r=>JSON.parse(r.record_json));history.close();
const prefix=rows.slice(0,rows.findIndex(r=>r.authority?.stateRevision>=2));assert.ok(prefix.length&&prefix.every(r=>r.authority.stateRevision<2));
const journal=createJournal({filename:':memory:'});for(const r of prefix)assert.ok((await journal.append(scope,r)).ok);
const continuity=createContinuity({journal}),plan=createPlan({decisionContinuity:continuity});const memory=await continuity.observe({...current,strategySkillSetHash:snapshot.skillSetHash});await plan.hydrate({scope});await plan.dispatch({...current,command:'observe_state'});const planState=plan.read({scope});journal.close();assert.ok(planState.plan);const src={...current,matchMemory:memory.matchMemory,planState};console.log('P2 view ready');
assert.equal(record.scope.seatKey,seat);assert.ok(!Object.values(record.decisions).some(c=>c.authority.stateHash===fixture.stateHash));
const rootDirs=await fs.readdir(path.dirname(out),{withFileTypes:true});let previous=new Set();for(const d of rootDirs.filter(d=>d.isDirectory()&&d.name!==path.basename(out)&&!d.name.startsWith('.'))){
 for(const n of ['fixtures.public.json','fixture.public.json','real-menu.public.json','verification.public.json','oracle.public.json']){
  try{let f=await load(path.join(path.dirname(out),d.name,n));for(const h of [f.stateHash,f.preStateHash,f.postStateHash,...(f.boardReports||[]).map(x=>x.stateHash),...(f.boards||[]).map(x=>x.stateHash),...(f.traces||[]).map(x=>x.stateHash)])if(h)previous.add(h);}catch(e){if(e.code!=='ENOENT')throw e;}
 }}
assert.ok(!previous.has(fixture.stateHash));
const armStart={stateHash:envelope.stateHash,legalSpaceHash:legalSpace.legalSpaceHash,actionSpaceHash:spatialActionSpace.actionSpaceHash,observationHash:spatialObservation.observationHash,planHash:planState.plan.planHash,seatWorkingMemoryHash:hash(src.matchMemory),commonInputHash:hash(src),previousStateHashesChecked:previous.size,seat,model:profile.model,sourceHead:before};
const artifactFile=path.join(out,'input.private.gz');
try{const prev=await unpack(artifactFile);assert.equal(prev.spatialActionSpace.actionSpaceHash,src.spatialActionSpace.actionSpaceHash);assert.equal(prev.planState.plan.objective,src.planState.plan.objective);Object.assign(src,prev);
if (hitLog) {
  const previousBinding=await load(path.join(out,'arm-bindings.public.json'));
  assert.equal(hash(prev),previousBinding.commonInputHash);
  assert.equal(hash(src),previousBinding.commonInputHash);
  const currentLog=roomProjection.state.log;
  const historicalShape=currentLog.map(row=>({...row,...(Array.isArray(row.events)?{events:row.events.map(e=>{
    if(!['ranged_precision_hit_pool_rolled','melee_hit_pool_rolled'].includes(e?.type))return e;
    const {type,hitRolls,failedHitDieIndices,...old}=e;
    return old;
  })}:{})}));
  assert.deepEqual(historicalShape,prev.roomProjection.state.log);
  src.roomProjection={...prev.roomProjection,state:{...prev.roomProjection.state,log:currentLog}};
  armStart.frozenBaseInputHash=previousBinding.commonInputHash;
  armStart.currentSeatLogHash=hash(currentLog);
}
armStart.commonInputHash=hash(src);armStart.planHash=src.planState.plan.planHash;armStart.seatWorkingMemoryHash=hash(src.matchMemory);}catch(e){if(e.code!=='ENOENT')throw e;await fs.writeFile(artifactFile,gzipSync(JSON.stringify(src)),{flag:'wx',mode:0o600});}
await atomicWrite(path.join(out,hitLog?'hit-log-bindings.public.json':'arm-bindings.public.json'),JSON.stringify(armStart,null,2));
const seeded=structuredClone(record);seeded.decisions=Object.fromEntries(Object.entries(record.decisions).filter(([,c])=>c.authority.stateRevision<=1));seeded.revision=0;seeded.budget.maxProviderCalls=seeded.usage.providerCalls+planningCallCap;
const reduceMenu=m=>[...m.finiteActions.map(f=>({id:f.actionKey,type:f.action.actionType,piece:f.action.pieceId,ability:f.action.abilityName})),...m.parameterDomains.map(d=>({id:d.domainId,type:d.actionType,piece:d.pieceId,ability:d.abilityName,sourceInstanceId:d.sourceInstanceId}))];
const startMenu=reduceMenu(legalSpace);
async function runArm(mode){
 const visible=true;assert.equal(mode,armName);const dir=path.join(out,mode);await fs.mkdir(dir,{recursive:true,mode:0o700});
 const box=async (name,data)=>fs.writeFile(path.join(dir,name),gzipSync(JSON.stringify(data)),{mode:0o600});
 const publicResult=path.join(dir,'result.public.json');
 try{return await load(publicResult);}catch(e){if(e.code!=='ENOENT')throw e;}
 let reply,decisionMs,stack,queryTimes=[],promptMeta=[];
 try{
  let saved;try{saved=await unpack(path.join(dir,'reply.private.gz'));}catch(e){if(e.code!=='ENOENT')throw e;}
  if(saved){assert.equal(saved.inputHash,armStart.commonInputHash);({reply,decisionMs,queryTimes,promptMeta}=saved);}
  else{
   const lock=await fs.open(path.join(dir,'once.lock'),'wx');await lock.close();
   const db=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:path.join(dir,'live-decisions.sqlite')});try{assert.ok((await db.commit(scope.scopeKey,null,structuredClone(seeded))).ok);}finally{db.close();}
   function trace(name){return async q=>{const kinds=name==='query'?[q.request?.queryKind]:q.requests.map(r=>r.queryKind);const start=performance.now();const result=await scene[name](q);queryTimes.push({kinds,ms:performance.now()-start,status:result.status,ok:result.ok});return result;};}
   stack=await createStarcraftTmgLiveOpponentProviderStackV1({roomId:host.roomId,seatKey:seat,matchBinding:roomProjection.matchBinding,dataDirectory:dir,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,providerProfiles:[profile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seeded.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,enableChangedRangedPair:true,checkFirstActorPerspective:true,bindFirstActorEvidence:true,comparisonPolicy:'consequences',...(hitLog?{}:{followUpMenuEvidenceMode:'scoped_forecast'}),maxQueriesPerRound:1,decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
    credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);try{return await unpack(path.join(dir,h+'.prompt.private.gz'));}catch(e){if(e.code!=='ENOENT')throw e;}return load(path.join(launch.roomDirectory,seat,h+'.prompt.json'));},
    onPromptArtifact:async a=>{assert.ok(promptMeta.length<planningCallCap);const stage=a.nodes.find(n=>n.nodeId==='agent-stage').content.stage;const evidence=a.nodes.find(n=>n.nodeId==='follow-up-menu-evidence')?.content;
     assert.equal(!!evidence,visible);if(visible){assert.equal(evidence.unlistedCandidateStatus,'not_checked');assert.deepEqual(evidence.checked,[]);}
     const terminal=a.agentLoop.tools.find(t=>t.function.name===(stage==='planning'?'submit_planning':'submit_decision'));
     const schema=terminal?.function.parameters.properties.lifecycleAssessment.properties;
     assert.equal(evidence.currentReactionWindow.triggerKind,fixture.window);
     assert.equal(evidence.currentReactionWindow.respondingSeat,seat);
     assert.equal(evidence.currentReactionWindow.oneReactionPerPlayerPerActivation,true);
     assert.deepEqual(schema.plannedFollowUpActions.items.properties.basis.enum,['conditional_forecast']);
     if(hitLog){
       const shown=a.nodes.find(n=>n.nodeId==='player-room-projection').content.recentPublicActions;
       const shot=shown.find(row=>row.actionType==='roll_ranged_attack_hit_pool');
       assert.equal(shot.targetId,'alarak');assert.equal(shot.pieceId,'player1-exact-repair-2');
       assert.equal(shot.weaponName,'Energy Blast');
       assert.deepEqual(shot.rolledHitPools,[{faces:fixture.actualRolls,hitsBeforeConversions:3}]);
       assert.equal(shown.at(-1).actionType,'pass_reaction_family_window');
       if(promptMeta.length===0){
         const previous=await load(path.join(out,'scoped_forecast/result.public.json'));
         const prior=await unpack(path.join(out,'scoped_forecast',previous.promptMeta[0].hash+'.prompt.private.gz'));
         assert.deepEqual(a.agentLoop.tools,prior.agentLoop.tools);
         const others=artifact=>artifact.nodes.filter(n=>n.nodeId!=='player-room-projection').map(n=>[n.nodeId,n.nodeHash]);
         assert.deepEqual(others(a),others(prior));
         const {recentPublicActions,...oldShape}=a.nodes.find(n=>n.nodeId==='player-room-projection').content;
         assert.deepEqual(oldShape,prior.nodes.find(n=>n.nodeId==='player-room-projection').content);
       }
     }
     const ref=schema.successorEvidenceRef;assert.ok(ref);
     if(visible)assert.deepEqual(ref.enum,['']);else assert.equal(ref.enum,undefined);
     await box(a.promptArtifactHash+'.prompt.private.gz',a);promptMeta.push({stage,hash:a.promptArtifactHash,statusVisible:!!evidence,refs:ref.enum??null});console.log(mode,'provider stage',stage,promptMeta.length);
    },spatialQueryPort:{...scene,query:trace('query'),queryBatch:trace('queryBatch')}});
   const start=performance.now();reply=await stack.decisionPort.decide(structuredClone(src));decisionMs=performance.now()-start;
   await box('reply.private.gz',{inputHash:armStart.commonInputHash,reply,decisionMs,queryTimes,promptMeta});
  }
 }finally{await stack?.close();}
 const db=new DatabaseSync(path.join(dir,'live-decisions.sqlite'),{readOnly:true});const rec=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);db.close();
 const c=Object.values(rec.decisions).find(c=>c.authority.stateHash===fixture.stateHash);
 const ledger=new DatabaseSync(path.join(dir,'provider-attempts.sqlite'),{readOnly:true});const attempts=ledger.prepare('SELECT prompt_assembly_hash,status,reserved_at,settled_at,usage_known FROM sc_provider_attempts ORDER BY reserved_at').all();ledger.close();
 const submissions=Object.values(c?.attempts||{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls||[]).map(t=>({stage:a.stage,tool:t.name,candidateId:t.arguments?.recommendedCandidateId??t.arguments?.candidateId,selection:t.arguments?.actionSelection,goal:t.arguments?.plan?.currentGoal,followUps:t.arguments?.lifecycleAssessment?.plannedFollowUpActions,ref:t.arguments?.lifecycleAssessment?.successorEvidenceRef,assessment:t.arguments?.assessment?.evidenceFor,comparisons:t.arguments?.candidateComparisons})));
 const r={mode,inputHash:armStart.commonInputHash,sourceStateHash:fixture.stateHash,decisionOk:reply.ok,reason:reply.reason,firstAndFinalSubmissions:submissions,candidateId:reply.candidateId,proposal:reply.proposal,selectedReason:reply.selectedReason,planner:c?.plannerResult?.lifecycleAssessment,action:reply.publicDecisionSummary?.lifecycleAssessment,origin:seat,corrections:c?.semanticCorrectionFeedbackHistory||[],attempts,promptMeta,queryTimes,decisionMs,startMenu};
 assert.deepEqual(attempts.map(a=>a.prompt_assembly_hash),promptMeta.map(m=>m.hash));
 await atomicWrite(path.join(dir,'decision.public.json'),JSON.stringify(r,null,2));
 if(reply.ok){
   const start=performance.now();const applied=sign(engine,envelope,seat,reply.proposal);r.applyMs=performance.now()-start;r.wholeMs=decisionMs+r.applyMs;
   await box('accepted.private.gz',{receipt:applied.receipt,envelope:applied.envelope});
   const again=engine.replay({initialEnvelope:envelope,journal:[applied.receipt]});assert.ok(again.ok,again.reason);assert.equal(again.envelope.stateHash,applied.envelope.stateHash);
   const next=applied.envelope;const menus={};for(const side of ['player1','player2'])menus[side]=reduceMenu(engine.legalSpace(next,{seatAuthority:grantFor(side)}));
   r.applied={preRevision:revision,postRevision:next.stateRevision,action:applied.receipt.action,postHash:next.stateHash,replayHash:again.envelope.stateHash,receiptHash:applied.receipt.journalHash,log:next.state.log.slice(state.log.length),scores:next.state.scores};
   r.actualSuccessor={active:next.state.activeSideKey,phase:next.state.phase,window:next.state.pendingOfficialReactionWindow?.triggerKind??null,priority:next.state.pendingOfficialReactionWindow?.prioritySideKeys?.[next.state.pendingOfficialReactionWindow?.priorityIndex]??null,menus};
 }
 assert.deepEqual(dbRows(),before);assert.equal(await hold(),true);r.originalUnchanged=true;await atomicWrite(publicResult,JSON.stringify(r,null,2));console.log(mode,'completed',r.decisionOk,r.actualSuccessor?.phase,r.actualSuccessor?.window,r.wholeMs);return r;
}
try{const rr=[];for(const m of [armName])rr.push(await runArm(m));assert.ok(rr.every(r=>r.decisionOk));console.log('diagnostic complete');}finally{release.close();source.close();}
