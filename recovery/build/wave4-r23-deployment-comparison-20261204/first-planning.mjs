import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import {gunzipSync,gzipSync} from 'node:zlib';
const D=import.meta.dirname, RT="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime", LAB="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch/decision-review-repair-20261203/opponent-impact/paired-planner/l-defence-followup-v1",out=path.join(D,'planning'),restart=path.resolve(LAB,'../../../../..');const local=n=>import(path.join(RT,n)),unpack=async f=>JSON.parse(gunzipSync(await fs.readFile(f))),load=async f=>JSON.parse(await fs.readFile(f));
await fs.mkdir(out,{mode:0o700,recursive:true});
const paidLock=path.join(out,'request-started.once');
if(await fs.stat(paidLock).then(()=>true,()=>false) && !process.argv.includes('--check-footprints')) {
 if(process.argv.includes('--live'))throw Error('R23_AUTHORIZED_FIRST_PLANNING_ALREADY_DISPATCHED');
 console.log('Retained paid comparison is sealed; use --check-footprints for the offline regression.');
 process.exit(0);
}
const write=async(n,value)=>{const tmp=path.join(out,n+'.incoming');await fs.writeFile(tmp,JSON.stringify(value,null,2),{mode:0o600});await fs.rename(tmp,path.join(out,n));};
const launch=await load(path.join(restart,'launch.public.json')),hold=async()=>(await load(path.join(restart,'watch/runner-maintenance.request.public.json'))).hold;assert.equal(await hold(),true);
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const {createSqliteStarcraftTmgLiveDecisionStoreV1:store,decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot}=await local('packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
const {DECISION_CHANGE_REVIEW_V1}=await local('packages/online-agent-session/decision-change-review-v1.mjs');
const {wave4OriginalBattleProfile:profile}=await local('scripts/support/wave4-original-openai-worker.mjs');
const {readWave4DevelopmentCredential}=await local('scripts/support/wave4-development-keychain.mjs');
const {collectDeploymentPeerEvidence:peer}=await local('packages/online-agent-session/deployment-peer-evidence-v1.mjs');
const restored=await unpack(path.resolve(LAB,'../../../completed-r23-source.private.json.gz')),seed=structuredClone(restored.record),key=restored.choiceKey,orig=restored.record.decisions[key],scoped=await load(path.resolve(LAB,'../comparison-transfer-v4/R23-scoped/result.public.json'));
assert.equal(launch.roomId,seed.scope.roomId);assert.equal(orig.authority.stateRevision,23);assert.equal(seed.scope.seatKey,'player2');
const src={...restored.input,matchMemory:restored.input.matchMemory||restored.input.memory||null};const shot=await unpack(path.join(D,'state/alternative-receipt.private.gz'));const {queryReceiptHash,...body}=shot.receipt;assert.equal(queryReceiptHash,hash(body));assert.equal(shot.receipt.status,'exact');
const checks=await load(path.join(D,'previews.public.json'));assert.equal(checks.stateHash,orig.authority.stateHash);assert.equal(checks.rows.length,2);
seed.decisions=Object.fromEntries(Object.entries(seed.decisions).filter(([k,c])=>c.authority.stateRevision<23||k===key));
const archiveMenu=src.legalSpace;
const nativeMenu=await unpack(path.join(D,'state/native-legal.private.gz'));
for(const k of ['roomId','stateRevision','stateHash','legalSpaceHash','matchBindingHash'])assert.equal(nativeMenu[k],archiveMenu[k]);
assert.equal(nativeMenu.sideKey,seed.scope.seatKey);assert.equal(nativeMenu.parameterDomains.length,archiveMenu.parameterDomainCount);
assert.deepEqual(new Set(nativeMenu.parameterDomains.map(d=>d.domainId)),new Set(src.spatialActionSpace.parameterDomains.map(d=>d.domainId)));
src.legalSpace=nativeMenu;
const choice=seed.decisions[key];Object.assign(choice,{comparisonPolicy:'scoped',status:'generating',stage:'planning',plannerResult:null,attemptKeys:[],processedAttemptKeys:[],providerContinuationMessages:[],queryRounds:0,stageQueryRounds:1,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,terminalFormatRepairPending:false,lastSemanticFailureSignature:null,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null,completedAt:null,attempts:{},semanticCorrectionFeedbackHistory:[]});delete choice.plannerResultAttemptKey;delete choice.decisionChangeReviewContext;delete choice.decisionReviewSnapshot;
seed.revision=0;seed.budget.maxProviderCalls=seed.usage.providerCalls+1;
let planningQueries=0;const readPeer=async req=>{assert.deepEqual(req,shot.request);return structuredClone(shot.receipt)};
const evidence=await peer(src,choice,readPeer);assert.deepEqual(evidence.summary.rows.map(r=>r.status),['checked','checked']);assert.deepEqual(evidence.summary.rows.map(r=>r.remainingSupplyIfDeployed),[0,1]);assert.ok(evidence.summary.rows.every(r=>r.markers.length));
for (const [i,r] of evidence.summary.rows.entries()) {
 assert.equal(r.actionHash,checks.rows[i].actionHash);
 assert.equal(r.candidateId,checks.rows[i].domainId);
 assert.equal(r.unitId,checks.rows[i].unit);
}

assert.equal(await peer(src,{...choice,stage:'action'},()=>assert.fail('unexpected query')),null);
const cached=await peer(src,{...choice,queryReceipts:[...choice.queryReceipts,shot.receipt]},()=>assert.fail('unexpected query'));assert.equal(cached.receipt,null);assert.deepEqual(cached.summary.rows,evidence.summary.rows);
assert.equal(await peer(src,{...choice,authority:{...choice.authority,stateHash:'other'}},()=>assert.fail('unexpected query')),null);
const wrong = await peer(src,choice,async()=>({...shot.receipt,authority:{...shot.receipt.authority,seatKey:'player1'}}));assert.equal(wrong.summary.rows[1].status,'unverified');
const miss=await peer(src,choice,async()=>({...shot.receipt,ok:false,status:'unknown',rulesAuthority:false,reason:'RULES_QUERY_NO_LEGAL_FORMATION_OPTION',result:null,repairContext:{domainId:shot.request.arguments.domainId}}));assert.equal(miss.summary.rows[1].status,'bounded_miss');
if(process.argv.includes('--check-footprints')) {
 const {candidateEvidenceFacts}=await local('packages/online-agent-session/candidate-evidence-facts-v1.mjs');
 const facts=candidateEvidenceFacts(src,{...choice,queryReceipts:[...choice.queryReceipts,shot.receipt],deploymentPeerEvidence:evidence.summary}).filter(f=>f.scope==='sampled_deployment');
 const rows=evidence.summary.rows;
 assert.deepEqual(rows.map(r=>r.footprint),[
   {modelCount:3,widthMilliInches:3311,depthMilliInches:3079},
   {modelCount:2,widthMilliInches:4099,depthMilliInches:1973},
 ]);
 for (const row of rows) {
   const fact=facts.find(f=>f.candidateId===row.candidateId && f.sourceRef===row.receiptHash);
   assert.deepEqual(fact.value.footprint,row.footprint);
 }
 const paid=await load(path.join(out,'result.public.json'));
 assert.equal(paid.attempts.length,1);assert.equal(paid.attempts[0].status,'completed');
 const prompt=await unpack(path.join(out,'first-prompt.private.gz'));
 const paidRows=prompt.nodes.find(n=>n.nodeId==='deployment-placement-comparison').content.rows;
 assert.ok(paidRows.every(r=>!Object.hasOwn(r,'footprint')));
 await write('footprint-regression.public.json',{stateHash:checks.stateHash,source:'native_tactical_metrics_same_formations',rows:rows.map(r=>({unit:r.unitId,receipt:r.receiptHash,footprint:r.footprint})),citableFacts:facts.map(f=>({candidateId:f.candidateId,sourceRef:f.sourceRef,factId:f.factId})),additionalProviderCalls:0});
 process.exit(0);
}
await write('offline.public.json',{stateHash:orig.authority.stateHash,phase:'movement',seat:'player2',summary:evidence.summary,legacyScopedChoice:scoped.newPlanner?.recommendedCandidateId,request:shot.request,nativeQueryMs:shot.ms,controls:['no action-stage lookup','no duplicate pair','foreign authority ignored','unverified distinct from bounded miss']});
if(!process.argv.includes('--live'))process.exit(0);
const dbFile=path.join(out,'live-decisions.sqlite'),providerFile=path.join(out,'provider-attempts.sqlite'),lockfile=path.join(out,'request-started.once');
assert.equal(await fs.stat(lockfile).then(()=>true,()=>false),false,'authorized generation already dispatched');
const db=store({filename:dbFile});try{if(!await db.load(seed.scope.scopeKey))assert.ok((await db.commit(seed.scope.scopeKey,null,seed)).ok)}finally{db.close()}
const ss=seed.strategySkillSnapshot,entries=ss.skills.map((skill,i)=>({role:ss.skillRefs[i].role,skill,factionRecordKey:ss.ownFaction,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction}));assert.equal(routedStrategySnapshot(entries,ss.ownFaction,ss.opponentFaction).skillSetHash,ss.skillSetHash);assert.equal(profile.retryPolicy.maxAttempts,1);
let stack,systemError,decided,ms;const start=performance.now();try{
 stack=await createStack({roomId:launch.roomId,seatKey:'player2',matchBinding:src.roomProjection.matchBinding,dataDirectory:out,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,strategyEntries:entries,providerProfiles:[profile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,comparisonPolicy:'scoped',decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
 credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);const a=await load(path.join(launch.roomDirectory,'player2',h+'.prompt.json'));assert.equal(a.promptArtifactHash,h);return a;},
 spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},async query({request}){
 if(request.requestId===shot.request.requestId){assert.equal(++planningQueries,1);return readPeer(request)}
 throw Error('R23_FIRST_PLANNING_ONLY');}},
 onPromptArtifact:async a=>{const n=id=>a.nodes.find(n=>n.nodeId===id)?.content;assert.equal(n('agent-stage').stage,'planning');assert.equal(n('agent-stage').terminalSubmissionForced,true);assert.deepEqual(n('deployment-placement-comparison'),evidence.summary);const pf=n('candidate-evidence-facts').facts.filter(f=>f.scope==='sampled_deployment');assert.deepEqual(new Set(pf.map(f=>f.sourceRef)),new Set(evidence.summary.rows.map(r=>r.receiptHash)));assert.equal(planningQueries,1);assert.equal(await hold(),true);
 await fs.writeFile(path.join(out,'first-prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});
 await fs.writeFile(lockfile,JSON.stringify({utc:new Date().toISOString(),stage:'planning',stateHash:orig.authority.stateHash,promptHash:a.promptArtifactHash,maximum:1}),{mode:0o600,flag:'wx'});console.log('authorized single planning request released');}});
 const t=performance.now();decided=await stack.decisionPort.decide(src);ms=performance.now()-t;
}catch(e){systemError={code:e.code??null,message:e.message?.slice(0,250)}}finally{await stack?.close();}
const read=new DatabaseSync(dbFile,{readOnly:true});const rec=decode(read.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);read.close();const final=rec.decisions[key];
let attempts=[];if(await fs.stat(providerFile).then(()=>true,()=>false)){const ledger=new DatabaseSync(providerFile,{readOnly:true});attempts=ledger.prepare('select status,attempt_id,reserved_at,dispatched_at,settled_at,usage_known,prompt_assembly_hash from sc_provider_attempts order by reserved_at').all();ledger.close();}
const submissions=Object.values(final.attempts||{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls||[]).map(t=>({tool:t.name,arguments:t.arguments})));
const result={roomId:launch.roomId,revision:23,stateHash:orig.authority.stateHash,sourceInputHash:hash(restored.input),baselineCandidate:scoped.newPlanner?.recommendedCandidateId,sourceSnapshots:checks.rows,attempts,systemError,submissions,validatedPlanner:final.plannerResult||null,corrections:final.semanticCorrectionFeedbackHistory||[],decisionStatus:final.status,decisionPortReason:decided?.reason??null,elapsedMs:performance.now()-start,decideMs:ms,originalHold:await hold(),committedRoomActions:0};
await write('result.public.json',result);console.log('ended',attempts.map(a=>a.status),systemError,submissions.map(x=>x.tool),!!final.plannerResult,decided?.reason,ms);assert.equal(attempts.length,1);
