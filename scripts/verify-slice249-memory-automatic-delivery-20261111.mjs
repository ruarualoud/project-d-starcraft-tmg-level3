import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { hash } from '../packages/skill-production/common.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as open } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createSlice249MementoProductTrainerV1 } from './support/slice249-memento-product-trainer-v1.mjs';
import { createF6EngineeringDecisionFactoryV1 } from './support/slice249-f6-engineering-decision-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import { memento2IntervalStoreKeyV1 } from '../packages/strategy-skills/memento2-continuous-memory-port-v1.mjs';
const out=process.argv[2]; await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0},decisionStores=[];
let store;
try {
 const seed=JSON.parse(await fs.readFile('build/ticket-23-slice-249-vista-engineering-v1/input.json')).input;
 const request={id:'automatic-memory-delivery-v1',scope:{experimentId:'automatic-memory-engineering',route:'RMV',ownerSeat:'player1'},
 baselineBundle:seed.strategyBundle,opponentBundle:seed.opponentBundle,configuration:{mapTaskIdentity:'audited-daybreak-v4',
 cases:[{id:'no-model-memory-query',source:seed.source}],controls:seed.controls,reward:{kind:'score_delta',scale:20},
 trajectory:{kind:'decision_intervals_v1',maxActions:4},featureScales:{score:20,supply:20,livingModels:80,livingUnits:20},config:{seed:13,voidKernel:1e-9}}};
 store=open({filename:out+'/store.sqlite'});
 const factory=createF6EngineeringDecisionFactoryV1({report,decisionStores,queryMemory:false,repeatDecisions:true});
 const trainer=createSlice249MementoProductTrainerV1({store,directory:out,decisionPortFactory:factory,
 fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
 const result=await trainer.advance(request); assert.equal(result.status,'complete');
 const executionKey=request.id+':native:'+hash(request.configuration.cases[0].id);
 const execution=await store.load(executionKey),intervals=await store.load(memento2IntervalStoreKeyV1(executionKey));
 const run=await store.load('memento2-run:'+request.id);
 assert(run.feedbackSteps>0,'No explicit model query must still deliver memory and produce Native feedback.');
 assert.equal(intervals.pending.length,0); assert.equal(run.feedbackSteps,intervals.completed.filter(x=>x.status==='feedback_completed').length);
 assert(execution.result.windowComplete); report.nativeActions=execution.result.actualActions; report.feedbackSteps=run.feedbackSteps;
 report.checks.push('Real Planner -> automatic memory/VOID -> injected decision -> Native interval -> feedback, without model memory tool calls.');
 const before=report.providerInjections; const cold=await trainer.advance(request);
 assert.deepEqual(cold,result); assert.equal(report.providerInjections,before);
 report.checks.push('Completed trainer returns saved frozen policy without repeating decisions or feedback.');
 await fs.writeFile(out+'/policy.json',JSON.stringify(result.policy)); report.status='passed';
} catch(error) {report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally {for(const s of decisionStores)s.close();store?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
