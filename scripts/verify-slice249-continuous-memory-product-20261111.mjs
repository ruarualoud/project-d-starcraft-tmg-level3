import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createSlice249MementoProductTrainerV1} from './support/slice249-memento-product-trainer-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {memento2IntervalStoreKeyV1} from '../packages/strategy-skills/memento2-continuous-memory-port-v1.mjs';
import {projectMemento2NativeObservationV1} from '../packages/strategy-skills/memento2-native-observation-v1.mjs';
import {createFrozenMemento2MemoryPortV1} from '../packages/strategy-skills/memento2-frozen-policy-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const seed=JSON.parse(await fs.readFile('build/ticket-23-slice-249-vista-engineering-v1/input.json','utf8')).input;
const request={id:'continuous-memory-native-v1',scope:{experimentId:'learning-utility-engineering',route:'RMV',ownerSeat:'player1'},baselineBundle:seed.strategyBundle,opponentBundle:seed.opponentBundle,
 configuration:{mapTaskIdentity:'audited-daybreak-v4',cases:[{id:'four-native-actions',source:seed.source}],controls:seed.controls,reward:{kind:'score_delta',scale:20},trajectory:{kind:'decision_intervals_v1',maxActions:4},featureScales:{score:20,supply:20,livingModels:80,livingUnits:20},config:{seed:13,voidKernel:1e-9}}};
