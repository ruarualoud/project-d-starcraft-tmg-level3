import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {projectPostgameExecutionEvidenceV1} from '../packages/strategy-skills/postgame-observed-decision-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0,metaInjections:0,qualification:'engineering_only_injected_optimizer_and_evaluator'};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));let store,decisionStores=[];
try{
 const input=JSON.parse(await fs.readFile('build/ticket-23-slice-249-vista-engineering-v1/input.json')).input;
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const semantic={instructions:'工程传递标记，不是真实策略建议。',memory:'仅记录这次工程两臂实际Pass，无策略收益声明。',skillOrder:[],beforePlanning:[]};
 const context={schemaVersion:'postgame_learning_context_v1',discoveryMode:'autonomous_patterns_v1',objectives:[]};
 const request={id:'vista-workspace-v2',stage:'vista',scope:{experimentId:'vista-workspace-v2',route:'RMV',ownerSeat:'player1'},baselineBundle:input.strategyBundle,opponentBundle:input.opponentBundle,
  configuration:{learningContext:context,development:[{handle:'scene',label:'Saved actual scene',ancestryGroup:input.source.ancestryGroup,canExplore:true}],roundLimit:2,
   evaluation:{subjectSeat:'player1',cases:[{id:'injected-only',source:{...input.source,ancestryGroup:'unopened-boundary'}}],seeds:['seed'],repetitions:1,controls:input.controls,horizon:input.horizon,criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]}}}};
 let phase=0,fault=true,lastProbe,matrixInput;
 const matrix={create:async x=>{matrixInput=x},step:async()=>{
  const r={reviewId:matrixInput.id+':injected',revision:0,updatedAt:new Date().toISOString(),candidateHash:hash(matrixInput.bundles.candidate),decision:'inconclusive_invalid_evidence',aggregation:{gain:null},statisticalClaim:'injected boundary, no strategy qualification',outcomes:[]};
  const prior=await store.load(r.reviewId);if(!prior)assert((await store.commit(r.reviewId,null,r)).ok);
  return {status:'complete',evaluationId:r.reviewId};
 }};
 function make(){
  const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
   decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores,queryMemory:false,onPrompt:async(artifact,ctx)=>{
    if(ctx.bundle.vistaProgram){assert(artifact.nodes.some(n=>n.nodeId==='frozen-strategy-harness'));report.actualInterventionDeliveries=(report.actualInterventionDeliveries||0)+1;}
   }}),onBoundary:async({current,input})=>{report.byExecution={...report.byExecution,[input.executionKey]:current.stateRevision};report.nativeActions=Object.values(report.byExecution).reduce((a,b)=>a+b,0);await save();}});
  const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
  const interrupted={run:async x=>{if(x.executionKey.endsWith(':candidate')&&fault){fault=false;throw Error('INJECTED_AFTER_BASELINE')}return executor.run(x)}};
  return createPostgameLearningMethodsV1({store,directory:out+'/methods',evaluationMatrix:matrix,
   vistaMetaFactory:async()=>({send:async p=>{
    report.metaInjections++;await fs.writeFile(out+'/meta-'+report.metaInjections+'.json',JSON.stringify(p));
    assert.equal(p.learningContext.discoveryMode,'autonomous_patterns_v1');assert.deepEqual(p.learningContext.objectives,[]);assert.equal(p.learningContext.methodBoundary.canRunExperiments,true);
    if(phase===0){phase++;return {read:{handle:p.workspaceCatalogue.find(x=>x.kind==='skill'&&x.title.includes('faction.terran')).handle}}}
    if(phase===1){phase++;const page=p.delivered.find(x=>x.result.kind==='strategy_workspace');assert(page.result.body.knowledge.length);return {submit:{parentVersion:p.incumbentId,program:semantic,reason:'故意只读策略而没有读场景'}}}
    if(phase===2){phase++;assert.equal(p.correction.code,'VISTA_OBSERVE_BEFORE_INTERVENE');return {read:{handle:'scene'}}}
    if(phase===3){phase++;return {explore:{handle:'scene',hypothesis:'相同场景下工程策略程序可到达Planner，并收到实际两臂结果。',parentVersion:p.incumbentId,program:semantic}}}
    if(phase===4){phase++;lastProbe=p.delivered.find(d=>d.result.probeKind==='paired_program_intervention').result;
     for(const arm of [lastProbe.baseline,lastProbe.candidate]){assert(arm.evidence.transitions.length);assert(arm.beforeOpponentMetrics);assert(Array.isArray(arm.decisionExposures));}
     return {submit:{parentVersion:p.incumbentId,program:semantic,reason:'仅验证候选交接，无策略声明'}};
    }
    assert.equal(phase,5);const evaluated=p.versions.find(v=>v.evaluationFeedback);assert(evaluated);assert.equal(evaluated.evaluationFeedback.decision,'inconclusive_invalid_evidence');
    assert.equal(evaluated.decision,'rejected_retained');return {retain:{reason:'工程评价无效，不发布；已接收并保留失败反馈。'}};
   }}),
   vistaDevelopmentFactory:async()=>createVistaProductDevelopmentPortV1({sources:{scene:{ownerSeat:'player1',ancestryGroup:input.source.ancestryGroup,experiment:{...input,armName:'development'}}},executor:interrupted,
    readHistory:async()=>({record:{source:input.source.ref,stateHash:input.source.stateHash},sourceNote:'Actual saved boundary, engineering scope'}),readExecutionEvidence:async r=>projectPostgameExecutionEvidenceV1(await store.load(r.executionKey))})});
 }
 store=open({filename:out+'/review.sqlite'});let interrupted=false;
 for(let i=0;i<7&&!interrupted;i++){try{await make().advance(request)}catch(e){assert.equal(e.message,'INJECTED_AFTER_BASELINE');interrupted=true}}
 assert(interrupted);assert.equal(phase,4);const calls=report.metaInjections;
 report.checks.push('Actual method -> open Meta -> full existing strategy -> premature submit refused -> scene -> paired Native baseline -> saved interruption');await save();
 store.close();store=open({filename:out+'/review.sqlite'});
 await make().advance(request);assert.equal(report.metaInjections,calls);assert.equal(report.nativeActions,2);assert(report.actualInterventionDeliveries>0);
 let final;for(let i=0;i<5;i++){final=await make().advance(request);if(final.status==='complete')break}
 assert.equal(final.status,'complete');assert.deepEqual(final.bundle,input.strategyBundle);
 report.checks.push('Cold saved exploration -> candidate actual Planner/Native -> both outcomes -> formal result and rejected version -> next Meta -> unchanged original selected');
 await fs.writeFile(out+'/complete.json',JSON.stringify(final));const count=report.metaInjections,native=report.nativeActions;
 store.close();store=open({filename:out+'/review.sqlite'});assert.deepEqual(await make().advance(request),final);assert.equal(report.metaInjections,count);assert.equal(report.nativeActions,native);
 report.checks.push('Final method cold-read does not rerun provider or Native');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}
finally{for(const s of decisionStores)s.close();store?.close();await save();console.log(JSON.stringify(report));}
