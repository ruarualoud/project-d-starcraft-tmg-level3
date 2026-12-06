import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgamePairedProductRuntimeV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {bindPostgameOpportunityV1,projectPostgameDecisionExposureV1,assessPostgameStrategyCoverageV1} from '../packages/strategy-skills/postgame-strategy-coverage-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/memory-evaluation-product';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0,sourceMode:'Existing four-action baseline reused with exact source/bundle/controls/horizon comparison; only candidate runs. Development pair, not independent strategy-effect evidence.'};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));let store,original;const decisionStores=[];
try{
 original=open({filename:root+'/memory-continuous-product/review.sqlite',readOnly:true});
 const request=JSON.parse(await fs.readFile(root+'/memory-continuous-product/request.json','utf8'));
 const prior=await original.load(request.id+':native:'+hash(request.configuration.cases[0].id));assert.equal(prior.status,'completed');
 const policy=JSON.parse(await fs.readFile(root+'/memory-continuous-product/frozen-policy.json','utf8'));
 const baseline=prior.input.strategyBundle,candidate=structuredClone(baseline);candidate.memento2Policy=policy;
 if(candidate.hash){delete candidate.hash;candidate.hash=hash(candidate);}
 const bundles={baseline,candidate,opponent:prior.input.opponentBundle};
 const opportunity={schemaVersion:'postgame_strategy_opportunity_v1',phases:['movement'],actionTypes:['pass'],minimumDecisions:1,requiredCandidateEvidence:{kind:'memento2_policy'}};
 store=open({filename:out+'/review.sqlite'});let artifactSaved=false;
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
  decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores,repeatDecisions:true,onPrompt:async(artifact,ctx)=>{
   if(ctx.seat==='player1'&&!artifactSaved&&artifact.nodes.find(n=>n.nodeId==='agent-stage')?.content.stage==='planning'){
    artifactSaved=true;await fs.writeFile(out+'/actual-frozen-memory-prompt.json',JSON.stringify(artifact));
   }
  }}),onBoundary:async({current})=>{report.nativeActions=current.stateRevision;await save();}});
 let crashAfterSavedCandidate=true,executorReads=0;
 function executor(){const native=createPostgameProductBranchExecutorV1({store,openBranch:factory});return {
  async readExecution(input){executorReads++;if(input.executionKey.endsWith(':baseline'))return {...structuredClone(prior.result),executionKey:input.executionKey};return native.readExecution(input);},
  async run(input){assert(input.executionKey.endsWith(':candidate'),'baseline must never rerun');const r=await native.run(input);
   if(crashAfterSavedCandidate){crashAfterSavedCandidate=false;throw Error('INJECTED_AFTER_CANDIDATE_SAVED');}return r;}
 };}
 const pairInput={id:'memory-delivery-development',source:prior.input.source,subjectSeat:prior.input.subjectSeat,bundles,controls:prior.input.controls,horizon:prior.input.horizon,criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]},purpose:'Engineering proof of frozen retrieval delivery and evaluation handoff; no strategic quality claim',split:'development',discoveryGroups:[prior.input.source.ancestryGroup],opportunity};
 // Verify every reused semantic baseline input, not just its end score.
 for(const key of ['source','controls','horizon','subjectSeat'])assert.deepEqual(pairInput[key],prior.input[key]);assert.deepEqual(baseline,prior.input.strategyBundle);assert.deepEqual(bundles.opponent,prior.input.opponentBundle);
 let pairs=createPostgamePairedProductRuntimeV1({store,executor:executor()});const created=await pairs.create(pairInput);
 assert.equal(created.opportunity.requiredCandidateEvidence.policyHash,policy.hash);assert(Object.keys(created.opportunity.requiredCandidateEvidence.caseContentHashes).length);
 await pairs.step(pairInput.id);
 await assert.rejects(pairs.step(pairInput.id),/INJECTED_AFTER_CANDIDATE_SAVED/);
 assert.equal(report.nativeActions,4);report.checks.push('Real frozen memory query -> actual Planner -> four candidate Native actions saved; matching old baseline reused; deliberate stop before pair parent commit');await save();
 for(const d of decisionStores)d.close();decisionStores.length=0;store.close();store=open({filename:out+'/review.sqlite'});
 pairs=createPostgamePairedProductRuntimeV1({store,executor:executor()});const calls=report.providerInjections,done=await pairs.step(pairInput.id);
 assert.equal(done.status,'complete');assert.equal(report.providerInjections,calls);assert.equal(done.comparison.strategyCoverage.status,'covered');assert(done.comparison.strategyCoverage.candidateExperienceDeliveryOpportunities>=1);assert.equal(done.comparison.verdict,'no_measured_advantage');
 assert.deepEqual((await original.load(request.id+':native:'+hash(request.configuration.cases[0].id))),prior);
 report.checks.push('Cold public pair consumes already-saved candidate without replay; actual case-body delivery qualifies, neutral comparison does not claim improvement');await save();
 const artifact=JSON.parse(await fs.readFile(out+'/actual-frozen-memory-prompt.json','utf8'));
 const exposure=projectPostgameDecisionExposureV1(artifact);assert(exposure.deliveredMemoryPolicies.length);
 const actual=exposure.deliveredMemoryPolicies.find(m=>m.selection==='case');assert(actual);assert.equal(actual.caseContentHash,hash(policy.cases.find(c=>c.id===actual.caseId)));
 const bound=done.opportunity,a=done.arms.baseline.result,b=done.arms.candidate.result;
 function transform(change){const copy=structuredClone(artifact);
  function visit(v){if(!v||typeof v!=='object')return;for(const [k,child] of Object.entries(v)){
   if(k==='learnedRetrieval'){change(child,v);continue;}
   if(typeof child==='string'&&(child.startsWith('{')||child.startsWith('[')))try{const parsed=JSON.parse(child);visit(parsed);v[k]=JSON.stringify(parsed);}catch{}
   else if(child&&typeof child==='object')visit(child);
  }}visit(copy);return projectPostgameDecisionExposureV1(copy);}
 function coverage(x,scope=bound){return assessPostgameStrategyCoverageV1(scope,a,{...b,decisionExposures:[x]});}
 assert.equal(coverage(exposure).status,'covered');
 for(const [name,mutate] of [['wrong-state',v=>v.stateHash='wrong'],['wrong-policy',v=>v.policyHash='wrong'],['identity-only',v=>v.case={id:v.case.id}],['wrong-seat',(v,parent)=>parent.scope.seatKey='player2'],['missing-content',v=>delete v.case]]){
  const x=transform(mutate);assert.equal(coverage(x).status,'not_covered',name);
 }
 const none=transform(v=>{v.case=null;});const noRetrieval=coverage(none);assert.equal(noRetrieval.status,'covered');assert.equal(noRetrieval.candidateExperienceDeliveryOpportunities,0);assert.equal(noRetrieval.candidateNoRetrievalOpportunities,1);
 const targeted=bindPostgameOpportunityV1({...opportunity,requiredCandidateEvidence:{kind:'memento2_policy',caseIds:[actual.caseId]}},bundles);
 assert.equal(coverage(exposure,targeted).status,'covered');assert.equal(coverage(none,targeted).status,'not_covered');
 assert.throws(()=>bindPostgameOpportunityV1({...opportunity,requiredCandidateEvidence:{kind:'memento2_policy',policyHash:'wrong'}},bundles),/MEMORY_POLICY_CHANGED/);
 report.checks.push('Actual delivered prompt fault injections: stale state, wrong seat/version, ID-only and missing body fail coverage; VOID counts only retriever use, targeted experience requires its real body');await save();
 const matrix=createPostgameEvaluationMatrixV1({store,executor:executor()});await assert.rejects(matrix.create({id:'same-source-must-not-be-independent',cases:[{id:'same-training-ancestry',source:prior.input.source}],seeds:['one'],subjectSeat:'player1',bundles,controls:prior.input.controls,horizon:prior.input.horizon,criterion:pairInput.criterion,purpose:pairInput.purpose,discoveryGroups:[prior.input.source.ancestryGroup],opportunity}),/POSTGAME_HOLDOUT_ANCESTRY_LEAK/);
 const reads=executorReads;assert.deepEqual(await pairs.step(pairInput.id),done);assert.equal(executorReads,reads);
 report.checks.push('Same training ancestry is rejected by independent matrix; completed pair cold returns without executor; matrix shared coverage/calculation unchanged and previous passed product evidence reused');
 report.status='passed';report.coverage=done.comparison.strategyCoverage;report.verdict=done.comparison.verdict;report.limitations='Development-only engineering pair with injected decisions. No real model, held-out benefit, full-game benefit or promotion proven.';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{for(const d of decisionStores)d.close();store?.close();original?.close();await save();console.log(JSON.stringify(report));}
