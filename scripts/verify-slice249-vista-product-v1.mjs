import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash} from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';

import zlib from 'node:zlib';
import {compileVistaPolicyProgramV1} from '../packages/strategy-skills/vista-planner-policy-v1.mjs';
import {createVistaEvolutionRuntimeV1} from '../packages/strategy-skills/vista-evolution-runtime-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
const out=path.resolve(process.argv[2]),config=JSON.parse(await fs.readFile(out+'/input.json'));
const old=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>null);if(old?.status==='passed')throw Error('PASSED_GATE_MUST_NOT_RERUN');
const report=old||{status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};let store,decisionStores=[];
const note='工程注入：验证VISTA程序交付及合法动作，不主张战略优势。';
function sample(schema){if(schema.anyOf)return sample(schema.anyOf.find(s=>s.type==='null')||schema.anyOf[0]);if(schema.enum)return schema.enum[0];if(schema.type==='null')return null;if(schema.type==='object')return Object.fromEntries(Object.entries(schema.properties).map(([k,s])=>[k,sample(s)]));if(schema.type==='array')return Array.from({length:schema.minItems||0},()=>sample(schema.items));if(schema.type==='boolean')return false;if(schema.type==='integer'||schema.type==='number')return schema.minimum??0;return note}

const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 store=open({filename:out+'/review.sqlite'});const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,onBoundary:async({directory,current})=>{report.nativeByBranch={...(report.nativeByBranch||{}),[path.basename(directory)]:current.stateRevision};report.nativeActions=Object.values(report.nativeByBranch).reduce((a,b)=>a+b,0);await save()},decisionPortFactory:async ctx=>{
  const {seat,fixture,bundle,directory}=ctx;const scope={gameId:'starcraft-tmg',roomId:fixture.player1Scope.roomId,matchBindingHash:fixture.createdRoom.matchBinding.bindingHash,seatKey:seat};
  if(ctx.input.armName==='development'){
    const snap=routedStrategySnapshot(bundle.entries,fixture.factionRecordKeysBySeat[seat],fixture.factionRecordKeysBySeat[seat==='player1'?'player2':'player1'],null);
    const base=createTicket20DeterministicSkillGuidedDecisionPortV1(snap.skillRefs.map(s=>({id:s.skillId,version:s.version,hash:s.hash})));
    return {async decide(request){const candidate=request.spatialActionSpace.finiteActions.find(c=>c.action.actionType.includes('decline'));assert(candidate,'development native decline available');const result=await base.decide(request);assert(result.ok);return {...result,proposal:{kind:'finite',actionKey:candidate.candidateId},selectedReason:note}}};
  }
  const snapshot=routedStrategySnapshot(bundle.entries,fixture.factionRecordKeysBySeat[seat],fixture.factionRecordKeysBySeat[seat==='player1'?'player2':'player1'],null);
  const artifacts=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:12,maxArtifactBytes:8*1024*1024}),ds=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:directory+'/decision.sqlite'});decisionStores.push(ds);let artifact,call=0,newCalls=0,passId;
  const provider=createStarcraftTmgLiveFlashDecisionPortV1({providerInteractionMode:'native_tools',store:ds,profileCandidates:[{providerId:flash.provider,model:flash.model,profileRef:{id:flash.providerProfileId,version:flash.version,hash:flash.integrity.hash},maxOutputUnits:4096}],profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot})},spatialQueryPort:fixture.player1SpatialRuntime,memoryQueryPort:ctx.memoryQueryPort,strategyHarnessPort:ctx.strategyHarnessPort,
   promptArtifactStore:{put(v){artifact=structuredClone(v.artifact);return artifacts.put(v)},release:v=>artifacts.release(v)},providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{
    call++;newCalls++;report.providerInjections++;await fs.writeFile(directory+'/prompt-'+call+'.json',JSON.stringify(artifact));
    if(newCalls>3) return {ok:false,reason:'ENGINEERING_BOUNDARY_STOP'};
    let name,args;{
     if(ctx.strategyHarnessPort){const node=artifact.nodes.find(n=>n.nodeId==='frozen-strategy-harness');assert(node);assert.equal(node.content.programHash,ctx.bundle.vistaProgram.programHash);if(artifact.agentLoop.tools.some(t=>t.function.name==='submit_planning')){assert.equal(artifact.visualInputs.length,1);assert(node.content.observations.some(r=>r.operation==='recall'));report.deliveredPolicyPrompts=(report.deliveredPolicyPrompts||0)+1;}}
     name=artifact.agentLoop.tools.some(t=>t.function.name==='submit_planning')?'submit_planning':'submit_decision';const tool=artifact.agentLoop.tools.find(t=>t.function.name===name);assert(tool,'actual product tool');args=sample(tool.function.parameters);
     const lifecycle=artifact.nodes.find(n=>n.nodeId==='round-phase-lifecycle').content;args.lifecycleAssessment={currentPhase:lifecycle.currentPhase,acknowledgesForfeitedCurrentActions:true,forfeitedCurrentActionTypes:lifecycle.currentNonPassActionTypes,plannedFollowUpActions:[],successorEvidenceRef:'',opportunityCostSummary:note};
     if(name==='submit_planning'){args.publicPlanSummary.visibleFacts=[note];args.publicPlanSummary.reviseIf=[note];args.recommendedCandidateId=passId;args.plan.currentGoal=note;args.assessment.verdict='continue';args.assessment.health='sound';args.candidateComparisons=[{candidateId:passId,evaluation:note}];}
     else{args.publicDecisionSummary.visibleFacts=[note];args.publicDecisionSummary.reviseIf=[note];for(const k of ['expectedEffects','risks','fallbacks','stopOrReplanTriggers'])args.intent[k]=[note];args.intent.tradeoffs=[{benefit:note,cost:note,acceptanceReason:note}];args.intent.predictedOpponentResponses=[sample(tool.function.parameters.properties.intent.properties.predictedOpponentResponses.items)];args.intent.predictedOpponentResponses[0].basis=[note];args.intent.predictedOpponentResponses[0].invalidationCriteria=[note];args.candidateId=passId;args.intent.currentGoal=note;args.intent.skillsUsed=snapshot.skillRefs.map(s=>s.skillId+'@'+s.hash).slice(0,1);args.intent.unitIds=[];args.intent.predictedOpponentResponses[0]={...args.intent.predictedOpponentResponses[0],actionClass:'pass',opponentAction:'对手可能在下一行动点选择合法 Pass；本断言是注入假设。',likelyActorUnitId:'',likelyTargetUnitId:'',horizon:{kind:'next_opponent_action',count:1},confidence:.5,probabilityEvidenceRef:''};args.selection.kind='finite';}
    }
    await fs.writeFile(directory+'/reply-'+call+'.json',JSON.stringify({name,args}));
    return {ok:true,output:{providerTurn:{kind:'tool_calls',toolCalls:[{callId:'memory-'+call,name,arguments:args,argumentIssue:null}]}},usageReceipt:{inputUnits:10,outputUnits:5,totalUnits:15},providerEvidence:{reportedModel:flash.model}};
   }}});
  const pre=await provider.preflight({scope,matchMode:'agent_vs_agent'});assert(pre.ok,pre.reason);assert((await provider.openMatch({scope,preflightReceipt:pre,providerSession:{sessionId:'memory-engineering',connectionEpoch:1,sessionBindingHash:hash(scope)}})).ok);
  return {async decide(request){passId=request.spatialActionSpace.finiteActions.find(c=>c.action.actionType==='pass')?.candidateId;assert(passId);const result=await provider.decide({...request,scope,retryApproved:process.argv.includes('--resume')});await fs.writeFile(directory+'/decision-result.json',JSON.stringify(result));assert(result.ok,result.reason);assert.equal(result.proposal.actionKey,passId);return result}};

 }});
 const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
 const daSource=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daelaam-r1-v4');
 const daState=path.resolve('build/systematic-repair-20261110/shade-source-and-leader/r149-source.json.gz');
 const snapshot=JSON.parse(await fs.readFile(daSource+'/decision-pregame-snapshot.json'));
 const savedBoundary=JSON.parse(zlib.gunzipSync(await fs.readFile(daState)));
 const developmentSource={ref:'daelaam-v4:r149',directory:daSource,stateFile:daState,stateHash:hash(savedBoundary.state),stateRevision:149,ancestryGroup:'daelaam-v4-20261110',auditComplete:true,engineeringFindings:[],pregamePlansBySeat:{player1:{plan:snapshot.plan,sessionReceipt:snapshot.sessionReceipt}}};
 // Use Daelaam's actual matching foundational Skill assets from the source Host manifest.
 // Factory routes source-specific defaults if provided entries have no opposing seat route;
 // development is a manual diagnostic through the same Rules, not formal evaluation.
 const devInput={...structuredClone(config.input),armName:'development',source:developmentSource};
 const devPort=createVistaProductDevelopmentPortV1({sources:{scene:{ownerSeat:'player1',ancestryGroup:developmentSource.ancestryGroup,experiment:devInput}},executor,
  readHistory:async()=>({record:{stateRevision:149,stateHash:hash(savedBoundary.state),round:savedBoundary.state.round,phase:savedBoundary.state.phase,activeSideKey:savedBoundary.state.activeSideKey,pieces:savedBoundary.state.pieces},image:{mimeType:'image/png',data:(await fs.readFile(daSource+'/screenshots/0907-r149-room-next-agent-decision-complete-board-before.png')).toString('base64')},sourceNote:'Exact saved Daelaam r149 public board and matching screenshot; development-only.'}),
  readExecutionEvidence:async result=>({trajectoryRef:result.trajectoryRef,replayMatchesCurrent:result.replayMatchesCurrent,sourceUnchanged:result.sourceUnchanged})});
 const baseline=compileVistaPolicyProgramV1({instructions:'',memory:'',skillOrder:[],beforePlanning:[]});
 const semantic={instructions:'根据当前实际局面决策；图像帮助观察，规则数值以同状态工具为准。',memory:'本轮只验证策略程序可见；不以一次Pass推断任何战术更好。',skillOrder:[],beforePlanning:[{operation:'observe_board'},{operation:'recall',text:'initial plan',limit:2},{operation:'read_relationships',subject:'own_on_field',target:'enemy_on_field',intent:'当前单位关系'}]};
 const id='vista-product';let metaCalls=0;
 const metaPort={async send(request){metaCalls++;await fs.writeFile(out+'/meta-request-'+request.round+'-'+request.delivered.length+'.json',JSON.stringify(request));
   let reply=!request.delivered.some(d=>d.kind==='read')?{read:{handle:'scene'}}:!request.delivered.some(d=>d.kind==='explore')?{explore:{handle:'scene',hypothesis:'合法放弃Shade可消耗当前机会并保持模型位置；不宣称策略更好。'}}:request.round===0?{submit:{parentVersion:request.incumbentId,program:semantic,reason:'测试对真实棋盘图像、记忆及关系的主动读取能沿共享Planner进入下一动作。'}}:{retain:{reason:'冻结矩阵实得无改善，保留初始方案并保存诊断。'}};
   await fs.writeFile(out+'/meta-reply-'+request.round+'-'+request.delivered.length+'.json',JSON.stringify(reply));return reply}};
 const matrix=createPostgameEvaluationMatrixV1({store,executor});
 const runtime=()=>createVistaEvolutionRuntimeV1({store,metaPort,developmentPort:devPort,evaluationMatrix:matrix});
 await runtime().start({id,ownerSeat:'player1',baselineBundle:config.input.strategyBundle,baselineProgram:baseline,
   development:[{handle:'scene',label:'Daelaam r149 local diagnostic',ancestryGroup:developmentSource.ancestryGroup,canExplore:true}],
   evaluation:{subjectSeat:'player1',cases:[{id:'held-out-daybreak',source:config.input.source}],seeds:['vista-fixed-seed'],repetitions:1,opponentBundle:config.input.opponentBundle,controls:config.input.controls,horizon:{kind:'action_window',maxActions:1},criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]},purpose:'Independent finite engineering window; not full-game win rate'},roundLimit:2});
 if(!report.checks.includes('program_contract')){assert.throws(()=>compileVistaPolicyProgramV1({...semantic,beforePlanning:[{operation:'apply_action'}]}),/CAPABILITY_FORBIDDEN/);assert.throws(()=>compileVistaPolicyProgramV1({...semantic,beforePlanning:[{operation:'recall',text:'x',limit:2,stateHash:'model'}]}),/HOST_BINDING/);report.checks.push('program_contract');await save()}
 let loops=0;while((await runtime().read(id)).status!=='complete'&&loops++<12){const before=await runtime().read(id);await runtime().advance(id);const after=await runtime().read(id);await fs.writeFile(out+'/step-'+after.revision+'.json',JSON.stringify({status:after.status,round:after.round,events:after.events}));if(after.status==='evaluating'&&before.status==='developing'){report.checks.push('development_read_explore_freeze_handoff');await save()}}
 const done=await runtime().read(id);assert.equal(done.status,'complete');assert.equal(done.versions.length,2);assert.equal(done.versions[1].decision,'rejected_retained');assert.equal(done.incumbentId,done.versions[0].id);assert(report.deliveredPolicyPrompts>0);
 report.checks.push('actual_Planner_frame_memory_relationships_Action_Native','complete_independent_matrix_tie_retains_baseline_and_rejected_version');await save();
 const previousCalls=report.providerInjections,previousNative=report.nativeActions;store.close();store=open({filename:out+'/review.sqlite'});
 const cold=createVistaEvolutionRuntimeV1({store,metaPort:{send:async()=>{throw Error('NO_COLD_MODEL')}},developmentPort:{},evaluationMatrix:{}});assert.deepEqual(await cold.advance(id),done);assert.equal(report.providerInjections,previousCalls);assert.equal(report.nativeActions,previousNative);report.checks.push('cold_completed_read_no_replay');report.status='passed';delete report.error;report.limitations='Bounded declarative policy; injected replies, finite one-action held-out window. No full autonomous matrix, arbitrary code evolution, live promotion, or strategy improvement claim.';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1}finally{for(const ds of decisionStores)ds.close();store?.close();await save();console.log(JSON.stringify(report))}
