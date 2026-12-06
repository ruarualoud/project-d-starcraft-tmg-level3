import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync,gzipSync} from 'node:zlib';
const D=import.meta.dirname,tag=process.argv[2],live=process.argv.includes('--live');assert.equal(tag,'Gate');const roleAudit=process.argv.includes('--roles');if(roleAudit)assert(!live,'offline follow-up only');
const start=performance.now(), file=(n)=>path.join(D,n),json=async(p)=>JSON.parse(await fs.readFile(p)),zip=async(p)=>JSON.parse(gunzipSync(await fs.readFile(p)));
const rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime",lab="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch/decision-review-repair-20261203/opponent-impact/paired-planner",local=n=>import(path.join(rt,n));
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const {createSqliteStarcraftTmgLiveDecisionStoreV1:store,decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot}=await local('packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
const {DECISION_CHANGE_REVIEW_V1}=await local('packages/online-agent-session/decision-change-review-v1.mjs');
const {wave4OriginalBattleProfile:profile}=await local('scripts/support/wave4-original-openai-worker.mjs');
const {readWave4DevelopmentCredential}=await local('scripts/support/wave4-development-keychain.mjs');
const {BOUND_DEPLOYMENT_REVIEW_V2:version,boundDeploymentRows}=await local('packages/online-agent-session/bound-deployment-review-v2.mjs');
if(!live)globalThis.fetch=()=>{throw Error('OFFLINE_NO_NETWORK')};
const restart=path.resolve(lab,'../../../..'),launch=await json(path.join(restart,'launch.public.json')),hold=async()=>(await json(path.join(restart,'watch/runner-maintenance.request.public.json'))).hold;assert(await hold());
const setup=await zip(file('state/'+tag+'-complete-input.gz')),input=setup.input;input.memory=input.matchMemory;
const other=await zip(file('../wave4-r23-raptor-intervention-20261204/state/Near-complete-input.gz'));assert.equal(setup.historyHash,other.historyHash);assert.notEqual(input.spatialObservation.stateHash,other.input.spatialObservation.stateHash);
const planCore=p=>[p.objective,p.currentGoal,p.strategicApproach,p.resourcePolicy,p.reservePolicy,p.activationPriorities,p.reviseIf,p.pregamePlanOrigin];
assert.deepEqual(planCore(input.planState.plan),planCore(other.input.planState.plan));
const restored=await zip(path.resolve(lab,'../../completed-r23-source.private.json.gz')),seed=structuredClone(restored.record),ss=seed.strategySkillSnapshot;
assert.deepEqual(planCore(input.planState.plan),planCore(restored.input.planState.plan));assert.equal(seed.scope.roomId,launch.roomId);
const s=input.spatialActionSpace;const authority={...s.authority,spatialActionSpaceHash:s.actionSpaceHash};
const key='choice-'+hash({scopeKey:seed.scope.scopeKey,stateHash:authority.stateHash,legalSpaceHash:authority.legalSpaceHash,actionSpaceHash:s.actionSpaceHash});
const index=[...s.finiteActions.map(r=>({kind:'finite',id:String(r.candidateId),proposal:{kind:'finite',actionKey:String(r.candidateId)},action:r.action||null})),...s.parameterDomains.map(r=>({kind:'parameterized',id:String(r.domainId),proposal:null,action:r}))];
const orig=seed.decisions[restored.choiceKey];const choice={choiceKey:key,status:'generating',authority,actionIndex:index,currentPlan:input.planState.plan,comparisonPolicy:'scoped',candidateFactCitationScope:'menu',movementOpportunityPolicy:orig.movementOpportunityPolicy,deploymentComparisonPolicy:orig.deploymentComparisonPolicy,deploymentChoiceReviewVersion:version,stage:'planning',plannerResult:null,attemptKeys:[],processedAttemptKeys:[],providerContinuationMessages:[],queryReceipts:setup.receipts,queryRounds:0,stageQueryRounds:1,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,terminalFormatRepairPending:false,lastSemanticFailureSignature:null,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null,createdAt:orig.createdAt,completedAt:null};
const expected=await json(file(roleAudit?'qualified-current.public.json':'qualified.public.json'));assert.equal(expected.qualified,true);
const proof=expected.probe;assert.equal(proof.authority.stateHash,authority.stateHash);
choice.deploymentPeerEvidence={authority,rows:setup.rows,scope:'Two complete native-validated deployments at the top entry; each row is one exact formation. A fixed-roll comparison is attached.',conditionalAssaultProbe:proof};
const g={visible:{Gate:proof}};
const rows=boundDeploymentRows(input,choice);assert.deepEqual(rows.map(r=>[r.modelCount,r.supplyCost,r.remainingSupply]),[[3,2,0],[2,1,1]]);
seed.decisions={...Object.fromEntries(Object.entries(seed.decisions).filter(([,x])=>x.authority.stateRevision<23)),[key]:choice};
seed.revision=0;seed.budget.maxProviderCalls=seed.usage.providerCalls+1;
const out=file(tag+'-'+(live?'planning':roleAudit?'roles-preflight':'window-preflight'));await fs.mkdir(out,{recursive:true,mode:0o700});const dbfile=path.join(out,'live-decisions.sqlite'),lock=path.join(out,'request-started.once');
const write=async(n,data)=>fs.writeFile(path.join(out,n),JSON.stringify(data,null,2),{mode:0o600});
assert.equal(await fs.stat(lock).then(()=>true,()=>false),false);
const db=store({filename:dbfile});try{if(!await db.load(seed.scope.scopeKey))assert((await db.commit(seed.scope.scopeKey,null,seed)).ok);}finally{db.close();}
const entries=ss.skills.map((skill,i)=>({role:ss.skillRefs[i].role,skill,factionRecordKey:ss.ownFaction,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction}));assert.equal(routedStrategySnapshot(entries,ss.ownFaction,ss.opponentFaction).skillSetHash,ss.skillSetHash);assert.equal(profile.retryPolicy.maxAttempts,1);
let stack,error,response,verified=false,ms,requested=false;const node=(a,name)=>a.nodes.find(n=>n.nodeId===name)?.content;
const stackStart=performance.now();try{stack=await createStack({roomId:launch.roomId,seatKey:'player2',matchBinding:input.roomProjection.matchBinding,dataDirectory:out,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,strategyEntries:entries,providerProfiles:[profile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,maxPlanningQueryRounds:1,maxActionQueryRounds:1,deploymentChoiceReviewVersion:version,comparisonPolicy:'scoped',decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
 credentialIngress:async()=>({credentialBytes:live?await readWave4DevelopmentCredential():Buffer.from('sk-offline-local-only-00000000000000000000000000000000')}),
 readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);const a=await json(path.join(launch.roomDirectory,'player2',h+'.prompt.json'));assert.equal(a.promptArtifactHash,h);return a;},
 spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},async query(){throw Error('NO_ADDITIONAL_QUERY')}},
 onPromptArtifact:async a=>{assert.equal(node(a,'agent-stage').stage,'planning');assert(node(a,'agent-stage').terminalSubmissionForced);assert.deepEqual(node(a,'deployment-choice-review').rows,rows);assert.equal(node(a,'deployment-choice-review').conditionalEvidence.evidenceRef,proof.evidenceRef);const tool=a.agentLoop.tools.find(t=>t.function.name==='submit_planning');assert(tool.function.parameters.properties.deploymentChoiceReview.required.includes('observedEffect'));if(roleAudit){const view=node(a,'deployment-choice-review').conditionalEvidence;assert.equal(view.roles.chargeActor.unitId,proof.attacker);assert.equal(view.roles.chargeTarget.unitId,proof.target);assert.deepEqual(view.placements.map(v=>[v.deploymentLegal,v.opponentCanEngageOurTarget]),[[true,true],[true,false]]);const contract=tool.function.parameters.properties.deploymentChoiceReview;for(const k of ['chargeActorId','chargeTargetId','selectedExposure'])assert(contract.required.includes(k));}assert.deepEqual(node(a,'deployment-placement-comparison').conditionalAssaultProbe,g.visible[tag]);assert.deepEqual(node(a,'current-query-receipts').map(r=>r.queryReceiptHash),setup.receipts.map(r=>r.queryReceiptHash));assert(await hold());
 const meta={promptHash:a.promptArtifactHash,stateHash:authority.stateHash,planContentHash:hash(planCore(input.planState.plan)),historyHash:setup.historyHash,rows:rows.map(r=>[r.ref,r.unitId,r.receiptRef]),conditionalProbe:g.visible[tag]};verified=true;
 if(!live){await write('checked.json',meta);throw Error('PREFLIGHT_COMPLETE');}
 const before=await json(file(tag+'-window-preflight/checked.json'));for(const k of ['stateHash','planContentHash','historyHash','rows','conditionalProbe'])assert.deepEqual(meta[k],before[k]);assert(!requested);requested=true;
 await fs.writeFile(path.join(out,'prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});await fs.writeFile(lock,JSON.stringify(meta),{flag:'wx',mode:0o600});console.log('releasing one first plan',tag);
 }});
 const t=performance.now();response=await stack.decisionPort.decide(input);ms=performance.now()-t;
}catch(e){error={code:e.code,message:e.message?.slice(0,350)}}finally{await stack?.close();}
if(!live){console.log(tag,'preflight',verified,response?.reason,error);assert(verified);process.exit(0);}
const rd=new DatabaseSync(dbfile,{readOnly:true});const rec=decode(rd.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);rd.close();const final=rec.decisions[key];const pd=new DatabaseSync(path.join(out,'provider-attempts.sqlite'),{readOnly:true});const attempts=pd.prepare('select status,attempt_id,reserved_at,dispatched_at,settled_at,usage_known,reported_input_units,reported_output_units from sc_provider_attempts order by reserved_at').all();pd.close();
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:replay}=await local('packages/online-agent-session/live-flash-decision-port-v1.mjs');
const {currentDeploymentProbe:project}=await local('packages/online-agent-session/deployment-probe-reading-v1.mjs');
const folded=project(proof,rows,authority);assert(folded);
const replayed=replay({...final,stage:'planning'},input,{eligibleAlreadyRevalidatedAttemptKeys:final.attemptKeys,onlyValid:true});
const submissions=Object.values(final.attempts||{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls||[]).map(t=>({tool:t.name,arguments:t.arguments})));const result={tag,roomId:launch.roomId,stateHash:authority.stateHash,stage:'firstPlanning',acceptedDuringRun:!!final.plannerResultAttemptKey,validOffline:!!replayed,firstRecommendation:submissions.find(t=>t.tool==='submit_planning')?.arguments?.recommendedCandidateId??null,attempts,submissions,planner:final.plannerResult??null,corrections:final.semanticCorrectionFeedbackHistory??[],error,reason:response?.reason??null,elapsedMs:performance.now()-stackStart,fixtureAndPlanningMs:performance.now()-start,decideMs:ms,committedRoomActions:0};await write('result.public.json',result);console.log(tag,'settled',attempts.map(r=>r.status),!!result.planner,ms,error,result.reason);assert.equal(attempts.length,1);
