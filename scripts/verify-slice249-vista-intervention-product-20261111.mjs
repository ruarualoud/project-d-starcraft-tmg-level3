import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {projectPostgameExecutionEvidenceV1} from '../packages/strategy-skills/postgame-observed-decision-v1.mjs';
import {createMemento2NativeExecutionSourcePortV1} from '../packages/strategy-skills/memento2-native-source-port-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0,metaInjections:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));let store,decisionStores=[];
try {
 const input=JSON.parse(await fs.readFile('build/ticket-23-slice-249-vista-engineering-v1/input.json')).input;
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const semantic={instructions:'工程干预：检查当前合法Pass，不声称策略优势。',memory:'本次只验证干预实际交给Planner，结果有Native事实而非仅地址。',skillOrder:[],beforePlanning:[]};
 let phase='read',fault=true,delivered,baseKey,candidateKey,executions=0;
 const request={id:'utility-vista',stage:'vista',scope:{experimentId:'utility-product',route:'RMV',ownerSeat:'player1'},baselineBundle:input.strategyBundle,opponentBundle:input.opponentBundle,
 configuration:{development:[{handle:'scene',label:'Native saved movement boundary',ancestryGroup:input.source.ancestryGroup,canExplore:true}],roundLimit:2,
 evaluation:{subjectSeat:'player1',cases:[{id:'unused-heldout',source:{...input.source,ancestryGroup:'unopened-engineering-heldout'}}],seeds:['seed'],repetitions:1,controls:input.controls,horizon:input.horizon,criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]}}}};
 const forbidden=async()=>{throw Error('EVALUATION_OR_REAL_MODEL_FORBIDDEN')};
 function makeMethods(){
  const decisions=createF6EngineeringDecisionFactoryV1({report,decisionStores,queryMemory:false,onPrompt:async(artifact,ctx)=>{
   if(ctx.bundle.vistaProgram){const node=artifact.nodes.find(n=>n.nodeId==='frozen-strategy-harness');assert(node);assert.equal(node.content.programHash,ctx.bundle.vistaProgram.programHash);report.actualInterventionDeliveries=(report.actualInterventionDeliveries||0)+1;}
  }});
  const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,decisionPortFactory:decisions,onBoundary:async({current,input})=>{report.byExecution={...report.byExecution,[input.executionKey]:current.stateRevision};report.nativeActions=Object.values(report.byExecution).reduce((a,b)=>a+b,0);await save()}});
  const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
  const interrupted={async run(input){if(input.executionKey.endsWith(':candidate')&&fault){fault=false;throw Error('INJECTED_AFTER_BASELINE')}executions++;return executor.run(input)}};
  return createPostgameLearningMethodsV1({store,directory:out+'/methods',evaluationMatrix:{create:forbidden,step:forbidden},
   vistaMetaFactory:async()=>({async send(p){report.metaInjections++;await fs.writeFile(out+'/meta-'+report.metaInjections+'.json',JSON.stringify(p));
    if(phase==='read'){phase='probe';return {read:{handle:'scene'}}}
    if(phase==='probe'){phase='after';return {explore:{handle:'scene',hypothesis:'The conditional programme must reach the actual Planner while source, opponent and random seed remain fixed.',parentVersion:p.incumbentId,program:semantic}}}
    delivered=p.delivered.find(d=>d.result.probeKind==='paired_program_intervention').result;
    assert(delivered.baseline.evidence.transitions.length>0);assert(delivered.candidate.evidence.transitions.length>0);
    assert.equal(delivered.candidate.evidence.transitions[0].observedFacts.decision.actionType,'pass');
    assert(delivered.candidate.evidence.transitions[0].interpretation);
    assert(!JSON.stringify(delivered).includes('reasoning_content'));
    return {retain:{reason:'两臂均实际Pass，工程路径成立，但没有策略收益差，保留原版。'}};
   }}),
   vistaDevelopmentFactory:async()=>createVistaProductDevelopmentPortV1({sources:{scene:{ownerSeat:'player1',ancestryGroup:input.source.ancestryGroup,experiment:{...input,armName:'development'}}},executor:interrupted,
    readHistory:async()=>({record:{source:input.source.ref,stateHash:input.source.stateHash},sourceNote:'Existing frozen boundary used to reproduce dropped programme, not strategy effectiveness'}),
    readExecutionEvidence:async r=>projectPostgameExecutionEvidenceV1(await store.load(r.executionKey))})});
 }
 store=open({filename:out+'/review.sqlite'});
 assert.equal((await makeMethods().advance(request)).status,'running');
 await assert.rejects(makeMethods().advance(request),/INJECTED_AFTER_BASELINE/);
 const partial=await store.load(request.id);const op=await store.load(partial.pending);
 assert.equal(op.status,'replied');assert(op.reply.explore.program);assert.equal(report.metaInjections,2);
 const dbRows=store; // source store retained through normal API
 report.checks.push('real Meta request -> compiled intervention -> baseline actual Planner/Action/Native -> interrupt before second arm');
 await save();store.close();store=open({filename:out+'/review.sqlite'});
 assert.equal((await makeMethods().advance(request)).status,'running');
 assert.equal(report.metaInjections,2);assert.equal(report.nativeActions,2);
 const r=await store.load(request.id),result=r.delivered.at(-1).result;
 baseKey=result.baseline.executionKey;candidateKey=result.candidate.executionKey;
 const a=await store.load(baseKey),b=await store.load(candidateKey);
 assert.equal(a.result.initialGameStateHash,b.result.initialGameStateHash);assert.equal(a.result.initialRandomStateHash,b.result.initialRandomStateHash);
 assert.equal(a.result.initialContextHash,b.result.initialContextHash);assert.equal(a.result.opponentBundleHash,b.result.opponentBundleHash);
 assert.notEqual(a.result.strategyBundleHash,b.result.strategyBundleHash);assert(report.actualInterventionDeliveries>0);
 assert(a.nativeTransitions.length&&b.nativeTransitions.length);
 const native=createMemento2NativeExecutionSourcePortV1({executionStore:store,mapTaskIdentity:'engineering-boundary'});
 const memory=await native.readOutcome(candidateKey);assert.equal(memory.publicActions[0].observedFacts.decision.actionType,'pass');
 report.checks.push('cold resume consumes same saved reply; completed baseline not replayed; candidate policy delivered; both exact Native journals returned to Meta and memory');
 const final=await makeMethods().advance(request);assert.equal(final.status,'complete');assert.equal(final.evidence.method,'vista');assert.equal(final.evidence.finishReason,'complete');
 assert.deepEqual(final.bundle,input.strategyBundle);assert.equal(report.metaInjections,3);
 report.checks.push('Meta sees both observed trajectories -> retain -> public method returns complete bundle to parent');
 await fs.writeFile(out+'/complete.json',JSON.stringify(final));
 const oldCalls=report.metaInjections,oldNative=report.nativeActions;store.close();store=open({filename:out+'/review.sqlite'});
 const cold=await makeMethods().advance(request);assert.deepEqual(cold,final);assert.equal(report.metaInjections,oldCalls);assert.equal(report.nativeActions,oldNative);
 report.checks.push('completed method cold return causes no additional model or Native action');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}finally{for(const s of decisionStores)s.close();store?.close();await save();console.log(JSON.stringify(report))}