const executionKey=request.id+':native:'+hash(request.configuration.cases[0].id),intervalKey=memento2IntervalStoreKeyV1(executionKey);
let report={status:'running',checks:[],providerInjections:0,realModelCalls:0,nativeActions:0,faults:[],queries:[],promptStates:[]},store,decisionStores=[];
const resume=process.argv.includes('--resume-after-native');
if(resume){report=JSON.parse(await fs.readFile(out+'/result.json','utf8'));report.status='running';delete report.error;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const close=()=>{for(const ds of decisionStores)ds.close();decisionStores.length=0;store?.close();};
try{
 await fs.writeFile(out+'/request.json',JSON.stringify(request));
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const decisionPortFactory=createF6EngineeringDecisionFactoryV1({report,decisionStores,repeatDecisions:true,
  onQuery:async(result,ctx)=>{if(ctx.seat==='player1')report.queries.push({receipt:result.conditionalExperiences.memento2Receipt,context:result.conditionalExperiences.modelContext});},
  onPrompt:async(artifact,ctx)=>{if(ctx.seat==='player1')report.promptStates.push({stateHash:artifact.nodes.find(n=>n.nodeId==='player-room-projection').content.room.stateHash,promptHash:artifact.promptArtifactHash});}});
 function trainer(hooks={}){return createSlice249MementoProductTrainerV1({store,directory:out,fixtureRoot,decisionPortFactory,hooks});}
 store=open({filename:out+'/review.sqlite'});
 if(!resume){
 let nativeFault=false;
 try{await trainer({afterNative:async({current,result})=>{assert(current.stateRevision>0,JSON.stringify({status:result.status,reason:result.reason}));if(!nativeFault){nativeFault=true;report.nativeActions=current.stateRevision;report.faults.push('injected_after_first_Native_before_parent_save');await save();throw Error('INJECTED_NATIVE_BOUNDARY');}}}).advance(request);throw Error('EXPECTED_NATIVE_INTERRUPTION');}
 catch(e){assert(nativeFault);assert.match(e.message,/INJECTED_NATIVE_BOUNDARY/);report.checks.push('Initial actual Planner query/delivery and Native action saved; interrupted before parent save');await save();}
 }
 close();store=open({filename:out+'/review.sqlite'});
 let feedbackFault=false;
 try{await trainer({learning:{afterFeedbackCommitted:async()=>{if(!feedbackFault){feedbackFault=true;report.faults.push('injected_after_feedback_commit_before_query_completion');await save();throw Error('INJECTED_FEEDBACK_BOUNDARY');}}}}).advance(request);throw Error('EXPECTED_FEEDBACK_INTERRUPTION');}
 catch(e){assert(feedbackFault,e.message);report.feedbackInterruption=e.message;const run=await store.load('memento2-run:'+request.id);assert.equal(run.feedbackSteps,1);report.checks.push('Cold resume uses same branch; own decision interval includes intervening opponent Native action; Q update committed before injected interruption');await save();}
 close();store=open({filename:out+'/review.sqlite'});
 const result=await trainer().advance(request);assert.equal(result.status,'complete');await fs.writeFile(out+'/frozen-policy.json',JSON.stringify(result.policy));
 const record=await store.load(executionKey),intervals=await store.load(intervalKey),run=await store.load('memento2-run:'+request.id);
 report.nativeActions=record.result.actualActions;assert.equal(report.nativeActions,4);assert.equal(intervals.pending.length,0);
 assert(Object.keys(intervals.observations).length>=2);assert.equal(run.feedbackSteps,intervals.completed.filter(x=>x.status==='feedback_completed').length);
 const outcomes=Object.values(intervals.outcomes);assert(outcomes.some(o=>o.boundary==='next_own_decision'&&o.publicActions.length>=2));
 for(const o of outcomes){assert.notEqual(o.beforeStateHash,o.afterObservation.stateHash);assert.equal(o.publicActions[0].preStateHash,o.beforeStateHash);assert.equal(o.publicActions.at(-1).postStateHash,o.afterObservation.stateHash);}
 assert(new Set(report.promptStates.map(x=>x.stateHash)).size>=2);assert(report.queries.some(q=>q.context.case?.observation),'next decision actually receives newly saved Native interval');
 assert.equal(run.feedbackSteps,Object.keys(run.appliedFeedback).length);assert.equal(new Set(Object.keys(run.appliedOutcomes)).size,run.feedbackSteps);
 report.checks.push('Outer trainer completes four Native actions, updates per delivered own decision once, second Planner receives updated case memory, freezes policy');await save();
 const raw=await fs.readFile(seed.source.stateFile),source=JSON.parse(seed.source.stateFile.endsWith('.gz')?zlib.gunzipSync(raw):raw.toString());
 const state=source.state||source,env=run.environmentHash,scales=request.configuration.featureScales;
 const observe=s=>projectMemento2NativeObservationV1({state:s,stateHash:hash(s),seat:'player1',environmentHash:env,scales,mode:'native_spatial_phase_v1'});
 const initial=observe(state),moved=structuredClone(state);moved.pieces.find(p=>p.isOnField&&p.sideKey==='player1').models[0].xInches+=1;
 assert.notDeepEqual(observe(moved).features,initial.features);
 const phased=structuredClone(state);phased.phase='assault';assert.notDeepEqual(observe(phased).features,initial.features);
 assert.equal(initial.featureContract,result.policy.featureContract);
 const scope={roomId:'read-only-frozen-evaluation',seatKey:'player1',matchBindingHash:'engineering'};
 const port=createFrozenMemento2MemoryPortV1({policy:result.policy,scope,base:{query:async()=>({scope,records:[]})},readState:async()=>({state,stateHash:hash(state)}),environment:result.policy.environment});
 const before=await store.load('memento2-run:'+request.id),answer=await port.query({scope});
 assert.equal(answer.learnedRetrieval.stateHash,hash(state));assert.match(answer.learnedRetrieval.featureInterpretation,/4x4/);assert.deepEqual(await store.load('memento2-run:'+request.id),before);
 report.checks.push('Shared training/frozen features distinguish changed positions and phase without deriving reachability; frozen query does not train');await save();
 close();store=open({filename:out+'/review.sqlite'});const calls=report.providerInjections;
 const cold=await trainer().advance(request);assert.deepEqual(cold,result);assert.equal(report.providerInjections,calls);assert.equal((await store.load('memento2-run:'+request.id)).feedbackSteps,run.feedbackSteps);
 report.checks.push('Completed outer trainer cold-returns identical frozen policy without opening room, model, Native or duplicate feedback');
 report.feedbackSteps=run.feedbackSteps;report.intervalSummaries=outcomes.map(o=>({before:o.beforeStateHash,after:o.afterObservation.stateHash,boundary:o.boundary,nativeActions:o.publicActions.length,scoreDelta:o.afterScore-o.beforeScore}));report.status='passed';report.limitations='Injected existing finite legal actions validate engineering only. Score-delta learning is sparse; zero reward is not strategic improvement. No whole-match simulation, original room mutation or policy promotion.';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{close();await save();console.log(JSON.stringify(report));}
