import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {buildStarcraftTmgLivePromptArtifactV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {bindPostgameOpportunityV1,projectPostgameDecisionExposureV1} from '../packages/strategy-skills/postgame-strategy-coverage-v1.mjs';
const out=path.resolve(process.argv[2]),mode=process.argv[3];const cfg=JSON.parse(await fs.readFile(out+'/inputs.json'));const matrix=JSON.parse(await fs.readFile(cfg.matrixInput));
const db=new DatabaseSync(cfg.baselineDecisionStore,{readOnly:true});const match=decodeStarcraftTmgLiveDecisionRecordV1(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);db.close();
const choice=Object.values(match.decisions)[0];const bytes=await fs.readFile(cfg.source.stateFile);const raw=JSON.parse(zlib.gunzipSync(bytes));const state=raw.state||raw;const a=choice.authority;
const roomProjection={room:{roomId:a.roomId,stateRevision:a.stateRevision,stateHash:a.stateHash},viewer:{seatKey:a.seatKey,visibilityScope:'player'},matchBinding:{bindingHash:a.matchBindingHash},state};
const spatialActionSpace=JSON.parse(await fs.readFile(cfg.menuFile));spatialActionSpace.authority=structuredClone(a);const legalSpace={...a,finiteActions:spatialActionSpace.finiteActions,parameterDomains:spatialActionSpace.parameterDomains};
const input={scope:match.scope,roomProjection,legalSpace,spatialActionSpace,spatialObservation:createStarcraftTmgPlayerSpatialObservationV1({roomProjection,legalSpace}),planState:{plan:choice.currentPlan},matchMemory:null};
match.strategySkillSnapshot=routedStrategySnapshot(matrix.bundles.candidate.entries,match.strategySkillSnapshot.ownFaction,match.strategySkillSnapshot.opponentFaction);
const artifact=buildStarcraftTmgLivePromptArtifactV1(match,input,choice,1,[],'planning').artifact;
const op=bindPostgameOpportunityV1(matrix.opportunity,matrix.bundles),need=op.requiredCandidateEvidence;
const exposure=projectPostgameDecisionExposureV1(artifact);const learned=need.contentHashes.every(h=>exposure.deliveredContent.some(c=>c.skillId===need.skillId&&c.contentHash===h));
const model=artifact.nodes.find(n=>n.nodeId==='current-spatial-observation').content.models.find(m=>m.modelId==='player2-kerrigan-model-1');
const wounds=model.condition?.remainingWounds;
const report={mode,status:'running',learnedProcedureDelivered:learned,remainingWounds:wounds??null,sourceRemainingWounds:state.pieces.find(p=>p.id==='player2-kerrigan').models[0].remainingWounds,realModelCalls:0,nativeActions:0,scope:'Current real Native state and original product action menu through shared actual prompt builder; original room unchanged'};
if(mode==='red'){assert.equal(learned,false);assert.equal(wounds,undefined);report.status='reproduced';}
else {assert(learned);assert.equal(wounds,9);report.status='passed';}
await fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));await fs.writeFile(out+'/'+mode+'-prompt.json',JSON.stringify(artifact));console.log(JSON.stringify(report));

