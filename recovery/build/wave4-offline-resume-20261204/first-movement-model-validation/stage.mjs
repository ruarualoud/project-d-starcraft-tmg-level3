import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgAuthoritativeEngine,hashStarcraftTmgContract as hash,normalizeAuthorityState} from '../code/packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../code/packages/room-runtime/in-memory-room-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../code/packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../code/packages/room-store/sqlite-room-store-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1 as liveStore,decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../code/packages/source-data/official-release-context-v2.mjs';
import {candidateRoomRecipe} from '../code/packages/product-composition/roster-planning-product-module-v1.mjs';
import {deriveRosterWorkspaceCandidateInputV1 as derive} from '../code/packages/roster-planning-workspace/roster-planning-workspace-service-v1.mjs';
import {attachWave4HostedSeats} from '../code/scripts/support/wave4-hosted-agent-seats-v1.mjs';
import {publishWave4DualAuthoredSimulation as publish} from '../code/scripts/support/wave4-dual-authored-simulation-release.mjs';
import {wave4OriginalBattleProfile as profile} from '../code/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential as credential} from '../code/scripts/support/wave4-development-keychain.mjs';
import {createStarcraftTmgLiveOpponentProviderStackV1 as provider} from '../code/packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT as recoveryOutput} from '../code/packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {resolveStarcraftTmgEffectiveActingSideV1 as turnOwner} from '../code/packages/online-agent-session/effective-acting-side-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{mode:0o700,recursive:true});
const read=p=>JSON.parse(fs.readFileSync(p));const note=(file,data)=>fs.appendFileSync(path.join(out,file),JSON.stringify(data)+'\n',{mode:0o600});
const old=read('original/host.private.json'),{identity}=read('original/opening.public.json'),ss=['player1','player2'],roomId=old.roomId;
const plans=old.plans;
const db=new DatabaseSync('original/room.sqlite',{readOnly:true});
const signed=new Map(db.prepare("select payload_json from sc_public_journal where json_extract(payload_json,'$.type')='accepted_transition'").all().map(x=>{const r=JSON.parse(x.payload_json).payload;return [r.postStateRevision,r]}));
const record=(folder)=>{const sql=new DatabaseSync(path.join(folder,'live-decisions.sqlite'),{readOnly:true});try{return decode(sql.prepare('select record_json from sc_live_decision_records').get().record_json)}finally{sql.close()}};
const oldLive=Object.fromEntries(ss.map(s=>[s,record(path.join('original',s))]));
const codec=createStarcraftTmgPrivatePayloadCodec({key:old.storeKey,keyId:roomId+'-store',trustLevel:'development_persistent'});
const checkpoint = r=>codec.decode(db.prepare('select checkpoint_cipher from sc_checkpoints where state_revision=?').get(r).checkpoint_cipher,'room:'+roomId+':checkpoint:'+r);
const originalRoot=checkpoint(0);
const candidates=Object.fromEntries(ss.map(s=>[s,read(s+'-roster.json')]));
const recipes=Object.fromEntries(ss.map(s=>[s,candidateRoomRecipe(candidates[s])]));
for(const s of ss){assert.equal(hash(candidates[s]),identity.seats[s].armyHash,'roster '+s);assert.equal(plans[s].plan.planHash,identity.seats[s].planHash);}
assert.equal(hash(recipes),old.recipesHash,'recipes');
console.log('frozen rosters and Plans verified');
const release=await publish({root:path.resolve('frozen'),directory:path.resolve('release-original')});
assert.equal(release.manifest.manifestHash,identity.release.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const authority=context.resources.roomFactory.create({roomId,recipes,mapConfiguration:identity.mapConfiguration,releaseContext:context,serverSeatPlan:ss.map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
context.resources.roomFactory.verifyAuthority(authority);assert.equal(authority.receiptHash,old.authorityHash);assert.equal(hash(normalizeAuthorityState(authority.state,0)),originalRoot.stateHash);
console.log('frozen authority and signed opening verified');
const runtime=context.resources.rulesRuntime.create({state:authority.state}); const rulesRuntime=bindOfficialReleaseRulesRuntimeV2({context,runtime});
const privateOptions={privateKey:old.privateKey,hmacSecret:old.hmacSecret,keyId:roomId+'-referee',trustLevel:'development_persistent'};
function openNative(){const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime,cryptoOptions:privateOptions});
 const store=createSqliteStarcraftTmgRoomStore({filename:path.join(out,'room.sqlite'),privatePayloadCodec:codec});
 return {engine,store,room:createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,checkpointInterval:1,replayLastTransition:true}),close:()=>store.close()};}
