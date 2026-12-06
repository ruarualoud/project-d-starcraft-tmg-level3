import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';

export async function run({R,rt,base,lab,host,env,engine,world,grant,legal,bound,bindings,local,hash,unpack,load,launch}){
const dir=path.join(R,'provider-fork');await fs.mkdir(dir,{recursive:true,mode:0o700});
const f=n=>path.join(dir,n), box=async(n,data)=>{const packed=gzipSync(JSON.stringify(data),{level:1});const temp=f(n+'.incoming');await fs.writeFile(temp,packed,{mode:0o600});await fs.rename(temp,f(n));};
const pub=async(n,data)=>{await fs.writeFile(f(n+'.incoming'),JSON.stringify(data,null,2),{mode:0o600});await fs.rename(f(n+'.incoming'),f(n))};
const snapshotDir=path.join(base,'ledger-snapshot'),audit=await load(path.join(base,'audit.public.json')),fourth=audit.attempts[3];
const retained=await unpack(path.join(snapshotDir,fourth.promptHash+'.prompt.private.gz'));
const {promptArtifactHash,...artifactCore}=retained;assert.equal(hash(artifactCore),promptArtifactHash);assert.equal(promptArtifactHash,fourth.promptHash);
const frozen=await unpack(path.resolve(R,'../input.private.gz'));assert.equal(hash(frozen),bindings.frozenBaseInputHash);
const {projectStarcraftTmgStateForViewerV3}=await local('packages/room-runtime/in-memory-room-v1.mjs');
const currentLog=projectStarcraftTmgStateForViewerV3(env.state,'player2').log;
assert.equal(hash(currentLog),bindings.currentSeatLogHash);
const src={...frozen,roomProjection:{...frozen.roomProjection,state:{...frozen.roomProjection.state,log:currentLog}}};
assert.equal(hash(src),bindings.commonInputHash);
const seed=await unpack(path.join(R,'state/pre-fourth-decision.private.json.gz'));
const choice=Object.values(seed.decisions).find(c=>c.authority.stateHash===env.stateHash);
assert.equal(choice.attemptKeys.length,3);assert.equal(choice.processedAttemptKeys.length,3);
for(let i=0;i<3;i++){const a=choice.attempts[choice.attemptKeys[i]];assert.equal(a.outputHash,audit.attempts[i].outputHash);assert.equal(hash(a.safeOutput),a.outputHash);}
const snapshot=seed.strategySkillSnapshot;
const {createSqliteStarcraftTmgLiveDecisionStoreV1:createStore,decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const st=f('live-decisions.sqlite');
let reply,decisionMs,attemptRows,decision;
if(await fs.stat(f('reply.private.gz')).then(()=>true,()=>false)){
 ({reply,decisionMs}=await unpack(f('reply.private.gz')));
}else{
 assert.equal(await fs.stat(f('request-started.once')).then(()=>true,()=>false),false,'Authorized retry already started; only local recovery permitted');
 // Rebind the historical fourth artifact to the new transport session. Compare the regenerated
 // prompt and retain all original model-visible fields for this one request.
 globalThis.recoverOnlyArchivedFourth=prompt=>{
  const generated=prompt.artifact,rc=retained.receipt,gc=generated.receipt;
  for(const key of ['choiceKey','round','stage','stateHash','legalSpaceHash','actionSpaceHash','strategySkillSetHash','promptPolicyVersion','queryReceiptHashes'])assert.deepEqual(gc[key],rc[key],key);
  assert.equal(rc.round,4);assert.equal(rc.stage,'action');assert.equal(generated.responseContract.contractHash,retained.responseContract.contractHash);
  const artifact={...artifactCore,sessionId:generated.sessionId,sessionBindingHash:generated.sessionBindingHash};
  const diff=generated.nodes.filter(n=>retained.nodes.find(m=>m.nodeId===n.nodeId)?.nodeHash!==n.nodeHash).map(n=>n.nodeId);
  console.log('stage and references verified; retained prompt rebound. Generated differences',diff);
  return {...prompt,artifact:{...artifact,promptArtifactHash:hash(artifact)}};
 };
 const pkg=path.join(rt,'packages/online-agent-session');
 const material=await fs.readFile(path.join(pkg,'live-flash-decision-port-v1.mjs'),'utf8');
 const marker='    if (containsApiCredential(prompt.artifact)) {';
 assert.equal(material.split(marker).length,2);
 const scopedPort=material.replace('    const prompt = makePromptArtifact(match, activeInput','    let prompt = makePromptArtifact(match, activeInput').replace(marker,'    prompt = globalThis.recoverOnlyArchivedFourth(prompt);\n'+marker);
 await fs.writeFile(path.join(pkg,'recovered-fourth-port.mjs'),scopedPort,{mode:0o600});
 const prodStack=await fs.readFile(path.join(pkg,'live-opponent-provider-stack-v1.mjs'),'utf8');
 assert.ok(prodStack.includes('./live-flash-decision-port-v1.mjs'));
 await fs.writeFile(path.join(pkg,'recovered-fourth-stack.mjs'),prodStack.replaceAll('./live-flash-decision-port-v1.mjs','./recovered-fourth-port.mjs'),{mode:0o600});
 const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot}=await local('packages/online-agent-session/recovered-fourth-stack.mjs');
 const {DECISION_CHANGE_REVIEW_V1}=await local('packages/online-agent-session/decision-change-review-v1.mjs');
 const {wave4OriginalBattleProfile:profile}=await local('scripts/support/wave4-original-openai-worker.mjs');
 const {readWave4DevelopmentCredential}=await local('scripts/support/wave4-development-keychain.mjs');
 const {createStarcraftTmgSceneQueryServiceV1:createScene}=await local('packages/online-agent-session/scene-query-service-v1.mjs');
 const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));
 assert.equal(routedStrategySnapshot(entries,snapshot.ownFaction,snapshot.opponentFaction).skillSetHash,snapshot.skillSetHash);
 assert.equal(profile.model,bindings.model);assert.equal(profile.retryPolicy.maxAttempts,1);
 const isolated={...world,envelope:env,stateRevision:15,roomRevision:15,privateJournalSequence:env.privateJournalSequence,acceptedReceiptCount:15};
 const ro=()=>{throw Error('READONLY')};const scene=createScene({seatKey:'player2',rulesRuntime:bound,roomStore:{loadRoom:async id=>id===host.roomId?isolated:null,createRoom:ro,commit:ro,readJournal:ro,loadReplayBundle:ro,health:async()=>({ok:true})}});
 seed.revision=0;seed.budget.maxProviderCalls=seed.usage.providerCalls+1;
 const db=createStore({filename:st});
 try{const old=await db.load(seed.scope.scopeKey);if(old===null || !old?.record && !old?.scope){const inserted=await db.commit(seed.scope.scopeKey,null,seed);assert.ok(inserted.ok,JSON.stringify(inserted).slice(0,200))}}finally{db.close();}
 const start=performance.now();
 let stack;
 try{
 stack=await createStack({roomId:host.roomId,seatKey:'player2',matchBinding:src.roomProjection.matchBinding,dataDirectory:dir,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,providerProfiles:[profile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,enableChangedRangedPair:true,checkFirstActorPerspective:true,bindFirstActorEvidence:true,comparisonPolicy:'consequences',maxQueriesPerRound:1,decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);return unpack(path.join(snapshotDir,h+'.prompt.private.gz'))},onPromptArtifact:async a=>{
    const norm=({sessionId,sessionBindingHash,promptArtifactHash,...rest})=>rest;
    assert.deepEqual(norm(a),norm(retained));assert.equal(a.nodes.find(n=>n.nodeId==='agent-stage').content.terminalSubmissionForced,true);
    await fs.writeFile(f('request-started.once'),JSON.stringify({when:new Date().toISOString(),originalPrompt:fourth.promptHash,originalAttempt:fourth.attemptId,rebound:a.promptArtifactHash,seat:'player2',revision:15}),{flag:'wx',mode:0o600});
    await box(a.promptArtifactHash+'.prompt.private.gz',a);console.log('authorized fourth request released',a.promptArtifactHash);
 },spatialQueryPort:scene});
 const began=performance.now();reply=await stack.decisionPort.decide(structuredClone(src));decisionMs=performance.now()-began;
 await box('reply.private.gz',{reply,decisionMs,includingProviderSetupMs:performance.now()-start});console.log('durable model decision',reply.ok,reply.reason??'');
 }finally{await stack?.close();}
}
const d=new DatabaseSync(st,{readOnly:true});const rec=decode(d.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);d.close();decision=Object.values(rec.decisions).find(c=>c.authority.stateHash===bindings.stateHash);
const ledger=new DatabaseSync(f('provider-attempts.sqlite'),{readOnly:true});
attemptRows=ledger.prepare('select attempt_id,status,reserved_at,dispatched_at,settled_at,usage_known from sc_provider_attempts order by reserved_at').all();ledger.close();
const report={sourceRevision:15,scope:'isolated L / public_hit_log',sourceStateHash:env.stateHash,commonInputHash:bindings.commonInputHash,preservedOutputHashes:audit.attempts.slice(0,3).map(a=>a.outputHash),originalFourth:fourth.attemptId,attemptRows,decisionMs,resumeDecisionOk:reply.ok,reason:reply.reason,proposal:reply.proposal,selectedReason:reply.selectedReason,summary:reply.publicDecisionSummary,planner:decision.plannerResult,forecast:decision.plannerResult?.lifecycleAssessment,finalSafeOutput:decision.attempts[decision.attemptKeys.at(-1)]?.safeOutput};
await pub('decision.public.json',report);
assert.equal(reply.ok,true,reply.reason);assert.equal(attemptRows.length,1);assert.equal(decision.attemptKeys.length,4);assert.equal(decision.processedAttemptKeys.length,4);
let applied,applyMs;
if(await fs.stat(f('accepted.private.gz')).then(()=>true,()=>false)){({applied,applyMs}=await unpack(f('accepted.private.gz')))}else{
 const start=performance.now(),seatAuthority=grant('player2');
 const p=engine.preview({envelope:env,seatAuthority,proposal:reply.proposal});assert.ok(p.ok,p.reason);
 const c=engine.confirmPreview({envelope:env,seatAuthority,preview:p.preview});assert.ok(c.ok,c.reason);
 const lease=engine.issueControlLease({seatAuthority,sessionId:'isolated-L-recovered-player2',leaseFence:1,issuedAtRoomRevision:15});
 const a=engine.apply({envelope:env,expectedStateRevision:15,seatAuthority,controlLease:lease,preview:p.preview,confirmation:c.confirmation,idempotencyKey:'isolated-L-recovered-'+p.preview.previewId});assert.ok(a.ok,a.reason);
 applyMs=performance.now()-start;applied={receipt:a.receipt,envelope:a.envelope};await box('accepted.private.gz',{applied,applyMs});console.log('fresh r16 receipt written',applied.receipt.journalHash,applyMs);
}
const replay=engine.replay({initialEnvelope:env,journal:[applied.receipt]});assert.ok(replay.ok,replay.reason);assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);
const menus={};for(const seat of ['player1','player2']){let m=engine.legalSpace(applied.envelope,{seatAuthority:grant(seat)});menus[seat]=[...m.finiteActions.map(f=>f.action.actionType),...m.parameterDomains.map(d=>d.actionType)];}
const next=applied.envelope;Object.assign(report,{applyMs,resumeWholeMs:decisionMs+applyMs,round:next.state.round,phase:next.state.phase,revision:next.stateRevision,score:next.state.scores,acceptedAction:applied.receipt.action,receiptHash:applied.receipt.journalHash,previousHead:env.journalHeadHash,nextHead:next.journalHeadHash,postHash:next.stateHash,replayHash:replay.envelope.stateHash,menus,log:next.state.log.slice(env.state.log.length)});
await pub('result.public.json',report);console.log('one hand complete',next.stateRevision,next.stateHash,JSON.stringify(menus));}
