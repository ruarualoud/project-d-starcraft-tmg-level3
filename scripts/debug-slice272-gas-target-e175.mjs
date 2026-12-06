// Actual r31 regression: full minerals + 110/200 gas must not finish editable construction.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as readiness from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {rosterStrategyProgressContractV1,rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=root+'build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const bytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(bytes);
const read=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const draft=await read(state.draftRef),verdict=await read(draft.builderVerdictRef);
const out=await fs.mkdtemp(root+'build/slice272-gas-target-e175-'),report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 assert.equal(verdict.summary.mineralSpent,2000);assert.equal(verdict.summary.vespeneSpent,110);
 const ready=readiness.assessRosterWorkflowReadinessV1({draft,verdict,state:{...state,work:[]}});
 const gas=ready.mechanicalBlockers.find(b=>b.code==='requested_vespene_target_unmet');
 assert(gas,'actual editable r31 has 90 unused gas but no mandatory construction deficit');
 assert.deepEqual([gas.detail.requested,gas.detail.actual,gas.detail.shortfall],[200,110,90]);
 assert.equal(ready.mechanicalFacts.resourceAllocation.vespene.targetRequired,true);
 assert.equal(ready.mechanicalFacts.resourceAllocation.vespene.targetMet,false);
 assert.equal(ready.mechanicalReady,false);
 assert.deepEqual(readiness.createRosterWorkflowReviewAssignmentsV1({state,readiness:ready}),[]);
 const assignment={role:'roster_workflow_strategy_decision',inputs:{wholeDraft:{value:{...draft,rosterEditAuthority:'agent_may_reselect_after_evidence'}},requirements:{value:ready},completionObligations:{value:{stage:'construct_army_and_plan',...ready}}}};
 const author=readiness.rosterWorkflowPlanAuthoringContractV1(assignment);
 assert(author.actions.some(a=>a.ownerAction==='complete_requested_roster_and_plan'&&a.resourceTargets?.some(t=>t.resource==='vespene'&&t.shortfall===90)));
 const progress=rosterStrategyProgressContractV1(assignment);
 assert(progress.constructionRequirement?.gasExhaustionRequired);
 const errors=rosterStrategyProgressErrorsV1({contract:progress,decision:{disposition:'retain',mutation:null,dataQuestions:[],nextInvestigation:null,workflowBlocker:null}});
 assert(errors.some(e=>e.code==='construction_required_work_has_no_next_step'));
 for(const role of ['roster_workflow_strategy_decision','roster_workflow_local_teach']){
  const contract=readiness.rosterWorkflowResourceChoiceContractV1({...assignment,role});
  assert.equal(contract.resourceFacts.vespene.targetRequired,true);assert.equal(contract.forceResourceExhaustion,true);
 }
 report.checks.push('actual r31 gas deficit reaches author, Teach, construction continuation and final mechanical gate');
 const fixed={...draft,mode:'fixed'},fixedReady=readiness.assessRosterWorkflowReadinessV1({draft:fixed,verdict,state:{...state,work:[]}});
 assert(!fixedReady.mechanicalBlockers.some(b=>b.code==='requested_vespene_target_unmet'));
 assert.equal(fixedReady.mechanicalFacts.resourceAllocation.vespene.targetRequired,false);
 const fixedContract=readiness.rosterWorkflowPlanAuthoringContractV1({...assignment,inputs:{...assignment.inputs,wholeDraft:{value:{...fixed,rosterEditAuthority:'preset_immutable'}},requirements:{value:fixedReady}}});
 assert(!fixedContract?.actions.some(a=>a.ownerAction==='complete_requested_roster_and_plan'));
 const missing=structuredClone(verdict);delete missing.audit.armyResourceBudgetResult;
 assert(readiness.assessRosterWorkflowReadinessV1({draft,verdict:missing,state:{...state,work:[]}}).mechanicalBlockers.some(b=>b.code==='resource_target_facts_missing'));
 const full=structuredClone(verdict);full.audit.armyResourceBudgetResult.vespeneSpent=200;full.audit.armyResourceBudgetResult.vespeneUnspent={numerator:0,denominator:10};full.summary.vespeneSpent=200;
 const fullReady=readiness.assessRosterWorkflowReadinessV1({draft,verdict:full,state:{...state,work:[]}});
 assert(!fullReady.mechanicalBlockers.some(b=>b.code==='requested_vespene_target_unmet'));
 assert.equal(fullReady.mechanicalFacts.resourceAllocation.vespene.targetMet,true);
 report.checks.push('injected boundary cases: fixed army unchanged, missing budget stays missing, exact full amount closes only this deficit (not a real audited full roster)');
 assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