const native=openNative();
const credPath=path.join(out,'experiment-grants.private.json');let creds;
if(!fs.existsSync(credPath)){
 const created=await native.room.createRoom({roomId,matchId:roomId,initialStateAuthority:authority,serverSeatPlan:authority.serverSeatPlan});assert.ok(created.ok,created.reason);
 assert.equal(created.matchBinding.bindingHash,originalRoot.matchBindingHash);creds=created.credentials;fs.writeFileSync(credPath,JSON.stringify(creds),{mode:0o600,flag:'wx'});
}else creds=read(credPath);
const bind=eng=>eng.createMatchBinding({roomId,matchId:roomId,gameId:'starcraft-tmg',dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:'hmac_sha256_counter_v1'});
assert.equal(bind(native.engine).bindingHash,originalRoot.matchBindingHash);
const binding=(await native.store.loadRoom(roomId)).envelope.matchBinding;
assert.equal(binding.bindingHash,originalRoot.matchBindingHash);
const verifyPoint=rev=>{const p=checkpoint(rev);assert.equal(hash(p.state),p.stateHash);assert.ok(native.engine.verifyCheckpoint(p,binding).ok);return p;};
[0,1,2].forEach(verifyPoint);
const prompts=[];let host;const stacks=[];
async function setupSeed(seat,folder,rev,preHash){
 const r=oldLive[seat], orig=Object.values(r.decisions).find(c=>c.authority.stateRevision===rev&&c.authority.stateHash===preHash);if(!orig)return false;
 const stop=orig.attemptKeys.indexOf(orig.plannerResultAttemptKey);assert.ok(stop>=0);
 const keys=orig.attemptKeys.slice(0,stop+1),last=orig.attempts[keys.at(-1)];assert.equal(last.safeOutput.providerTurn.toolCalls[0].name,'submit_planning');
 const raw=last.safeOutput.providerTurn.toolCalls[0].arguments;assert.equal(orig.completedDecision.selectedActionIdentity.actionType??orig.actionIndex.find(x=>x.id===orig.completedDecision.candidateId)?.action?.actionType,'pass');
 const p=read(path.join('original',seat,last.promptArtifactHash+'.prompt.json'));
 const {promptArtifactHash,...body}=p;assert.equal(hash(body),promptArtifactHash);assert.equal(p.receipt.stateHash,preHash);
 const prefixKeys=p.receipt.queryReceiptHashes||[];
 const choice={choiceKey:orig.choiceKey,authority:orig.authority,currentPlan:orig.currentPlan,actionIndex:orig.actionIndex,status:'generating',stage:'planning',plannerResult:null,
 deploymentComparison:orig.deploymentComparison,deploymentComparisonPolicy:orig.deploymentComparisonPolicy,movementOpportunityPolicy:orig.movementOpportunityPolicy,
 attemptKeys:keys,attempts:Object.fromEntries(keys.map(k=>[k,orig.attempts[k]])),processedAttemptKeys:keys.slice(0,-1),providerContinuationMessages:p.agentLoop.continuationMessages,
 queryReceipts:prefixKeys.map(k=>{const q=orig.queryReceipts.find(q=>q.queryReceiptHash===k);assert.ok(q);return q}),
 queryRounds:keys.slice(0,-1).filter(k=>orig.attempts[k].safeOutput?.providerTurn?.toolCalls?.some(t=>/^(query|retrieve)/.test(t.name))).length,
 proposalValidationRounds:0,semanticCorrectionRounds:orig.semanticCorrectionFeedbackHistory?.length||0,stageCorrectionRounds:orig.semanticCorrectionFeedbackHistory?.length||0,
 semanticCorrectionFeedbackHistory:orig.semanticCorrectionFeedbackHistory||[],repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null};
 choice.stageQueryRounds=choice.queryRounds;
 const seed={...r,revision:0,lifecycle:'open',closedAt:null,issues:[],decisions:{[choice.choiceKey]:choice}};
 seed.usage={providerCalls:keys.length,inputUnits:0,outputUnits:0,totalUnits:0,estimatedCostCnyMicros:0,nextNotificationCnyMicros:r.budget.notificationStepCnyMicros,notificationThresholdsCrossed:[]};
 for(const k of keys){for(const u of ['inputUnits','outputUnits','totalUnits'])seed.usage[u]+=orig.attempts[k].usage?.[u]||0;}
 const st=liveStore({filename:path.join(folder,'live-decisions.sqlite')});try{assert.ok((await st.commit(r.scope.scopeKey,null,seed)).ok)}finally{st.close()}
 note('reused.public.jsonl',{seat,rev,preHash,archivedPrompt:promptArtifactHash,archivedAttempt:last.attemptKey,priorTool:last.safeOutput.providerTurn.toolCalls[0].name,originalReason:raw.plan?.currentGoal});
 return true;
}
const stacksBySeat={};
async function port(opts){
 const {scope,spatialQueryPort,memoryQueryPort}=opts,seat=scope.seatKey,folder=path.join(out,seat);fs.mkdirSync(folder,{recursive:true,mode:0o700});
 return {async decide(input){
  const rev=input.roomProjection.room.stateRevision,pre=input.roomProjection.room.stateHash;
  if(rev<2){const oldChoice=Object.values(oldLive[seat].decisions).find(c=>c.authority.stateRevision===rev);
   assert.equal(oldChoice.authority.stateHash,pre);assert.equal(oldChoice.authority.legalSpaceHash,input.legalSpace.legalSpaceHash);assert.equal(oldChoice.authority.spatialActionSpaceHash,input.spatialActionSpace.actionSpaceHash);
   return {...structuredClone(oldChoice.completedDecision),ok:true};}
  if(!stacksBySeat[seat]){
   const fresh=!fs.existsSync(path.join(folder,'live-decisions.sqlite'));const eligible=rev===(seat==='player1'?2:3)&&!stacksBySeat[seat];
   const reuse=fresh&&eligible&&await setupSeed(seat,folder,rev,pre);
   if(seat==='player1'&&rev===2&&fresh)assert.ok(reuse,'original correction was not bound');
   const stack=await provider({roomId,seatKey:seat,matchBinding:binding,spatialQueryPort,memoryQueryPort,ownFaction:recipes[seat].factionRecordKey,opponentFaction:recipes[ss.find(s=>s!==seat)].factionRecordKey,
    strategyEntries:release.pack.foundational.entries,dataDirectory:folder,providerProfiles:[profile],matchMode:'agent_vs_agent',providerInteractionMode:'native_tools',requestOutputLimit:profile.outputBudget,maxRecoveryOutputUnits:recoveryOutput,
    transportTimeoutMs:120000,credentialIngress:async()=>({credentialBytes:await credential()}),
    readRetainedPromptArtifact:async h=>{if(!/^[a-f0-9]{64}$/.test(h))return null;for(const f of [folder,path.join('original',seat)]){const file=path.join(f,h+'.prompt.json');if(fs.existsSync(file))return read(file)}return null;},
    observeLocalDecisionFailure:({error})=>console.log('validation',seat,error?.code,String(error?.message||'').slice(0,200)),
    onPromptArtifact:async p=>{const {promptArtifactHash,...body}=p;assert.equal(hash(body),promptArtifactHash);
     const nodes=Object.fromEntries(p.nodes.map(n=>[n.nodeId,n.content]));const roles=nodes['strategy-skill-snapshot'].snapshot.skillRefs.map(s=>s.role);assert.deepEqual(roles,['general','faction','matchup']);
     const feedback=p.agentLoop.continuationMessages?.filter(m=>m.role==='user').map(m=>m.content);
     if(reuse&&!prompts.some(v=>v.seat===seat)){const correction=seat==='player1'?'A correction supplies no game benefit':'The first movement Pass is already recorded';assert.ok(feedback.some(m=>String(m).includes(correction)),'first new request missing this board-specific correction');}
     const meta={seat,rev:nodes['player-room-projection'].room.stateRevision,stateHash:p.receipt.stateHash,stage:p.receipt.stage,promptArtifactHash,roles,feedback:feedback?.at(-1)};
     prompts.push(meta);note('dispatches.public.jsonl',meta);fs.writeFileSync(path.join(folder,promptArtifactHash+'.prompt.json'),JSON.stringify(p),{mode:0o600});console.log('new prompt',seat,meta.rev,meta.stage,promptArtifactHash.slice(0,12));}
   });stacksBySeat[seat]=stack;stacks.push(stack);
  }
  const result=await stacksBySeat[seat].decisionPort.decide(input);
  note('decisions.public.jsonl',{seat,rev,pre,ok:result.ok,reason:result.reason,action:result.selectedActionIdentity,selectedReason:result.selectedReason,choiceKey:result.choiceKey});return result;
 }};
}
try {
 host=await attachWave4HostedSeats({native,bound:{context,runtime},roomId,matchId:roomId,directory:out,credentials:creds,pregameRosterPlans:plans,automationConsent:{approved:true,approvedBy:'human',scope:'current_match_bot_seats'},createDecisionPort:port});
 let head=await host.current();
 while(head.envelope.state.round===1&&['start_of_round','movement','setup','deployment','pre_game'].includes(head.envelope.state.phase)){
  const free=fs.statfsSync(out);assert.ok(free.bavail*free.bsize>600*1024**2,'scratch disk low');const side=turnOwner(head.envelope.state).sideKey||'player1';
  console.log('driving',head.stateRevision,side,head.envelope.state.phase);
  const a=await host.drive(side);if(!a.ok||a.outcome!=='bot_action_applied'){console.log('seat stop',a.reason,a.outcome);throw Error('STAGE_STOP:'+side+':'+(a.reason||a.outcome));}
  const next=await host.current();assert.equal(next.stateRevision,head.stateRevision+1);
  if(next.stateRevision<=2){assert.equal(signed.get(next.stateRevision).postStateHash,next.envelope.stateHash);assert.equal(verifyPoint(next.stateRevision).stateHash,next.envelope.stateHash);}
  const state=next.envelope.state;
  const row={revision:next.stateRevision,side,stateHash:next.envelope.stateHash,phase:state.phase,score:state.scores,supply:state.officialRoundSupplyState?.availableSupplyBySide};
  note('signed.public.jsonl',row);console.log('signed',JSON.stringify(row));head=next;
 }
 assert.equal(head.envelope.state.round,1);assert.equal(head.envelope.state.phase,'assault');
 const cold=openNative();try{assert.equal(bind(cold.engine).bindingHash,binding.bindingHash);for(const s of ss){const result=await cold.room.replayRoom({roomId,seatToken:creds[s].seatToken});assert.ok(result.ok&&result.matchesCurrent,'cold replay '+s);}
  const state=head.envelope.state;const end={revision:head.stateRevision,stateHash:head.envelope.stateHash,phase:state.phase,score:state.scores,model:profile.model,bothSeatsReplayed:true};note('movement-end.public.jsonl',end);console.log('cold replay verified',JSON.stringify(end));}finally{cold.close()}
} finally{await host?.close();for(const s of stacks)await s.close();release.close();db.close();}
