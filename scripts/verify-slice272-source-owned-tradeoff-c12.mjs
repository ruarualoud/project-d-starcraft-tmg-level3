// Concrete actual203 regression: correct copied rule fields coexisted with a
// false Medpack reaction / Any-excludes-Assault cost story. Synthetic choices
// below test ownership and routing, NOT strategic superiority or payment.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {resolveRosterComparisonTradeoffFactsV1,rosterComparisonOwnerTradeoffV1} from '../packages/roster-strategist/roster-comparison-owner-choice-v1.mjs';
import {ROSTER_COMPARISON_DESIGN_REQUEST_SCHEMA_V1,rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonValueReviewV1,createRosterComparisonValueReviewWorkV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {progressRosterProductComparisonV1,assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(original);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const saved=JSON.parse(await fs.readFile(base+'/request-203.json','utf8')).request;
const assignment=saved.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const contract=saved.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
const raw=JSON.parse(await fs.readFile(base+'/reply-203.json','utf8')).output.operation.request;
const out=await fs.mkdtemp(root+'/build/slice272-source-owned-tradeoff-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const proposal={...structuredClone(raw),tradeoff:{kind:'native_resource_budget',
    condition:'Synthetic local charge window; explicitly hypothetical player resource budget.',
    availableBudget:2,maximumSpend:1,
    opportunities:[{actorUnitId:'medic-1',definitionId:'ability:2f0e28f182350f575cea366f',
      assumedPhase:'assault',availabilityAssumption:'Synthetic: its actual trigger would need to occur.',
      valueIfReserved:'Synthetic alternative: preserve damage mitigation for the scorer.'}],
    priorityRationale:'Synthetic author preference for preventing engagement; not strategy evidence.'}};
  const facts=resolveRosterComparisonTradeoffFactsV1({request:proposal,source:contract.choiceSource});
  assert.equal(facts.status,'bound','new cost input must select source identities, not retype Native facts');
  assert.equal(facts.sourceOwned,true);
  assert.equal(facts.facts.find(f=>f.definitionId==='ability:2f0e28f182350f575cea366f').phase,'any');
  assert.equal(facts.resourceAllocation.opportunities[0].assumedPhase,'assault');
  assert.equal(facts.paymentCompetitionProven,false);assert.equal(facts.strategyApproved,false);
  assert.equal(rosterComparisonOwnerTradeoffV1(proposal).status,'declared');
  const schema={type:'object',properties:{request:ROSTER_COMPARISON_DESIGN_REQUEST_SCHEMA_V1},required:['request'],additionalProperties:false};
  assert.equal(validate(schema,{request:proposal}).ok,true);
  report.checks.push('source-owned facts; Any accepts Assault assumption; no fabricated eligibility, payment or strategy approval');
  const medpack=structuredClone(proposal);
  medpack.tradeoff.opportunities[0].definitionId='ability:fadea375e287f33145312e3f';
  assert.ok(resolveRosterComparisonTradeoffFactsV1({request:medpack,source:contract.choiceSource}).errors
    .some(e=>e.code==='comparison_opportunity_phase_mismatch'));
  medpack.tradeoff.opportunities[0].assumedPhase='movement';
  const mp=resolveRosterComparisonTradeoffFactsV1({request:medpack,source:contract.choiceSource});
  assert.equal(mp.status,'bound');assert.equal(mp.facts[1].activationKind,'active');
  assert.equal(mp.resourceAllocation.opportunities[0].sameDefinitionPhase,false);
  const forged=structuredClone(proposal);forged.tradeoff.opportunities[0].activationKind='reaction';
  assert.equal(validate(schema,{request:forged}).ok,false,'model cannot supply a duplicate rule-fact field');
  const unfunded=structuredClone(proposal);unfunded.tradeoff.maximumSpend=0;
  assert.ok(resolveRosterComparisonTradeoffFactsV1({request:unfunded,source:contract.choiceSource}).errors
    .some(e=>e.code==='comparison_resource_budget_inconsistent'));
  report.checks.push('wrong timing, copied fact field and impossible declared budget rejected; Movement not mislabeled reaction');
  const source={authorWorkId:assignment.workId,authorResultRef:'actual203-readonly',cycleId:contract.cycleId,
    purposeWorkId:contract.purposeWorkId,purposeResultRef:contract.purposeResultRef,request:raw};
  const draft=await readArtifact(state.draftRef);
  assert.equal((await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact})).status,'author_interface_required',
    'actual203 cannot buy another semantic review unchanged');
  const catalogue=await readArtifact(assignment.inputs.currentToolCapabilities.artifactRef);
  assert.throws(()=>createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue}),/SOURCE_OWNED/);
  const work=createRosterComparisonValueReviewWorkV1({state,draft,source:{...source,request:proposal},catalogue});
  assert.equal(work.inputs.decisionValueContext.value.rulePremises.sourceOwned,true);
  assert.ok(work.inputs.comparisonPremises.value.premises.some(p=>p.path==='/tradeoff/priorityRationale'));
  assert.ok(!work.inputs.comparisonPremises.value.premises.some(p=>p.text.includes('Medpack reaction')));
  report.checks.push('actual203 held for author-selected repair; new review sees owned terms and exact strategic rationale');
  const decision={disposition:'retain',mutation:null,strategicChanges:[],nextInvestigation:null,workflowBlocker:null,
    comparisonClosureRequest:null,comparisonDesignRequest:proposal,evidenceNumbers:proposal.evidenceNumbers};
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract:{...contract,version:5},decision}),[]);
  const noChoice=structuredClone(decision);
  for(const row of Object.values(noChoice.comparisonDesignRequest.decisionPolicy.outcomes))row.choiceEffect='prefer_current';
  assert.ok(rosterComparisonRedesignErrorsV1({contract:{...contract,version:5},decision:noChoice})
    .some(e=>e.code==='comparison_has_no_decision_effect'));
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact});
  const queued=[],run={readArtifact,requestDecision:async input=>queued.push(input),
    requestComparisonDecisionValueReview:()=>assert.fail('old cost interface must not buy another review'),
    requestStrategicComparisonDesign:()=>assert.fail('unapproved question must not commission a method')};
  const scheduled=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(queued.length,1);assert.deepEqual(scheduled.scheduled,[queued[0].id]);
  assert.ok(queued[0].inputs.sourceOwnedTradeoffRepair);
  assert.equal(queued[0].inputs.comparisonOwnerReturn.value.originalDesignStillStopped,true);
  const again=await progressRosterProductComparisonV1({run,state:{...state,work:[...state.work,
    {...queued[0],role:'roster_workflow_strategy_decision',status:'ready'}]},draft,cycle,allowDecision:true});
  assert.deepEqual(again.scheduled,[]);assert.equal(queued.length,1);
  await import('../packages/roster-strategist/roster-workflow-read-role-v1.mjs');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.checks.push('existing result-to-choice gate retained; product schedules one author repair, no duplicate/design/reviewer; full role schema loads; original workflow unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
