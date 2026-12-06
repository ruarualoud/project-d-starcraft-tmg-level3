import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import {gunzipSync,gzipSync} from 'node:zlib';
const D=import.meta.dirname, prev=path.resolve(D,'../wave4-r23-deployment-comparison-20261204');
const lastDir=path.resolve(D,'../wave4-r23-deployment-five-questions-20261204');
const live=process.argv.includes('--live');
if(!live)globalThis.fetch=()=>{throw Error('OFFLINE_PREFLIGHT_NO_NETWORK')};
const RT="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime", LAB="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch/decision-review-repair-20261203/opponent-impact/paired-planner/l-defence-followup-v1",out=path.join(D,live?'planning':process.argv.includes('--verify-final')?'preflight-final':'preflight'),restart=path.resolve(LAB,'../../../../..');const local=n=>import(path.join(RT,n)),unpack=async f=>JSON.parse(gunzipSync(await fs.readFile(f))),load=async f=>JSON.parse(await fs.readFile(f));
await fs.mkdir(out,{mode:0o700,recursive:true});
if (live) {
 const check=await load(path.join(D,'preflight','verified.public.json'));assert.equal(check.onlyDeploymentReviewChanged,true);
 assert.equal(await fs.stat(path.join(out,'request-started.once')).then(()=>true,()=>false),false,'single model call already released');
}
const write=async(n,value)=>{const tmp=path.join(out,n+'.incoming');await fs.writeFile(tmp,JSON.stringify(value,null,2),{mode:0o600});await fs.rename(tmp,path.join(out,n));};
const launch=await load(path.join(restart,'launch.public.json')),hold=async()=>(await load(path.join(restart,'watch/runner-maintenance.request.public.json'))).hold;assert.equal(await hold(),true);
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const {createSqliteStarcraftTmgLiveDecisionStoreV1:store,decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot}=await local('packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
const {DECISION_CHANGE_REVIEW_V1}=await local('packages/online-agent-session/decision-change-review-v1.mjs');
const {wave4OriginalBattleProfile:profile}=await local('scripts/support/wave4-original-openai-worker.mjs');
const {readWave4DevelopmentCredential}=await local('scripts/support/wave4-development-keychain.mjs');
const {isReserveUnitChoice}=await local('packages/online-agent-session/deployment-choice-review-v1.mjs');
const {BOUND_DEPLOYMENT_REVIEW_V2:version,boundDeploymentFields:fields,boundDeploymentRows,readBoundDeploymentReview}=await local('packages/online-agent-session/bound-deployment-review-v2.mjs');
const last=await load(path.join(lastDir,'planning/result.public.json')),oldPrompt=await unpack(path.join(lastDir,'planning/first-prompt.private.gz'));

const node=(a,id)=>a.nodes.find(n=>n.nodeId===id)?.content;
function readOldChoice(file) {
 const db=new DatabaseSync(file,{readOnly:true});
 try{return decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json)}finally{db.close()}
}

