import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {compileFrozenMemento2PolicyV1} from '../packages/strategy-skills/memento2-frozen-policy-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1,compactQueryReceiptForPrompt} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash} from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const prior=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>null);
assert(!prior,'Use a saved checkpoint for remaining checks; passed checks must not rerun.');
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0,
  reusedEvidence:'F4 trained numerical state read-only; not a new training run.',
  limitations:'Single legal Pass; tests new frozen-policy factory/Planner handoff, not strategic effectiveness.'};
const oldRoot='build/ticket-23-slice-249-memento2-planner-product-v1';
const input=JSON.parse(await fs.readFile(oldRoot+'/input.json','utf8')).input;
const sourceStore=open({filename:oldRoot+'/review.sqlite',readOnly:true});
const trained=await sourceStore.load('memento2-run:planner-product');sourceStore.close();
const policy=compileFrozenMemento2PolicyV1({run:trained,environment:{
  rulesVersion:input.controls.rulesVersion,modelProfile:input.controls.modelProfile,
  promptVersion:input.controls.promptVersion,contextPolicy:input.controls.contextPolicy,
  opponentBundleHash:hash(input.opponentBundle),mapTaskIdentity:'audited-daybreak-v4'}});
// A read-only transport import of the saved F4 policy for this handoff proof.
// No copied policy is reported as freshly learned or assigned a new seat.
const bound={...input,executionKey:'f6-frozen-policy-product',
  strategyBundle:{entries:input.strategyBundle.entries,memento2Policy:policy},
  controls:{...input.controls,mapTaskIdentity:'audited-daybreak-v4'}};
let store=open({filename:out+'/review.sqlite'});const decisionStores=[];
const note='工程注入：验证冻结检索资产真实交付，不主张策略收益。';
function sample(s){if(s.anyOf)return sample(s.anyOf.find(x=>x.type==='null')||s.anyOf[0]);if(s.enum)return s.enum[0];
  if(s.type==='null')return null;if(s.type==='object')return Object.fromEntries(Object.entries(s.properties).map(([k,v])=>[k,sample(v)]));
  if(s.type==='array')return Array.from({length:s.minItems||0},()=>sample(s.items));if(s.type==='boolean')return false;
  if(s.type==='number'||s.type==='integer')return s.minimum??0;return note;}
