import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {routedStrategySnapshot} from '../../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1,compactQueryReceiptForPrompt} from '../../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash} from '../../content/provider/ticket-23-live-provider-profiles-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
const note='工程注入：只验证F6产品交接和合法动作，不主张策略改进。';
function sample(s){if(s.anyOf)return sample(s.anyOf.find(x=>x.type==='null')||s.anyOf[0]);if(s.enum)return s.enum[0];
  if(s.type==='null')return null;if(s.type==='object')return Object.fromEntries(Object.entries(s.properties).map(([k,v])=>[k,sample(v)]));
  if(s.type==='array')return Array.from({length:s.minItems||0},()=>sample(s.items));if(s.type==='boolean')return false;
  if(s.type==='number'||s.type==='integer')return s.minimum??0;return note;}
export function createF6EngineeringDecisionFactoryV1({report,decisionStores,onQuery,onPrompt,queryMemory=true,repeatDecisions=false,providerAttemptObserver}) { return async ctx=>{
      
      const scope={gameId:'starcraft-tmg',roomId:ctx.fixture.player1Scope.roomId,
        matchBindingHash:ctx.fixture.createdRoom.matchBinding.bindingHash,seatKey:ctx.seat};
      const snapshot=routedStrategySnapshot(ctx.bundle.entries,ctx.fixture.factionRecordKeysBySeat[ctx.seat],ctx.fixture.factionRecordKeysBySeat[ctx.seat==='player1'?'player2':'player1']);
      const ds=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:ctx.directory+'/decision.sqlite'});decisionStores.push(ds);
      const artifacts=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:12,maxArtifactBytes:8*1024*1024});
      let artifact,call=0,passId,prefix="";
      const memory={async query(request){const result=await ctx.memoryQueryPort.query(request);
        await onQuery?.(result,ctx);
        await fs.writeFile(ctx.directory+'/actual-query-result.json',JSON.stringify(result));return result;}};
      const provider=createStarcraftTmgLiveFlashDecisionPortV1({providerInteractionMode:'native_tools',store:ds,providerAttemptObserver,
        profileCandidates:[{providerId:flash.provider,model:flash.model,profileRef:{id:flash.providerProfileId,version:flash.version,hash:flash.integrity.hash},maxOutputUnits:4096}],
        profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot})},
        spatialQueryPort:ctx.seat==='player1'?ctx.fixture.player1SpatialRuntime:ctx.fixture.spatialRuntime,memoryQueryPort:memory,
        strategyHarnessPort:ctx.strategyHarnessPort,
        promptArtifactStore:{put(v){artifact=structuredClone(v.artifact);return artifacts.put(v);},release:v=>artifacts.release(v)},
        providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{
          call++;report.providerInjections++;await ctx.onPromptArtifact?.(artifact);assert(call<=3,'unexpected corrective request');
          await fs.writeFile(ctx.directory+'/'+prefix+'prompt-'+call+'.json',JSON.stringify(artifact));
          let name,args;
          if(call===1&&queryMemory){name='retrieve_match_memory';args={text:'conditional experience',limit:1};}
          else {
            await onPrompt?.(artifact,ctx);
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
          await fs.writeFile(ctx.directory+'/'+prefix+'reply-'+call+'.json',JSON.stringify({name,args}));
          return {ok:true,output:{providerTurn:{kind:'tool_calls',toolCalls:[{callId:'f6-'+call,name,arguments:args,argumentIssue:null}]}},
            usageReceipt:{inputUnits:10,outputUnits:5,totalUnits:15},providerEvidence:{reportedModel:flash.model}};
        }}});
      const pre=await provider.preflight({scope,matchMode:'agent_vs_agent'});assert(pre.ok,pre.reason);
      assert((await provider.openMatch({scope,preflightReceipt:pre,providerSession:{sessionId:'f6-memory',connectionEpoch:1,sessionBindingHash:hash(scope)}})).ok);
      return {async decide(request){if(repeatDecisions){call=0;prefix=hash(request.roomProjection.room.stateHash).slice(0,16)+'-';}const finite=request.spatialActionSpace.finiteActions;
        passId=(finite.find(c=>c.action.actionType==='pass')||(repeatDecisions?finite.find(c=>['end_activation','complete_activation'].includes(c.action.actionType))||finite[0]:null))?.candidateId;
        assert(passId);const result=await provider.decide({...request,scope});
        await fs.writeFile(ctx.directory+'/decision-result.json',JSON.stringify(result));assert(result.ok,result.reason);return result;}};
    };
}
