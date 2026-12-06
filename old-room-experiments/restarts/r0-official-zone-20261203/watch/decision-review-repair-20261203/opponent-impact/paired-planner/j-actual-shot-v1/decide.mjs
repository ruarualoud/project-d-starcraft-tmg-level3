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
const restart=path.resolve(out,'../../../../..');const load=async p=>JSON.parse(await fs.readFile(p,'utf8'));const unpack=async p=>JSON.parse(gunzipSync(await fs.readFile(p)));const launch=await load(path.join(restart,'launch.public.json'));const fixture=await load(path.join(out,'fixtures.public.json'));const host=await load(path.join(launch.roomDirectory,'host.private.json'));const source=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true,timeout:15000});
function dbRows(){const head=source.prepare('SELECT state_revision,aggregate_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId);return {revision:head.state_revision,roomHash:hash(head),originalProviderRows:['player1','player2'].map(seat=>{const db=new DatabaseSync(path.join(launch.roomDirectory,seat,'provider-attempts.sqlite'),{readOnly:true,timeout:15000});try{const rows=db.prepare('SELECT * FROM sc_provider_attempts ORDER BY attempt_id').all();return {seat,count:rows.length,hash:hash(rows)};}finally{db.close();}})};}
const before=dbRows();assert.equal(before.revision,29);const hold=()=>load(path.join(restart,'watch/runner-maintenance.request.public.json')).then(x=>x.hold);assert.equal(await hold(),true);
const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});const envelope0=codec.decode(source.prepare('SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId).initial_envelope_cipher,'room:'+host.roomId+':initial-envelope');const sourceDecisions=new DatabaseSync(path.join(launch.roomDirectory,'player1/live-decisions.sqlite'),{readOnly:true,timeout:15000});const record=decode(sourceDecisions.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);sourceDecisions.close();
const release=await assemble({root,directory:path.join(out,'local-release')});assert.equal(release.manifest.manifestHash,launch.release.manifestHash);const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});const bound=bind({context,runtime:context.resources.rulesRuntime.create({state:envelope0.state})});
const profile=wave4OriginalBattleProfile;const rulesBudget=1;const planningCallCap=5;const snapshot=record.strategySkillSnapshot;const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));assert.equal(routedStrategySnapshot(entries,snapshot.ownFaction,snapshot.opponentFaction).skillSetHash,snapshot.skillSetHash);