const restored=await unpack(path.resolve(LAB,'../../../completed-r23-source.private.json.gz')),seed=structuredClone(restored.record),key=restored.choiceKey,orig=restored.record.decisions[key];
assert.equal(launch.roomId,seed.scope.roomId);assert.equal(orig.authority.stateRevision,23);assert.equal(seed.scope.seatKey,'player2');
const src={...restored.input,matchMemory:restored.input.matchMemory||restored.input.memory||null};const shot=await unpack(path.join(prev,'state/alternative-receipt.private.gz'));const {queryReceiptHash,...body}=shot.receipt;assert.equal(queryReceiptHash,hash(body));assert.equal(shot.receipt.status,'exact');
const checks=await load(path.join(prev,'previews.public.json'));assert.equal(checks.stateHash,orig.authority.stateHash);assert.equal(checks.rows.length,2);
seed.decisions=Object.fromEntries(Object.entries(seed.decisions).filter(([k,c])=>c.authority.stateRevision<23||k===key));
const archiveMenu=src.legalSpace;
const nativeMenu=await unpack(path.join(prev,'state/native-legal.private.gz'));
for(const k of ['roomId','stateRevision','stateHash','legalSpaceHash','matchBindingHash'])assert.equal(nativeMenu[k],archiveMenu[k]);
assert.equal(nativeMenu.sideKey,seed.scope.seatKey);assert.equal(nativeMenu.parameterDomains.length,archiveMenu.parameterDomainCount);
assert.deepEqual(new Set(nativeMenu.parameterDomains.map(d=>d.domainId)),new Set(src.spatialActionSpace.parameterDomains.map(d=>d.domainId)));
src.legalSpace=nativeMenu;
const choice=seed.decisions[key];Object.assign(choice,{comparisonPolicy:'scoped',status:'generating',stage:'planning',plannerResult:null,attemptKeys:[],processedAttemptKeys:[],providerContinuationMessages:[],queryRounds:0,stageQueryRounds:1,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,terminalFormatRepairPending:false,lastSemanticFailureSignature:null,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null,completedAt:null,attempts:{},semanticCorrectionFeedbackHistory:[]});delete choice.plannerResultAttemptKey;delete choice.decisionChangeReviewContext;delete choice.decisionReviewSnapshot;
seed.revision=0;seed.budget.maxProviderCalls=seed.usage.providerCalls+1;
assert.equal(hash(restored.input),last.sourceInputHash);
assert.equal(orig.authority.stateHash,last.stateHash);
assert.equal(last.submissions[0].arguments.recommendedCandidateId,last.validatedPlanner.recommendedCandidateId);
const priorChoice=readOldChoice(path.join(prev,'planning/live-decisions.sqlite')).decisions[key];
const pair=node(oldPrompt,'deployment-placement-comparison');
assert.equal(pair.authority.seatKey,seed.scope.seatKey);
assert.equal(pair.authority.stateHash,orig.authority.stateHash);
assert.deepEqual(pair.rows.map(r=>r.actionHash),checks.rows.map(r=>r.actionHash));
assert.deepEqual(pair.rows.map(r=>r.remainingSupplyIfDeployed),[0,1]);
assert(pair.rows.every(r=>r.status==='checked' && !Object.hasOwn(r,'footprint')));
choice.deploymentChoiceReviewVersion=version;
choice.deploymentPeerEvidence=structuredClone(pair);
choice.queryReceipts.push(shot.receipt);
choice.formationQueryRequestKeys={...choice.formationQueryRequestKeys,[queryReceiptHash]:priorChoice.formationQueryRequestKeys[queryReceiptHash]};
assert(isReserveUnitChoice(src));
assert(!isReserveUnitChoice({...src,roomProjection:{...src.roomProjection,state:{phase:'combat'}}}));
const d0=src.spatialActionSpace.parameterDomains[0];
assert(!isReserveUnitChoice({...src,spatialActionSpace:{...src.spatialActionSpace,parameterDomains:[d0,d0]}}));
assert(!isReserveUnitChoice({...src,spatialActionSpace:{...src.spatialActionSpace,parameterDomains:[...src.spatialActionSpace.parameterDomains,{actionType:'move',pieceId:'another'}]}}));
const expectedRows=boundDeploymentRows(src,choice);
assert.deepEqual(expectedRows.map(r=>[r.unitId,r.modelCount,r.supplyCost,r.remainingSupply]),[['player2-exact-repair-1',3,2,0],['sentry',2,1,1]]);
assert.deepEqual(expectedRows.map(r=>r.actionHash),checks.rows.map(r=>r.actionHash));
assert.deepEqual(expectedRows.map(r=>r.candidateId),checks.rows.map(r=>r.domainId));
const keyIssue=code=>Error(code);
const sample=ref=>({deploymentChoiceReview:{selectedRow:ref,goal:'goal',opponentEffect:'unknown',payoffStatus:'unresolved',marginalPayoff:'unresolved',switchIf:'if conditions change'}});
const [aRow,bRow]=expectedRows;
assert.throws(()=>readBoundDeploymentReview(last.submissions[0].arguments,expectedRows,aRow.candidateId,keyIssue),/ROW_MISMATCH/);
assert.throws(()=>readBoundDeploymentReview(sample('B'),expectedRows,aRow.candidateId,keyIssue),/ROW_MISMATCH/);
assert.throws(()=>readBoundDeploymentReview(sample('A'),expectedRows,bRow.candidateId,keyIssue),/ROW_MISMATCH/);
assert.throws(()=>readBoundDeploymentReview({deploymentChoiceReview:{...sample('A').deploymentChoiceReview,modelCount:3}},expectedRows,aRow.candidateId,keyIssue),/READ_ONLY/);
for(const row of expectedRows)assert.deepEqual(readBoundDeploymentReview(sample(row.ref),expectedRows,row.candidateId,keyIssue).comparedPlacements,expectedRows);
const otherId=src.spatialActionSpace.parameterDomains.find(d=>!expectedRows.some(r=>r.candidateId===d.domainId)).domainId;
assert.equal(readBoundDeploymentReview(sample('other_current_choice'),expectedRows,otherId,keyIssue).selectedRow,'other_current_choice');
assert.equal(boundDeploymentRows(src,{...choice,stage:'action'}),null);
assert.equal(boundDeploymentRows(src,{...choice,authority:{...choice.authority,stateRevision:24}}),null);
const wrongLayout=structuredClone(pair);wrongLayout.rows[1].actionHash=wrongLayout.rows[0].actionHash;
assert.equal(boundDeploymentRows(src,{...choice,deploymentPeerEvidence:wrongLayout}),null);
const wrongSeat=structuredClone(pair);wrongSeat.authority.seatKey='player1';
assert.equal(boundDeploymentRows(src,{...choice,deploymentPeerEvidence:wrongSeat}),null);
const wrongTotals=structuredClone(pair);wrongTotals.rows[1].remainingSupplyIfDeployed=8;
assert.equal(boundDeploymentRows(src,{...choice,deploymentPeerEvidence:wrongTotals})[1].remainingSupply,1);
const survey={version:'reserve_entry_comparison_v1',authority:choice.authority,rows:expectedRows.map(r=>({status:'exact',candidateId:r.candidateId,unit:r.unitId,evidenceRef:r.receiptRef.slice(0,12),actionHash:r.actionHash,actualEntry:r.entry,anchor:r.anchor}))};
const fromSurvey=boundDeploymentRows(src,{...choice,deploymentPeerEvidence:null,deploymentComparison:survey});
assert.deepEqual(fromSurvey.map(r=>[r.modelCount,r.remainingSupply,r.actionHash]),expectedRows.map(r=>[r.modelCount,r.remainingSupply,r.actionHash]));
await write('binding-controls.public.json',{rows:expectedRows,controls:['both deployment candidates can be selected','other legal choices remain available','swapped reference rejected both directions','foreign unit layout cannot form a pair','wrong seat and revision excluded','model-authored count rejected','remaining supply derived from native menu','action stage excluded','fresh survey and retained pair agree','old free-text submission rejected'],providerCallsForControls:0});
let planningQueries=0,verified=false;
const dbFile=path.join(out,'live-decisions.sqlite'),providerFile=path.join(out,'provider-attempts.sqlite'),lockfile=path.join(out,'request-started.once');
assert.equal(await fs.stat(lockfile).then(()=>true,()=>false),false,'authorized generation already dispatched');
const db=store({filename:dbFile});try{if(!await db.load(seed.scope.scopeKey))assert.ok((await db.commit(seed.scope.scopeKey,null,seed)).ok)}finally{db.close()}
const ss=seed.strategySkillSnapshot,entries=ss.skills.map((skill,i)=>({role:ss.skillRefs[i].role,skill,factionRecordKey:ss.ownFaction,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction}));assert.equal(routedStrategySnapshot(entries,ss.ownFaction,ss.opponentFaction).skillSetHash,ss.skillSetHash);assert.equal(profile.retryPolicy.maxAttempts,1);
let stack,systemError,decided,ms;const start=performance.now();try{
 stack=await createStack({roomId:launch.roomId,seatKey:'player2',matchBinding:src.roomProjection.matchBinding,dataDirectory:out,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,strategyEntries:entries,providerProfiles:[profile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,deploymentChoiceReviewVersion:version,comparisonPolicy:'scoped',decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
 credentialIngress:async()=>({credentialBytes:live?await readWave4DevelopmentCredential():Buffer.from('sk-offline-local-only-00000000000000000000000000000000')}),readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);const a=await load(path.join(launch.roomDirectory,'player2',h+'.prompt.json'));assert.equal(a.promptArtifactHash,h);return a;},
 spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},async query({request}){
 planningQueries++;throw Error('BOTH_DEPLOYMENT_RECEIPTS_ALREADY_RETAINED');}},
 onPromptArtifact:async a=>{
 const review=node(a,'deployment-choice-review');assert.deepEqual(review.fields,fields);assert.deepEqual(review.rows,expectedRows);
 const priorNodes=new Map(oldPrompt.nodes.map(n=>[n.nodeId,n.nodeHash]));
 const rest=a.nodes.filter(n=>n.nodeId!=='deployment-choice-review');
 assert.deepEqual(rest.map(n=>n.nodeId),oldPrompt.nodes.filter(n=>n.nodeId!=='deployment-choice-review').map(n=>n.nodeId),'old prompt node sequence');
 const changed=rest.filter(n=>priorNodes.get(n.nodeId)!==n.nodeHash).map(n=>n.nodeId);
 assert.deepEqual(changed,[],'old prompt nodes changed');
 assert.equal(node(a,'agent-stage').stage,'planning');assert.equal(node(a,'agent-stage').terminalSubmissionForced,true);
 assert.deepEqual(a.receipt.queryReceiptHashes,oldPrompt.receipt.queryReceiptHashes);
 assert.deepEqual(a.responseContract,oldPrompt.responseContract);
 const normalized=structuredClone(a.agentLoop),tool=normalized.tools.find(t=>t.function.name==='submit_planning');
 const contract=tool.function.parameters,reviewSchema=contract.properties.deploymentChoiceReview;
 assert.deepEqual(reviewSchema.required,Object.keys(fields));assert(contract.required.includes('deploymentChoiceReview'));
 contract.properties.deploymentChoiceReview=structuredClone(oldPrompt.agentLoop.tools.find(t=>t.function.name==='submit_planning').function.parameters.properties.deploymentChoiceReview);
 assert.deepEqual(normalized,oldPrompt.agentLoop,'tool protocol outside the deployment comparison must match');
 assert.equal(planningQueries,0);assert.equal(await hold(),true);verified=true;
 await write('verified.public.json',{onlyDeploymentReviewChanged:true,matchingOriginalNodes:rest.length,matchingReceiptHashes:a.receipt.queryReceiptHashes,newFieldNames:reviewSchema.required,stage:'planning',spatialCalls:planningQueries,priorPromptHash:oldPrompt.promptArtifactHash,promptHash:a.promptArtifactHash});
 if(!live)throw Error('OFFLINE_PROMPT_VERIFIED');
 await fs.writeFile(path.join(out,'first-prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});
 await fs.writeFile(lockfile,JSON.stringify({utc:new Date().toISOString(),stage:'planning',stateHash:orig.authority.stateHash,promptHash:a.promptArtifactHash,maximum:1}),{mode:0o600,flag:'wx'});console.log('authorized single planning request released');}});
 const t=performance.now();decided=await stack.decisionPort.decide(src);ms=performance.now()-t;
}catch(e){systemError={code:e.code??null,message:e.message?.slice(0,250)}}finally{await stack?.close();}
if(!live) {
 console.log('offline full-prompt comparison',verified,systemError,decided?.reason);
 assert(verified,'full prompt did not pass');process.exit(0);
}
const read=new DatabaseSync(dbFile,{readOnly:true});const rec=decode(read.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);read.close();const final=rec.decisions[key];
let attempts=[];if(await fs.stat(providerFile).then(()=>true,()=>false)){const ledger=new DatabaseSync(providerFile,{readOnly:true});attempts=ledger.prepare('select status,attempt_id,reserved_at,dispatched_at,settled_at,usage_known,reported_input_units,reported_output_units,reported_total_units,prompt_assembly_hash from sc_provider_attempts order by reserved_at').all();ledger.close();}
const submissions=Object.values(final.attempts||{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls||[]).map(t=>({tool:t.name,arguments:t.arguments})));
const result={roomId:launch.roomId,revision:23,stateHash:orig.authority.stateHash,sourceInputHash:hash(restored.input),baselineCandidate:last.validatedPlanner.recommendedCandidateId,sourceSnapshots:checks.rows,attempts,systemError,submissions,validatedPlanner:final.plannerResult||null,corrections:final.semanticCorrectionFeedbackHistory||[],decisionStatus:final.status,decisionPortReason:decided?.reason??null,spatialQueryCalls:planningQueries,verifiedPrompt:verified,elapsedMs:performance.now()-start,decideMs:ms,originalHold:await hold(),committedRoomActions:0};
await write('result.public.json',result);console.log('ended',attempts.map(a=>a.status),systemError,submissions.map(x=>x.tool),!!final.plannerResult,decided?.reason,ms);assert.equal(attempts.length,1);
