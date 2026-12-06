// B1583 had total-only candidate history and mixed capacity with remaining
// capacity. Verify exact per-candidate selection/cost delivery, not its strategy.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {projectRosterInvestigationContinuationV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const event=state.events.find(e=>e.sequence===1583),work=state.work.find(w=>w.id===event.workId),checks=[];
try{
  const continuation=await projectRosterInvestigationContinuationV1({state,workId:work.id,readArtifact});
  const row=continuation.answeredCandidateQueries.find(q=>q.audit.evidenceNumber===373);
  assert.ok(row,'Actual legal 1450 candidate must be in this author lineage');
  const source=await readArtifact(row.audit.artifactRef),facts=row.audit.candidateFacts;
  assert.ok(facts,'Candidate history must include its exact selection and source-owned costs');
  assert.deepEqual(facts.candidateInput,source.request.candidateInput);
  const budget=source.receipt.audit.armyResourceBudgetResult;
  assert.equal(facts.budget.mineralSpent,1450);assert.equal(facts.budget.mineralUnspent,550);
  assert.equal(facts.units.length,budget.unitRows.length);
  for(const unit of facts.units){
    const original=budget.unitRows.find(u=>u.unitInstanceId===unit.unitInstanceId);
    assert.equal(unit.baseMineralCost,original.mineralCost);
    assert.deepEqual(unit.upgrades.map(u=>[u.upgradeName,u.mineralCost]),budget.upgradeRows.filter(u=>u.unitInstanceId===unit.unitInstanceId).map(u=>[u.upgradeName,u.mineralCost]));
  }
  assert.equal(facts.slots,null,'Old positive receipt has no slot body: do not guess totals from another candidate');
  assert.equal(facts.source.evidenceNumber,373);
  assert.deepEqual(facts.legalAlternativesQuery,{operation:'builder_branches',baseEvidenceNumber:373,unitsToUpsert:[],unitIdsToRemove:[],tacticalCardEdits:{add:[],remove:[]}});
  assert.equal(facts.strategyApproved,false);assert.equal(facts.autoSelected,false);
  const rejected=continuation.answeredCandidateQueries.find(q=>q.audit.constraintDiagnostics?.constraintKind==='army_slot_capacity');
  assert.ok(rejected);assert.deepEqual(rejected.audit.candidateFacts.slots.used,rejected.audit.constraintDiagnostics.usedArmySlots);
  assert.deepEqual(rejected.audit.candidateFacts.slots.capacity,rejected.audit.constraintDiagnostics.availableArmySlots);
  assert.equal(rejected.audit.candidateFacts.legalAlternativesQuery,null);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'same_candidate_native_costs_and_slots_reach_author_no_cross_candidate_guess_or_auto_selection',pass:true});
}catch(e){checks.push({name:'same_candidate_native_costs_and_slots_reach_author_no_cross_candidate_guess_or_auto_selection',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-candidate-facts-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
