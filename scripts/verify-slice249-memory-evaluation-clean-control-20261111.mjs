import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgamePairedProductRuntimeV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/memory-evaluation-clean-control';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],nativeActions:0,providerInjections:0,realModelCalls:0,scope:'Engineering development comparison only. Fresh non-learning baseline; already-completed frozen candidate reused. No training baseline reused.'};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));let store,old;const decisionStores=[];
try{
 old=open({filename:root+'/memory-evaluation-product/review.sqlite',readOnly:true});
 const prior=await old.load('memory-delivery-development'),candidate=await old.load('memory-delivery-development:candidate');
 assert.equal(prior.status,'complete');assert.equal(candidate.status,'completed');
 const expected={source:prior.source,subjectSeat:prior.subjectSeat,strategyBundle:prior.bundles.candidate,opponentBundle:prior.bundles.opponent,controls:prior.controls,horizon:prior.horizon,trainingTruth:false};
 for(const [k,v]of Object.entries(expected))assert.deepEqual(candidate.input[k],v,k);
 const originalCandidateHash=hash(candidate);
 store=open({filename:out+'/review.sqlite'});
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 // Both arms use the ordinary frozen-evaluation factory; no memoryTrainingFactory.
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
 decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores,repeatDecisions:true}),
 onBoundary:async({current})=>{report.nativeActions=current.stateRevision;await save();}});
 function executor(){const native=createPostgameProductBranchExecutorV1({store,openBranch:factory});return {
 readExecution:async input=>input.executionKey.endsWith(':candidate')?{...structuredClone(candidate.result),executionKey:input.executionKey}:native.readExecution(input),
 run:async input=>{assert(input.executionKey.endsWith(':baseline'),'saved candidate must not rerun');return native.run(input);}
 };}
 let pairs=createPostgamePairedProductRuntimeV1({store,executor:executor()});
 const id='memory-delivery-clean-development';
 await pairs.create({id,source:prior.source,subjectSeat:prior.subjectSeat,bundles:prior.bundles,controls:prior.controls,horizon:prior.horizon,criterion:prior.criterion,purpose:'Clean non-learning baseline versus frozen retrieval; engineering only',split:'development',discoveryGroups:prior.discoveryGroups,opportunity:prior.opportunity});
 await pairs.step(id);assert.equal(report.nativeActions,4);
 const before=report.providerInjections,done=await pairs.step(id);assert.equal(report.providerInjections,before);assert.equal(done.status,'complete');
 assert.equal(done.comparison.strategyCoverage.status,'covered');assert(done.comparison.strategyCoverage.candidateExperienceDeliveryOpportunities>=1);
 assert.equal(done.comparison.verdict,'no_measured_advantage');
 assert(!done.arms.baseline.result.decisionExposures.some(x=>x.deliveredMemoryPolicies?.length));
 assert.equal(hash(await old.load('memory-delivery-development:candidate')),originalCandidateHash);
 report.checks.push('Fresh non-learning baseline -> four Native actions -> saved frozen candidate -> outer pair comparison; full source/random/context/control agreement, actual memory body delivery, no advantage');await save();
 for(const d of decisionStores)d.close();decisionStores.length=0;store.close();store=open({filename:out+'/review.sqlite'});
 pairs=createPostgamePairedProductRuntimeV1({store,executor:{run(){throw Error('REPLAY_FORBIDDEN');},readExecution(){throw Error('REREAD_FORBIDDEN');}}});
 assert.deepEqual(await pairs.step(id),done);
 report.checks.push('Completed clean comparison cold-read without provider, executor or Native replay; source candidate unchanged');
 report.status='passed';report.coverage=done.comparison.strategyCoverage;report.verdict=done.comparison.verdict;report.candidateSource={executionKey:candidate.reviewId,trajectoryRef:candidate.result.trajectoryRef,recordHash:originalCandidateHash};
 report.limitations='Injected decisions; training ancestry reused only as development. Not an independent held-out effect evaluation, no promotion or real-model strategy improvement.';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{for(const d of decisionStores)d.close();store?.close();old?.close();await save();console.log(JSON.stringify(report));}
