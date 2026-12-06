import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1,decodeStarcraftTmgLiveDecisionRecordV1} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveOpponentProviderStackV1,routedStrategySnapshot} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {DECISION_CHANGE_REVIEW_V1} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/decision-change-review-v1.mjs';
import {wave4OriginalBattleProfile} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-original-openai-worker.mjs';import {readWave4DevelopmentCredential} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-development-keychain.mjs';import {atomicWrite} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/lib/development-context.mjs';
const root=process.cwd(),restart=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203'),dir=path.join(restart,'watch/decision-review-repair-20261203'),mode=process.argv[3],originalTrial=path.join(import.meta.dirname,'R23-'+mode),trial=originalTrial+'-dns-recovery';
const decodeFailure=decodeStarcraftTmgLiveDecisionRecordV1;async function verifyUnsentTrial(directory) {
  const attempts = new DatabaseSync(path.join(directory,'provider-attempts.sqlite'),{readOnly:true});
  try {
    const rows=attempts.prepare('select status,charged_units,usage_known,reported_total_units,retry_authorization_required from sc_provider_attempts').all();
    assert.equal(rows.length,1);
    const a=rows[0];assert.ok(a.status==='failed' && a.charged_units===0 && a.usage_known===1 && a.reported_total_units===0 && a.retry_authorization_required===0);
  } finally {attempts.close();}
  const failure=JSON.parse(await fs.readFile(path.join(directory,'result.public.json'),'utf8'));
  assert.equal(failure.outcome?.reason||failure.portResult,'provider_dns_resolution_failed');
  const db=new DatabaseSync(path.join(directory,'live-decisions.sqlite'),{readOnly:true});
  try {
    const record=decodeFailure(db.prepare('select record_json from sc_live_decision_records').get().record_json);
    const c=Object.values(record.decisions).find(x=>x.authority.stateRevision===(failure.sourceRevision||10));
    const entries=Object.values(c.attempts);
    assert.equal(entries.length,1);assert.equal(entries[0].status,'provider_failed_not_sent');
    assert.equal(entries[0].failure,'provider_dns_resolution_failed');assert.ok(!entries[0].safeOutput);
  } finally {db.close();}
}

