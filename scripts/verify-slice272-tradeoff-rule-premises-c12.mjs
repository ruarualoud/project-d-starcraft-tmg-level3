// Reproduce actual192's green review without source-checked cost premises.
// Synthetic assertions below test transport, not a model or strategic success.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(original);
const saved=JSON.parse(await fs.readFile(base+'/result-192.json','utf8'));
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.resultRef===saved.designResultRef);
const preflight=state.work.find(w=>w.resultRef===saved.reviewResultRef);
const out=await fs.mkdtemp(root+'/build/slice272-tradeoff-rule-premises-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const assessment=await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact});
  report.actual192Admission=assessment.status;
  assert.equal(assessment.status,'owner_rule_premises_required',
    'actual192 must not authorize an experiment from unchecked prose cost premises');
  report.checks.push('actual192 green label cannot authorize an unbound resource premise');
  const {projectRosterComparisonChoiceSourceV1,resolveRosterComparisonTradeoffFactsV1}=await import('../packages/roster-strategist/roster-comparison-owner-choice-v1.mjs');
  const request=JSON.parse(await fs.readFile(base+'/request-186.json','utf8')).request;
  const catalogue=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentToolCapabilities.value;
  const source=projectRosterComparisonChoiceSourceV1(catalogue);
  const owner=structuredClone(work.inputs.redesignContract.value.source.request);
  const def=name=>source.definitions.find(d=>d.abilityName===name&&d.unitIds.includes(name==='Concussive Shells'?'marauder-1':'medic-1'));
  const premise=d=>({actorUnitId:d.unitIds[0],definitionId:d.definitionId,activationKind:d.activationKind,
    phase:d.phase,resourceType:d.activationResource,resourceCost:d.activationCost});
  owner.tradeoff.rulePremises=[premise(def('Concussive Shells')),premise(def('Medpack')),premise(def('Life Support'))];
  let bound=resolveRosterComparisonTradeoffFactsV1({request:owner,source});
  assert.equal(bound.status,'bound');assert.equal(bound.paymentCompetitionProven,false);
  assert.equal(bound.currentActionEligibilityProven,false);assert.equal(bound.strategyApproved,false);
  assert.equal(bound.facts.find(f=>f.abilityName==='Medpack').phase,'movement');
  const incorrect=structuredClone(owner);incorrect.tradeoff.rulePremises[1].activationKind='reaction';
  bound=resolveRosterComparisonTradeoffFactsV1({request:incorrect,source});
  assert.equal(bound.status,'unresolved');
  assert.ok(bound.errors.some(e=>e.code==='comparison_rule_premise_mismatch'&&e.actual.activationKind==='active'));
  report.checks.push('actual cited Medpack rule contradicts injected reaction assertion; no automatic rewrite');
  const noPrimary=structuredClone(owner);noPrimary.tradeoff.rulePremises=noPrimary.tradeoff.rulePremises.slice(1);
  assert.equal(resolveRosterComparisonTradeoffFactsV1({request:noPrimary,source}).status,'unresolved');
  const wrongActor=structuredClone(owner);wrongActor.tradeoff.rulePremises[1].actorUnitId='marauder-1';
  assert.equal(resolveRosterComparisonTradeoffFactsV1({request:wrongActor,source}).status,'unresolved');
  const free=structuredClone(owner);free.tradeoff.rulePremises[0].resourceCost=0;
  assert.equal(resolveRosterComparisonTradeoffFactsV1({request:free,source}).status,'unresolved');
  report.checks.push('wrong actor, fabricated free activation and omitted selected ability rejected');
  const {rosterComparisonRedesignContractV1,rosterComparisonRedesignErrorsV1}=await import('../packages/roster-strategist/roster-comparison-redesign-v1.mjs');
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const newContract=rosterComparisonRedesignContractV1(assignment);
  assert.equal(newContract.version,4);assert.equal(newContract.requireRulePremises,true);
  const response=JSON.parse(await fs.readFile(base+'/reply-186.json','utf8')).output;
  const decision=structuredClone(response.decision??response.decisions[0]);decision.comparisonDesignRequest=owner;
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract:newContract,decision}),[]);
  decision.comparisonDesignRequest=incorrect;
  assert.ok(rosterComparisonRedesignErrorsV1({contract:newContract,decision}).some(e=>e.code==='comparison_rule_premise_mismatch'));
  report.checks.push('new real role contract accepts source-matched assertions and routes mismatches to correction');
  const {rosterComparisonOwnerReturnV1}=await import('../packages/roster-strategist/roster-comparison-grounding-v1.mjs');
  const returned=await rosterComparisonOwnerReturnV1({state,cycle:saved.cycle,readArtifact});
  assert.equal(returned.reason,'strategic_owner_rule_premises_unbound');
  assert.equal(returned.originalDesignStillStopped,true);assert.equal(returned.designRetryGranted,false);
  assert.equal(returned.hostChoosesStrategy,false);
  report.checks.push('same product routes even old green to its strategic owner, not another free-form review');
  const {progressRosterProductComparisonV1}=await import('../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs');
  const scheduled=[];
  await progressRosterProductComparisonV1({run:{readArtifact,requestDecision:async input=>scheduled.push(input)},
    state,cycle:saved.cycle,draft:await readArtifact(state.draftRef),allowDecision:true});
  assert.deepEqual(scheduled.map(x=>x.id),[returned.id]);
  report.checks.push('coordinator dispatches the actual source-premise owner handoff exactly once');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