import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash} from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
if(mode==='green'){
 const reportFile=out+'/product.json';report.status='running';report.checks=['actual shared prompt contains entire changed procedure and current 9 wounds'];
 const save=()=>fs.writeFile(reportFile,JSON.stringify(report,null,2));await save();
 const reply=JSON.parse(await fs.readFile(out+'/saved-replies.json'));const decisionStores=[];let store;
 try{
  store=open({filename:out+'/product.sqlite'});
  const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/product-branches',fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),
   decisionPortFactory:async ctx=>{
    const scope={gameId:'starcraft-tmg',roomId:ctx.fixture.player1Scope.roomId,matchBindingHash:ctx.fixture.createdRoom.matchBinding.bindingHash,seatKey:ctx.seat};
    const snapshot=routedStrategySnapshot(ctx.bundle.entries,ctx.fixture.factionRecordKeysBySeat[ctx.seat],ctx.fixture.factionRecordKeysBySeat[ctx.seat==='player1'?'player2':'player1']);
    const ds=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:ctx.directory+'/injected-decision.sqlite'});decisionStores.push(ds);
    const artifacts=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:12,maxArtifactBytes:8*1024*1024});let actual,calls=0;
    const provider=createStarcraftTmgLiveFlashDecisionPortV1({providerInteractionMode:'native_tools',store:ds,
     profileCandidates:[{providerId:flash.provider,model:flash.model,profileRef:{id:flash.providerProfileId,version:flash.version,hash:flash.integrity.hash},maxOutputUnits:16000}],
     profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot})},
     spatialQueryPort:ctx.seat==='player1'?ctx.fixture.player1SpatialRuntime:ctx.fixture.spatialRuntime,
     promptArtifactStore:{put(v){actual=structuredClone(v.artifact);return artifacts.put(v)},release:v=>artifacts.release(v)},
     providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{
      calls++;assert(calls<=2,'unexpected correction in saved reply handoff');report.providerInjections=(report.providerInjections||0)+1;
      await ctx.onPromptArtifact(actual);const stage=actual.nodes.find(n=>n.nodeId==='agent-stage').content.stage;
      const hp=actual.nodes.find(n=>n.nodeId==='current-spatial-observation').content.models.find(m=>m.modelId==='player2-kerrigan-model-1');assert.equal(hp.condition.remainingWounds,9);
      if(stage==='planning'){const ex=projectPostgameDecisionExposureV1(actual);assert(need.contentHashes.every(h=>ex.deliveredContent.some(c=>c.skillId===need.skillId&&c.contentHash===h)));report.exposure=ex;}
      await fs.writeFile(out+'/product-'+stage+'-prompt.json',JSON.stringify(actual));
      const name=stage==='planning'?'submit_planning':'submit_decision';assert(actual.agentLoop.tools.some(t=>t.function.name===name));
      return {ok:true,output:{providerTurn:{kind:'tool_calls',toolCalls:[{callId:'condition-'+calls,name,arguments:reply[stage],argumentIssue:null}]}},usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0},providerEvidence:{reportedModel:flash.model}};
     }}});
    const pre=await provider.preflight({scope,matchMode:'agent_vs_agent'});assert(pre.ok,pre.reason);
    assert((await provider.openMatch({scope,preflightReceipt:pre,providerSession:{sessionId:'condition-test',connectionEpoch:1,sessionBindingHash:hash(scope)}})).ok);
    return {async decide(request){const res=await provider.decide({...request,scope});await fs.writeFile(out+'/product-decision-result.json',JSON.stringify(res));assert(res.ok,res.reason);return res;}};
   },
   onBoundary:async({current})=>{report.nativeActions=current.stateRevision;await save();}});
  const input={executionKey:'wiki-health-delivery-product',source:cfg.source,subjectSeat:'player1',strategyBundle:matrix.bundles.candidate,opponentBundle:matrix.bundles.opponent,controls:matrix.controls,horizon:{kind:'action_window',maxActions:1}};
  const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});const result=await executor.run(input);assert.equal(result.actualActions,1);assert.equal(result.replayMatchesCurrent,true);assert.equal(result.sourceUnchanged,true);
  report.checks.push('actual product Planner -> saved semantic reply -> Action receives HP -> Host native instantiation -> applied shooting -> executor successor');
  const cold=await createPostgameProductBranchExecutorV1({store,openBranch:()=>{throw Error('cold must not reopen')}}).run(input);assert.deepEqual(cold,result);report.checks.push('completed cold read without provider or Native replay');report.status='passed';
 }catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
 finally{for(const d of decisionStores)d.close();store?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,error:report.error}));}
}
