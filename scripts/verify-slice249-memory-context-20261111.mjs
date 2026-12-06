import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createMemento2LearningRuntimeV1} from '../packages/strategy-skills/memento2-learning-runtime-v1.mjs';
import {createMemento2PlannerMemoryPortV1} from '../packages/strategy-skills/memento2-planner-memory-port-v1.mjs';
import {memento2IntervalStoreKeyV1} from '../packages/strategy-skills/memento2-continuous-memory-port-v1.mjs';
import {compactQueryReceiptForPrompt} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const root=process.argv[2],out=root+'/memory-context';await fs.mkdir(out,{recursive:true});
const original=open({filename:root+'/memory-continuous-product/review.sqlite',readOnly:true}),store=open({filename:out+'/review.sqlite'});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,scope:'Only new case context retention and unchanged prompt projection; original four-action product acceptance is reused, not rerun.'};
try{
 const request=JSON.parse(await fs.readFile(root+'/memory-continuous-product/request.json','utf8'));
 const old=await original.load('memento2-run:'+request.id),executionKey=request.id+':native:'+hash(request.configuration.cases[0].id);
 const intervals=await original.load(memento2IntervalStoreKeyV1(executionKey));const [oldQuery,native]=Object.entries(intervals.outcomes)[0];
 const before=intervals.observations[native.beforeStateHash].observation;
 const source={readObservation:async ref=>ref.boundary==='before'?before:native.afterObservation,readOutcome:async()=>native};
 const runtime=createMemento2LearningRuntimeV1({store,sourcePort:source}),id='context-retention-engineering';
 await runtime.start({id,scope:old.scope,environmentHash:old.environmentHash,featureContract:old.featureContract,cases:[],config:{...old.config,voidKernel:1e-100},reward:old.reward});
 await runtime.retrieve({id,queryId:'first',observationRef:{boundary:'before'}});
 await runtime.delivered({id,queryId:'first',stateHash:before.stateHash,consumerRef:'injected-engineering-delivery-not-new-model-evidence'});
 await runtime.feedback({id,queryId:'first',executionRef:{originalExecution:executionKey,originalQuery:oldQuery}});
 const run=await runtime.read(id),context=run.cases[0].observation.spatialContext;
 assert.deepEqual(context.before,before.spatialFacts);assert.deepEqual(context.after,native.afterObservation.spatialFacts);assert.deepEqual(context.beforeMetrics,before.metrics);assert.deepEqual(context.afterMetrics,native.afterObservation.metrics);
 report.checks.push('Actual saved Native interval → learning feedback → case retains exact before/after spatial conditions and metrics');
 const scope={roomId:'context-consumer-engineering',seatKey:old.scope.ownerSeat,matchBindingHash:'scope'};
 const controller=createMemento2PlannerMemoryPortV1({runtime,id,queryId:'next',scope,stateHash:native.afterObservation.stateHash,observationRef:{boundary:'after'},base:{query:async()=>({scope,records:[]})}});
 const result=await controller.query({scope,query:{text:'conditional experience'}});
 assert.deepEqual(result.conditionalExperiences.modelContext.case.observation.spatialContext,context);
 const projected=compactQueryReceiptForPrompt({queryKind:'memory.query',result});assert.deepEqual(projected.result.conditionalExperiences.modelContext.case.observation.spatialContext,context);
 assert.equal(projected.result.conditionalExperiences.currentMatchHistory,false);assert.equal(projected.result.conditionalExperiences.rulesAuthority,false);
 await fs.writeFile(out+'/delivered-query.json',JSON.stringify(projected));
 report.checks.push('Next ordinary memory query and existing online prompt projection retain conditions; research memory stays separate from match history and rules');
 const reread=await store.load('memento2-run:'+id);assert.deepEqual(reread.cases,run.cases);report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{original.close();store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