try {
  const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
  const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
    decisionPortFactory:async ctx=>{
      if(ctx.seat!=='player1')return {decide:async()=>{throw Error('SUBJECT_ONE_ACTION_ONLY');}};
      const scope={gameId:'starcraft-tmg',roomId:ctx.fixture.player1Scope.roomId,
        matchBindingHash:ctx.fixture.createdRoom.matchBinding.bindingHash,seatKey:ctx.seat};
      const snapshot=routedStrategySnapshot(ctx.bundle.entries,ctx.fixture.factionRecordKeysBySeat.player1,ctx.fixture.factionRecordKeysBySeat.player2);
      const ds=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:ctx.directory+'/decision.sqlite'});decisionStores.push(ds);
      const artifacts=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:12,maxArtifactBytes:8*1024*1024});
      let artifact,call=0,passId;
      const memory={async query(request){const result=await ctx.memoryQueryPort.query(request);
        assert.equal(result.learnedRetrieval.policyHash,policy.hash);
        assert.equal(result.learnedRetrieval.currentMatchHistory,false);
        assert.equal(compactQueryReceiptForPrompt({queryKind:'match_memory',result}).result.learnedRetrieval.policyHash,policy.hash);
        await fs.writeFile(out+'/actual-query-result.json',JSON.stringify(result));return result;}};
      const provider=createStarcraftTmgLiveFlashDecisionPortV1({providerInteractionMode:'native_tools',store:ds,
        profileCandidates:[{providerId:flash.provider,model:flash.model,profileRef:{id:flash.providerProfileId,version:flash.version,hash:flash.integrity.hash},maxOutputUnits:4096}],
        profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot})},
        spatialQueryPort:ctx.fixture.player1SpatialRuntime,memoryQueryPort:memory,
        promptArtifactStore:{put(v){artifact=structuredClone(v.artifact);return artifacts.put(v);},release:v=>artifacts.release(v)},
        providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{
          call++;report.providerInjections++;assert(call<=3,'unexpected corrective request');
          await fs.writeFile(out+'/prompt-'+call+'.json',JSON.stringify(artifact));
          let name,args;
          if(call===1){name='retrieve_match_memory';args={text:'conditional experience',limit:1};}
          else {
            assert(JSON.stringify(artifact).includes(policy.hash),'frozen policy absent from real Planner/Action prompt');
            name=artifact.agentLoop.tools.some(t=>t.function.name==='submit_planning')?'submit_planning':'submit_decision';
            const tool=artifact.agentLoop.tools.find(t=>t.function.name===name);args=sample(tool.function.parameters);
            const lifecycle=artifact.nodes.find(n=>n.nodeId==='round-phase-lifecycle').content;
            args.lifecycleAssessment={currentPhase:lifecycle.currentPhase,acknowledgesForfeitedCurrentActions:true,
              forfeitedCurrentActionTypes:lifecycle.currentNonPassActionTypes,plannedFollowUpActions:[],successorEvidenceRef:'',opportunityCostSummary:note};
            if(name==='submit_planning') {
              args.publicPlanSummary.visibleFacts=[note];args.publicPlanSummary.reviseIf=[note];args.recommendedCandidateId=passId;
              args.plan.currentGoal=note;args.assessment.verdict='continue';args.assessment.health='sound';args.candidateComparisons=[{candidateId:passId,evaluation:note}];
            }else {
              args.publicDecisionSummary.visibleFacts=[note];args.publicDecisionSummary.reviseIf=[note];
              for(const key of ['expectedEffects','risks','fallbacks','stopOrReplanTriggers'])args.intent[key]=[note];
              args.intent.tradeoffs=[{benefit:note,cost:note,acceptanceReason:note}];
              const predicted=sample(tool.function.parameters.properties.intent.properties.predictedOpponentResponses.items);
              args.intent.predictedOpponentResponses=[{...predicted,basis:[note],invalidationCriteria:[note],
                actionClass:'pass',opponentAction:'对手下一行动点可能选择合法Pass；仅注入假设。',likelyActorUnitId:'',likelyTargetUnitId:'',
                horizon:{kind:'next_opponent_action',count:1},confidence:.5,probabilityEvidenceRef:''}];
              args.candidateId=passId;args.intent.currentGoal=note;args.intent.skillsUsed=snapshot.skillRefs.slice(0,1).map(s=>s.skillId+'@'+s.hash);
              args.intent.unitIds=[];args.selection.kind='finite';
            }
          }
          await fs.writeFile(out+'/reply-'+call+'.json',JSON.stringify({name,args}));
          return {ok:true,output:{providerTurn:{kind:'tool_calls',toolCalls:[{callId:'f6-'+call,name,arguments:args,argumentIssue:null}]}},
            usageReceipt:{inputUnits:10,outputUnits:5,totalUnits:15},providerEvidence:{reportedModel:flash.model}};
        }}});
      const pre=await provider.preflight({scope,matchMode:'agent_vs_agent'});assert(pre.ok,pre.reason);
      assert((await provider.openMatch({scope,preflightReceipt:pre,providerSession:{sessionId:'f6-memory',connectionEpoch:1,sessionBindingHash:hash(scope)}})).ok);
      return {async decide(request){passId=request.spatialActionSpace.finiteActions.find(c=>c.action.actionType==='pass')?.candidateId;
        assert(passId);const result=await provider.decide({...request,scope});
        await fs.writeFile(out+'/decision-result.json',JSON.stringify(result));assert(result.ok,result.reason);return result;}};
    }});
  await assert.rejects(factory({...bound,controls:{...bound.controls,mapTaskIdentity:'wrong-map'}}),/MAP_TASK_BINDING/);
  report.checks.push('wrong map/task rejected before creating a room');
  await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
  const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
  const result=await executor.run(bound);assert.equal(result.actualActions,1);report.nativeActions=1;
  assert(result.sourceUnchanged&&result.replayMatchesCurrent);
  report.checks.push('new product factory frozen policy -> actual memory query -> actual Planner/Action -> Native');
  const old=open({filename:oldRoot+'/review.sqlite',readOnly:true});
  assert.equal(hash(await old.load(trained.reviewId)),hash(trained));old.close();
  for(const d of decisionStores)d.close();decisionStores.length=0;store.close();store=open({filename:out+'/review.sqlite'});
  const cold=createPostgameProductBranchExecutorV1({store,openBranch:async()=>{throw Error('NO_REPEAT_NATIVE');}});
  assert.deepEqual(await cold.run(bound),result);
  report.checks.push('evaluation leaves learned Q/cases unchanged; completed outer execution cold-reuses receipt');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{for(const d of decisionStores)d.close();store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
