import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {measurePostgameStateV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createSlice249MementoProductTrainerV1} from './support/slice249-memento-product-trainer-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]),route=process.argv[3];assert(['RW','RS','RMV','RH'].includes(route));await fs.mkdir(out,{recursive:true});
const prior=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>null);assert(prior?.status!=='passed','passed route must not rerun');
const report=prior||{status:'running',route,checks:[],realModelCalls:0,providerInjections:0,nativeActions:0,
 limitations:'Finite engineering windows with injected semantic decisions; independent initial-state control, not a win-rate or strategy quality test.'};
let store=open({filename:out+'/review.sqlite'});const decisionStores=[];
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try {
 const seed=JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json','utf8'));
 const original=JSON.parse(await fs.readFile('build/ticket-23-slice-249-skillopt-integrated-engineering-v1/input.json','utf8'));
 const held=JSON.parse(await fs.readFile('build/ticket-23-slice-249-f6-inputs-v1/held-out-source.json','utf8'));
 const training=original.cases[0],validation=original.cases[1];
 const baseline=original.bundles.baseline,opponent=original.bundles.opponent;
 const targetSkillId=baseline.entries[0].skill.skillId;
 // Preregister the domain explicitly: aggregate-metric retrieval may be tested
 // across these known maps, but supplies no geometric/generalisation guarantee.
 const domain={purpose:'engineering_only_aggregate_features',sources:[training.source,validation.source,held].map(s=>({ref:s.ref,stateHash:s.stateHash,ancestryGroup:s.ancestryGroup}))};
 const mapTaskIdentity='f6-registered-source-domain:'+hash(domain);
 const controls={...original.controls,mapTaskIdentity};
 const cases=original.cases.map(c=>({id:c.id,split:c.split,ancestorGroup:c.source.ancestryGroup,sourceRef:c.source.ref}));
 const caseRegistry=Object.fromEntries(original.cases.map(c=>[c.id,{split:c.split,source:c.source,horizon:{kind:'action_window',maxActions:1},
  metric:{kind:'window_target',field:'livingModels',relativeToInitial:true,direction:'increase',threshold:1,softLower:0,softUpper:1},taskDescription:'F6 finite integration, not strategic evidence.'}]));
 const b=await fs.readFile(training.source.stateFile),parsed=JSON.parse(zlib.gunzipSync(b)),state=parsed.state||parsed;
 const evaluation={cases:[{id:'independent-initial',source:held}],seeds:['f6-frozen-seed'],repetitions:1,controls,
  horizon:{kind:'action_window',maxActions:1},criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]},
  discoveryGroups:[training.source.ancestryGroup,validation.source.ancestryGroup,'r1ds-20261109'],purpose:'One Native initial boundary for engineering integration, no strategic effect claim'};
 const definition={id:'four-route-integration',routes:[route],firstLearner:'player1',learningRounds:route==='RH'?2:1,
  mapTaskDomain:domain,baselines:{player1:baseline,player2:opponent},training:{},evaluation:{player1:evaluation,player2:evaluation}};
 for(const seat of ['player1','player2']){
  const metric=measurePostgameStateV1(state,seat);
  definition.training[seat]={
   wiki:{episodes:seed.episodes.filter(e=>e.episodeId.includes('r1-ds:')),episodeSources:Object.fromEntries(seed.episodes.filter(e=>e.episodeId.includes('r1-ds:')).map(e=>[e.episodeId,{episodeHash:e.hash,ref:e.episodeId,ancestryGroup:'r1ds-20261109'}])),opponentPolicies:seed.opponentPolicies,budgets:seed.budgets},
   skillopt:{targetSkillId,controls,caseRegistry,cases,config:{batch_size:1,train_size:1,num_epochs:1,sel_env_num:1,test_env_num:0,eval_test:false,edit_budget:1,min_edit_budget:1,slow_update_samples:0,use_slow_update:false}},
   memento2:{cases:[{id:'training-boundary',source:training.source}],mapTaskIdentity,controls,reward:{kind:'score_delta',scale:10},config:{seed:13,voidKernel:1e-9},
    initialCases:[{id:'engineering-conditional-case',features:['score','supply','livingModels','livingUnits'].map(k=>metric[k]),sourceRef:training.source.ref,
     lesson:'工程条件案例；仅验证真实反馈，不主张Pass更优。',conditions:{stateHash:training.source.stateHash},knowledgeStatus:'engineering_observation_not_strategy'}]},
   vista:{development:[{handle:'saved-scene',label:'Saved audited development boundary',ancestryGroup:training.source.ancestryGroup,canExplore:false}],
    evaluation:{...evaluation,cases:[{id:'development-validation',source:validation.source}],discoveryGroups:[training.source.ancestryGroup,'r1ds-20261109']},roundLimit:1}};
 }
 await fs.writeFile(out+'/definition.json',JSON.stringify(definition));
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,selectionStore:store,
  onBoundary:async({input,current})=>{report.boundaries={...(report.boundaries||{}),[input.executionKey]:current.stateRevision};report.nativeActions=Object.values(report.boundaries).reduce((a,b)=>a+b,0);await save();},
  decisionPortFactory:async ctx=>{
   await fs.appendFile(out+'/bundle-consumption.jsonl',JSON.stringify({executionKey:ctx.input.executionKey,seat:ctx.seat,bundleHash:hash(ctx.bundle),wiki:ctx.bundle.wikiRef||null,
    memoryPolicy:ctx.bundle.memento2Policy?.hash||null,vista:ctx.bundle.vistaProgram?.programHash||null})+'\n');
   const snapshot=routedStrategySnapshot(ctx.bundle.entries,ctx.fixture.factionRecordKeysBySeat[ctx.seat],ctx.fixture.factionRecordKeysBySeat[ctx.seat==='player1'?'player2':'player1']);
   const base=createTicket20DeterministicSkillGuidedDecisionPortV1(snapshot.skillRefs.map(s=>({id:s.skillId,version:s.version,hash:s.hash})));
   return {async decide(request){const reply=await base.decide(request);assert(reply.ok,reply.reason);const pass=request.spatialActionSpace.finiteActions.find(x=>x.action.actionType==='pass');
    return pass?{...reply,proposal:{kind:'finite',actionKey:pass.candidateId},selectedReason:'F6 engineering injection, not strategy.'}:reply;}};
  }});
 const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory}),matrix=createPostgameEvaluationMatrixV1({store,executor});
 const methods=createPostgameLearningMethodsV1({store,directory:out+'/methods',executor,evaluationMatrix:matrix,
  wikiExperimentPort:{cloneCheckpoint(){throw Error('NAVIGATION_ONLY')},executeArm(){throw Error('NAVIGATION_ONLY')}},
  wikiReviewerFactory:async()=>({wiki:async()=>({wikiEdits:[],retentionReason:'工程验收：保留已有知识。'}),propose:async()=>({operation:'retain',reason:'没有新策略优势证据，保留。'})}),
  optimizerFactory:async()=>async request=>({text:JSON.stringify({failure_summary:[{failure_type:'engineering',count:1,description:'Injected action has no metric gain.'}],
   reasoning:'Engineering transport only.',patch:{reasoning:'Engineering',edits:[{op:'append',content:'F6_ENGINEERING_MARKER: read current authoritative state.'}]},
   edits:[{op:'append',content:'F6_ENGINEERING_MARKER: read current authoritative state.'}]}),usage:{input_tokens:1,output_tokens:1}}),
  mementoTrainer:createSlice249MementoProductTrainerV1({store,directory:out+'/training',fixtureRoot,
   decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores})}),
  vistaMetaFactory:async()=>({send:async request=>request.delivered.length?{retain:{reason:'本项验证交接；无独立优越性证据，不制造改动。'}}:{read:{handle:'saved-scene'}}}),
  vistaDevelopmentFactory:async request=>createVistaProductDevelopmentPortV1({executor,sources:{'saved-scene':{ownerSeat:request.scope.ownerSeat,ancestryGroup:training.source.ancestryGroup}},
   readHistory:async()=>({record:{sourceRef:training.source.ref,stateHash:training.source.stateHash},sourceNote:'Original frozen development source identity; no hidden evaluation exposed.'}),
   readExecutionEvidence:async()=>{throw Error('READ_ONLY_DEVELOPMENT');}})});
 let product=createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods,evaluationMatrix:matrix});
 const id='f6-four-'+route;let r=await product.start({id,definitionId:definition.id,route});
 while(r.status==='running'){
  const free=await fs.statfs(out);assert(free.bavail*free.bsize>500*1024*1024,'DISK_BOUNDARY_STOP');
  const before=r.revision;r=await product.advance(id);assert(r.revision>before,'OUTER_NO_PROGRESS');
  await fs.writeFile(out+'/progress.json',JSON.stringify(product.status(r)));await save();
 }
 assert.equal(r.status,'complete');assert.equal(r.history.length,definition.learningRounds);assert(r.history.every(h=>h.decision==='retain_baseline'));
 assert.equal(r.stages.length,(route==='RW'||route==='RS'?1:route==='RMV'?2:8));
 if(route==='RH'){assert.deepEqual(r.history.map(h=>h.seat),['player1','player2']);assert(r.wikiBySeat.player1.wikiId&&r.wikiBySeat.player2.wikiId);}
 report.checks.push('all registered method adapters -> whole candidate -> independent Native pair -> saved selection -> completed outer product');
 for(const d of decisionStores)d.close();decisionStores.length=0;store.close();store=open({filename:out+'/review.sqlite'});
 product=createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods:{advance(){throw Error('NO_REPLAY')}},evaluationMatrix:{}});
 assert.deepEqual(await product.advance(id),r);await assert.rejects(product.selected({id,seat:'player1',route:route==='RW'?'RS':'RW'}),/SCOPE/);
 const rolled=await product.rollback({id,round:0,reason:'Engineering whole-version rollback check'});assert.equal(hash(rolled.currentBySeat.player1),hash(baseline));
 report.checks.push('cold complete read no method replay; cross-route selection rejected; whole-version rollback');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{for(const d of decisionStores)d.close();store.close();await save();console.log(JSON.stringify({status:report.status,route,checks:report.checks,error:report.error?.message}));}