await verifyUnsentTrial(originalTrial);
assert.ok(['facts','shared'].includes(mode));
assert.ok(process.argv.length===4&&['--prepare-only','--live'].includes(process.argv[2]),'REVIEW_TRIAL_EXPLICIT_MODE_REQUIRED');
const source=JSON.parse(gunzipSync(await fs.readFile(path.join(dir,'completed-r23-source.private.json.gz')))),launch=JSON.parse(await fs.readFile(path.join(restart,'launch.public.json'),'utf8')),pause=JSON.parse(await fs.readFile(path.join(restart,'watch/runner-maintenance.request.public.json'),'utf8'));
assert.equal(pause.hold,true,'SOURCE_ROOM_MUST_REMAIN_PAUSED');assert.equal(launch.roomId,source.record.scope.roomId);
const original=source.record.decisions[source.choiceKey],snapshot=source.record.strategySkillSnapshot;
const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));assert.equal(routedStrategySnapshot(entries,snapshot.ownFaction,snapshot.opponentFaction).skillSetHash,snapshot.skillSetHash);
const seed=structuredClone(source.record);seed.decisions=Object.fromEntries(Object.entries(seed.decisions).filter(([k,c])=>c.authority.stateRevision<23||k===source.choiceKey));
const choice=seed.decisions[source.choiceKey];choice.comparisonPolicy=mode;Object.assign(choice,{status:'generating',stage:'planning',plannerResult:null,attemptKeys:[],processedAttemptKeys:[],providerContinuationMessages:[],queryRounds:0,stageQueryRounds:1,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,terminalFormatRepairPending:false,lastSemanticFailureSignature:null,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null,completedAt:null,attempts:{},semanticCorrectionFeedbackHistory:[]});delete choice.plannerResultAttemptKey;delete choice.decisionChangeReviewContext;delete choice.decisionReviewSnapshot;
seed.revision=0;const maximumNewProviderCalls=1;seed.budget.maxProviderCalls=seed.usage.providerCalls+maximumNewProviderCalls;
await fs.mkdir(trial,{recursive:true,mode:0o700});const preparedFile=path.join(trial,'prepared.public.json');
const prepared={schemaVersion:'wave4_isolated_decision_review_trial_preparation_v1',roomId:launch.roomId,sourceRevision:23,sourceStateHash:original.authority.stateHash,sourceRecordHash:hash(source.record),sourceInputHash:hash(source.input),originalPaidRepliesNotResentAsBaseline:true,retainedNativeReceiptHashes:choice.queryReceipts.map(r=>r.queryReceiptHash),originalModel:wave4OriginalBattleProfile.model,profileHash:wave4OriginalBattleProfile.integrity.hash,skillSetHash:snapshot.skillSetHash,policyVersion:DECISION_CHANGE_REVIEW_V1,maximumNewProviderCalls,sourceUsageCarriedSeparately:seed.usage.providerCalls,scope:'isolated_planning_and_readonly_receipt_reuse_no_room_driver',sourceRoomMutationsAllowed:false,originalRoomRemainsPaused:true,trainingTruth:false};
if(process.argv[2]==='--prepare-only'){
 let previous=null;try{previous=JSON.parse(await fs.readFile(preparedFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(previous)assert.deepEqual(previous,prepared);else{const store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:path.join(trial,'live-decisions.sqlite')});try{assert.equal((await store.commit(seed.scope.scopeKey,null,seed)).ok,true);}finally{store.close();}await atomicWrite(preparedFile,JSON.stringify(prepared,null,2)+'\n');}
 console.log(JSON.stringify({prepared:true,...prepared,providerCalls:0}));
}else{
 assert.deepEqual(JSON.parse(await fs.readFile(preparedFile,'utf8')),prepared);const lock=await fs.open(path.join(trial,'run-once.lock'),'wx');await lock.writeFile(JSON.stringify({pid:process.pid,startedAt:new Date().toISOString(),maximumNewProviderCalls}));await lock.close();
 const roomDb=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true});const sourceHead=()=>roomDb.prepare('SELECT state_revision,aggregate_cipher FROM sc_rooms WHERE room_id=?').get(launch.roomId);const beforeHead=hash(sourceHead());const beforeProviders={};for(const seat of ['player1','player2']){const db=new DatabaseSync(path.join(launch.roomDirectory,seat,'provider-attempts.sqlite'),{readOnly:true});beforeProviders[seat]=hash(db.prepare('SELECT * FROM sc_provider_attempts ORDER BY attempt_id').all());db.close();}
 const queryLog=[];const started=performance.now();let stack,outcome;
 try{
  stack=await createStarcraftTmgLiveOpponentProviderStackV1({roomId:launch.roomId,seatKey:'player2',matchBinding:source.input.roomProjection.matchBinding,dataDirectory:trial,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,providerProfiles:[wave4OriginalBattleProfile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,comparisonPolicy:mode,decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
   credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
   readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);return JSON.parse(await fs.readFile(path.join(launch.roomDirectory,'player2',h+'.prompt.json'),'utf8'));},
   onPromptArtifact:async artifact=>{const stage=artifact.nodes.find(n=>n.nodeId==='agent-stage').content.stage;
    if (stage!=='planning') throw Error('PLANNING_ONLY');
    assert.equal(artifact.nodes.some(n=>n.nodeId==='candidate-comparison'),mode==='shared');
    assert.equal(artifact.nodes.some(n=>n.nodeId==='assault-first-actor-consequences'),false);
    await atomicWrite(path.join(trial,artifact.promptArtifactHash+'.prompt.json'),JSON.stringify(artifact));},
   spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},async query({request}){queryLog.push({queryKind:request.queryKind,arguments:request.arguments});const q=request.arguments||{};
    const cached=original.queryReceipts.find(r=>r.queryKind===request.queryKind&&r.status==='exact'&&r.result?.domainId===q.domainId&&request.queryKind==='instantiate_parameterized_action'&&hash(r.result.canonicalParameters)===hash(q.parameters));if(cached)return structuredClone(cached);
    throw Object.assign(Error('ISOLATED_TRIAL_NEW_RULES_QUERY_NOT_EXECUTED'),{code:'ISOLATED_TRIAL_NEW_RULES_QUERY_NOT_EXECUTED'});
   }} });
  outcome=await stack.decisionPort.decide({...source.input,matchMemory:source.input.matchMemory||source.input.memory||null});
 }finally{await stack?.close();}
 const db=new DatabaseSync(path.join(trial,'live-decisions.sqlite'),{readOnly:true});const finalRecord=decodeStarcraftTmgLiveDecisionRecordV1(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);db.close();const final=finalRecord.decisions[source.choiceKey];
 const attemptsDb=new DatabaseSync(path.join(trial,'provider-attempts.sqlite'),{readOnly:true});const attempts=attemptsDb.prepare('SELECT attempt_id,status,reserved_at,settled_at FROM sc_provider_attempts ORDER BY reserved_at').all();attemptsDb.close();assert.ok(attempts.length<=maximumNewProviderCalls);assert.equal(hash(sourceHead()),beforeHead,'SOURCE_ROOM_CHANGED');roomDb.close();for(const seat of ['player1','player2']){const db=new DatabaseSync(path.join(launch.roomDirectory,seat,'provider-attempts.sqlite'),{readOnly:true});assert.equal(hash(db.prepare('SELECT * FROM sc_provider_attempts ORDER BY attempt_id').all()),beforeProviders[seat],'SOURCE_PROVIDER_LEDGER_CHANGED');db.close();}
 const submissions=Object.values(final.attempts||{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls||[]).map(t=>({name:t.name,id:t.arguments?.recommendedCandidateId,comparison:t.arguments?.candidateComparisons,goal:t.arguments?.plan?.currentGoal,assessment:t.arguments?.assessment,review:t.arguments?.decisionChangeReview,follow:t.arguments?.lifecycleAssessment?.plannedFollowUpActions})));const result={mode,submissions,schemaVersion:'wave4_isolated_decision_review_live_trial_v1',sourceRevision:23,sourceStateHash:original.authority.stateHash,sourceRoomUnchanged:true,sourceProviderLedgersUnchanged:true,originalRoomRemainsPaused:JSON.parse(await fs.readFile(path.join(restart,'watch/runner-maintenance.request.public.json'),'utf8')).hold,providerCalls:attempts.length,providerStatusCounts:Object.fromEntries([...new Set(attempts.map(a=>a.status))].map(s=>[s,attempts.filter(a=>a.status===s).length])),providerRequests:attempts,wallMilliseconds:performance.now()-started,sourcePlanner:{candidateId:original.plannerResult.recommendedCandidateId,assessment:original.plannerResult.assessment},newPlanner:final.plannerResult,intermediatePlanners:final.failedPlannerResults||[],status:final.status,stage:final.stage,outcome:{ok:outcome?.ok,reason:outcome?.reason},queryLog,newRulesQueriesExecuted:0,roomMutationCalls:0,fullActionCompleted:final.status==='completed',strategyImprovementProven:false,trainingTruth:false};
 await atomicWrite(path.join(trial,'result.public.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({providerCalls:result.providerCalls,providerStatusCounts:result.providerStatusCounts,status:result.status,stage:result.stage,outcome:result.outcome,validatedPlanning:!!result.newPlanner?.decisionChangeReview,selectedCandidateChanged:!!result.newPlanner&&result.newPlanner.recommendedCandidateId!==result.sourcePlanner.candidateId,verdict:result.newPlanner?.assessment?.verdict,wallMilliseconds:result.wallMilliseconds,sourceRoomUnchanged:true,originalRoomRemainsPaused:result.originalRoomRemainsPaused,roomMutationCalls:0,report:path.join(trial,'result.public.json')}));
}