const arm='P1-r13',dir=path.join(out,arm);await fs.mkdir(dir,{recursive:true,mode:0o700});
const unpacked=await unpack(path.join(out,'J.input.private.gz')), state=await unpack(path.join(out,'J.state.private.gz'));
const revision=fixture.revision;assert.equal(revision,13);assert.equal(state.activeSideKey,'player1');assert.equal(state.phase,'assault');
const metadata=fixture.boardReports[0];assert.equal(hash(state),metadata.stateHash);assert.equal(metadata.historyThrough,1);
const {openBranchAuthority}=await import('./authority.mjs');
const authority=await openBranchAuthority({restart,host,launch,context,bound,source,codec,state,revision});
const {engine,envelope,seatAuthority,legalSpace}=authority;assert.equal(envelope.stateHash,metadata.stateHash);
const aggregate={stateRevision:revision,envelope};
const {createStarcraftTmgPlayerSpatialObservationV1:observe}=await local('packages/online-agent-session/player-spatial-observation-v1.mjs');
const scene=createScene({enableChangedRangedPair:true,enableConditionalRunWitness:true,seatKey:'player1',rulesRuntime:bound,roomStore:{loadRoom:async id=>id===host.roomId?aggregate:null}});
const roomProjection=unpacked.roomProjection;
const spatialObservation=observe({roomProjection,legalSpace});
const inp={roomProjection,legalSpace,spatialObservation}, spatialActionSpace=await scene.actionSpace(inp),scope=unpacked.scope;
const {createSqliteStarcraftTmgMatchDecisionJournalV1:createJournal}=await local('packages/online-agent-session/sqlite-match-decision-journal-v1.mjs');
const {createStarcraftTmgMatchDecisionContinuityV1:createContinuity}=await local('packages/online-agent-session/match-decision-continuity-v1.mjs');
const {createStarcraftTmgTurnPlanRuntimeV1:createPlan}=await local('packages/online-agent-session/turn-plan-runtime-v1.mjs');
const history=new DatabaseSync(path.join(launch.roomDirectory,'hosted-decisions.sqlite'),{readOnly:true});
const rows=history.prepare('SELECT record_json FROM sc_match_decision_journal WHERE scope_key=? ORDER BY sequence').all(scope.scopeKey).map(r=>JSON.parse(r.record_json));history.close();
const boundary=rows.findIndex(r=>r.authority?.stateRevision>=2);assert.ok(boundary>0);
const journal=createJournal({filename:':memory:'});for(const r of rows.slice(0,boundary))assert.ok((await journal.append(scope,r)).ok);
assert.equal(hash(rows.slice(0,boundary)),metadata.sharedHistoryHash);
const continuity=createContinuity({journal}),plan=createPlan({decisionContinuity:continuity});
const current={scope,...inp,spatialActionSpace};const mem=await continuity.observe({...current,strategySkillSetHash:snapshot.skillSetHash});await plan.hydrate({scope});await plan.dispatch({...current,command:'observe_state'});const planState=plan.read({scope});journal.close();
const src={...current,matchMemory:mem.matchMemory,planState};
const normPlan=p=>Object.fromEntries(Object.entries(p).filter(([k])=>!['createdAt','lastValidatedAuthority','planHash','updatedAt'].includes(k)));assert.deepEqual(normPlan(planState.plan),normPlan(unpacked.planState.plan));
const hero='player1-exact-repair-2',foe='alarak';
const domains=legalSpace.parameterDomains.map(d=>({id:d.domainId,type:d.actionType,piece:d.pieceId,weapon:d.weaponName,targets:d.parameterSchema.targetUnitId?.enum}));
const shots=domains.filter(d=>d.type==='ranged_attack'&&d.piece===hero&&d.weapon==='Energy Blast'&&d.targets?.includes(foe));assert.equal(shots.length,1);
const summary={revision,stateHash:envelope.stateHash,roomId:host.roomId,domains,finite:legalSpace.finiteActions.map(c=>({id:c.actionKey,type:c.action.actionType,piece:c.action.pieceId})),legalSpaceHash:legalSpace.legalSpaceHash,observationHash:spatialObservation.observationHash,actionSpaceHash:spatialActionSpace.actionSpaceHash,sharedHistoryHash:metadata.sharedHistoryHash,validatedStrategicPlan:true,model:profile.model};
await atomicWrite(path.join(out,'real-menu.public.json'),JSON.stringify(summary,null,2));console.log('branch ready',revision,JSON.stringify(domains.map(d=>[d.type,d.weapon])));
const seeded=structuredClone(record);seeded.decisions=Object.fromEntries(Object.entries(record.decisions).filter(([,c])=>c.authority.stateRevision<=metadata.historyThrough));seeded.revision=0;seeded.budget.maxProviderCalls=seeded.usage.providerCalls+planningCallCap;
const {gzipSync}=await import('node:zlib');const gz=(name,obj)=>fs.writeFile(path.join(dir,name),gzipSync(JSON.stringify(obj)),{mode:0o600});
const elapsed={},timings=[],promptHashes=[];let reply,stack;
const replyFile=path.join(dir,'reply.private.gz');let saved;
try{saved=await unpack(replyFile);}catch(e){if(e.code!=='ENOENT')throw e;}
try{
 if(saved){assert.equal(saved.stateHash,envelope.stateHash);reply=saved.reply;Object.assign(elapsed,saved.elapsed);timings.push(...saved.timings);promptHashes.push(...saved.promptHashes);}
 else{
  const lock=await fs.open(path.join(dir,'once.lock'),'wx');await lock.close();
  const store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:path.join(dir,'live-decisions.sqlite')});try{assert.ok((await store.commit(record.scope.scopeKey,null,seeded)).ok);}finally{store.close();}
  function traceMethod(name){return async q=>{const kinds=name==='query'?[q.request?.queryKind]:q.requests.map(r=>r.queryKind);
    const t=performance.now();const v=await scene[name](q);timings.push({name,kinds,ms:performance.now()-t,status:v.status,ok:v.ok});return v;};}
  const tick=performance.now();
  stack=await createStarcraftTmgLiveOpponentProviderStackV1({roomId:host.roomId,seatKey:'player1',matchBinding:roomProjection.matchBinding,dataDirectory:dir,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,providerProfiles:[profile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seeded.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,enableChangedRangedPair:true,checkFirstActorPerspective:true,bindFirstActorEvidence:true,comparisonPolicy:'consequences',maxQueriesPerRound:1,decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
   credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);try{return await unpack(path.join(dir,h+'.prompt.private.gz'));}catch(e){if(e.code!=='ENOENT')throw e;}return load(path.join(launch.roomDirectory,'player1',h+'.prompt.json'));},
   onPromptArtifact:async a=>{assert.ok(promptHashes.length<planningCallCap);await gz(a.promptArtifactHash+'.prompt.private.gz',a);promptHashes.push(a.promptArtifactHash);console.log('provider stage',a.nodes.find(n=>n.nodeId==='agent-stage').content.stage,promptHashes.length);},
   spatialQueryPort:{...scene,query:traceMethod('query'),queryBatch:traceMethod('queryBatch')}});
  const start=performance.now();reply=await stack.decisionPort.decide(src);elapsed.decisionMs=performance.now()-start;elapsed.stackSetupMs=start-tick;
  await gz('reply.private.gz',{stateHash:envelope.stateHash,reply,elapsed,timings,promptHashes});
  await stack.close();stack=null;
 }
 const liveDb=new DatabaseSync(path.join(dir,'live-decisions.sqlite'),{readOnly:true});const r=decode(liveDb.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);liveDb.close();
 const c=Object.values(r.decisions).find(c=>c.authority.stateRevision===revision);const attempts=Object.values(c?.attempts||{}).map(a=>({key:a.attemptKey,stage:a.stage,status:a.status,tools:a.safeOutput?.providerTurn?.toolCalls?.map(t=>({name:t.name,id:t.arguments?.recommendedCandidateId,compared:t.arguments?.candidateComparisons,goal:t.arguments?.plan?.currentGoal,selector:t.arguments?.actionSelection,reason:t.arguments?.assessment?.evidenceFor}))??[]}));
 const report={schemaVersion:'J_shot_observed_real_turn_v1',fixture:summary,stateHash:envelope.stateHash,decisionOk:reply.ok,reason:reply.reason,choiceStatus:c?.status,firstPlan:attempts.flatMap(a=>a.tools).find(t=>t.name==='submit_planning'),planId:c?.plannerResult?.recommendedCandidateId,finalId:reply.candidateId,proposal:reply.proposal,selectedReason:reply.selectedReason,publicDecision:reply.publicDecisionSummary,queries:timings,attempts,promptHashes,elapsed,corrections:c?.semanticCorrectionFeedbackHistory||[],applied:null};
 await atomicWrite(path.join(out,'result.public.json'),JSON.stringify(report,null,2));
 if(reply.ok){
  const t=performance.now();
  const p=engine.preview({envelope,seatAuthority,proposal:reply.proposal});assert.ok(p.ok,JSON.stringify(p).slice(0,450));
  const confirmation=engine.confirmPreview({envelope,seatAuthority,preview:p.preview});assert.ok(confirmation.ok,confirmation.reason);
  const lease=engine.issueControlLease({seatAuthority,sessionId:'j-actual-shot-isolated',leaseFence:1,issuedAtRoomRevision:revision});
  const applied=engine.apply({envelope,expectedStateRevision:revision,seatAuthority,controlLease:lease,preview:p.preview,confirmation:confirmation.confirmation,idempotencyKey:'J13-'+p.preview.previewId});
  assert.ok(applied.ok,JSON.stringify(applied).slice(0,450));
  elapsed.previewAndApplyMs=performance.now()-t;elapsed.wholeMs=elapsed.decisionMs+elapsed.previewAndApplyMs;
  await gz('accepted.private.gz',{receipt:applied.receipt,postState:applied.envelope.state});
  const replayStart=performance.now(),replay=engine.replay({initialEnvelope:envelope,journal:[applied.receipt]});assert.ok(replay.ok,JSON.stringify(replay).slice(0,420));assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);elapsed.replayMs=performance.now()-replayStart;
  const health=s=>s.pieces.filter(p=>[hero,foe].includes(p.id)).map(p=>({id:p.id,activated:p.activatedPhases?.assault,xy:[p.xInches,p.yInches],damage:p.models.map(m=>({remainingWounds:m.remainingWounds,damage:m.damage,destroyed:m.isDestroyed}))}));
  report.applied={preRevision:revision,postRevision:applied.envelope.stateRevision,postHash:applied.envelope.stateHash,replayHash:replay.envelope.stateHash,receiptHash:applied.receipt.journalHash,action:applied.receipt.action||applied.envelope.state.log.at(-1)?.action,afterLog:applied.envelope.state.log.slice(state.log.length),before:health(state),after:health(applied.envelope.state),scoresBefore:state.scores,scoresAfter:applied.envelope.state.scores,phaseBefore:state.phase,phaseAfter:applied.envelope.state.phase};
 }
 if(report.applied){
  // Examine the authoritative successor before drawing any conclusion about a second attack.
  const saved=await unpack(path.join(dir,'accepted.private.gz'));
  const after=saved.postState;
  const next=bound.enumerate(after,{sideKey:after.activeSideKey,matchBinding:envelope.matchBinding});
  const menu={side:after.activeSideKey,round:after.round,phase:after.phase,
    candidates:next.candidates.filter(x=>x.isEnabled).map(x=>({type:x.actionType,piece:x.pieceId})),
    domains:next.parameterDomains.map(x=>({type:x.actionType,piece:x.pieceId,weapon:x.weaponName,targets:x.parameterSchema?.targetUnitId?.enum}))};
  report.successor=menu;
  report.chance={scheme:envelope.matchBinding.rngSchemeId,keys:Object.keys(saved.receipt).filter(k=>/chance|roll/i.test(k))};
  await atomicWrite(path.join(out,'successor.public.json'),JSON.stringify(menu,null,2));
 }
 assert.deepEqual(dbRows(),before);assert.equal(await hold(),true);report.original={unchanged:true,paused:true,...before};await atomicWrite(path.join(out,'result.public.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({decision:report.decisionOk,reason:report.reason,applied:!!report.applied,postHash:report.applied?.postHash,ms:elapsed.wholeMs,tools:attempts.flatMap(a=>a.tools.map(t=>t.name))}));
}finally{await stack?.close();release.close();source.close();}
