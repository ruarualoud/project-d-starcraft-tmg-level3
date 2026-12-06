// Actual B: source computed Core/vespene totals but discarded them on rejection.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createOfficialArmyBuilderQueryPortV1,verifyArmyBuilderRejectionReceiptV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {projectRosterInvestigationContinuationV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
const [root,fixtureRoot]=process.argv.slice(2),bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.find(w=>w.status==='needs_repair'&&w.operationState?.correction?.errors?.some(e=>e.code==='repeated_answered_candidate_query'));
assert.ok(work,'Actual B repeated candidate stop required');
const request=await load(work.operationState.calls.at(-1).requestRef);
const deliveryOnly=process.argv.includes('--delivery-only');
const source=deliveryOnly?null:await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:fixtureRoot});
const port=source?createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:source.dataset})}):null;
const current=structuredClone(state),memory=new Map(),observations=[],checks=[];let audits=0;
const readArtifact=async ref=>memory.has(ref)?memory.get(ref):load(ref);
const evaluateCandidate=candidate=>{audits++;return port.evaluateRosterCandidate(candidate);};
const publishEvidence=async e=>{const ref='offline-diagnostic-'+memory.size;memory.set(ref,e.value);current.evidence.push({...e,artifactRef:ref});};
try{
  if(deliveryOnly){
    const {refreshRosterBuilderConstraintDiagnosticsV1}=await import('../packages/roster-strategist/roster-builder-constraint-diagnostics-v1.mjs');
    const actualNode=request.promptNodes.find(n=>n.kind==='investigation_continuation_contract');
    assert.ok(actualNode?.answeredCandidateQueries?.length);
    const supplied=structuredClone(actualNode);
    supplied.answeredCandidateQueries[0].audit.constraintDiagnostics={version:1};
    const delivered={...request,promptNodes:request.promptNodes.map(n=>n===actualNode?supplied:n)};
    assert.equal(await refreshRosterBuilderConstraintDiagnosticsV1({state:current,workId:work.id,request:delivered,readArtifact,
      evaluateCandidate:()=>{throw Error('No Native audit allowed for delivered feedback');},
      publishEvidence:()=>{throw Error('No publication allowed for delivered feedback');}}),null);
    checks.push({name:'delivered_native_feedback_cannot_renew_recovery',pass:true});
  }else{
  const tool=state.work.findLast(w=>w.role==='roster_workflow_tool'&&w.status==='evidence_ready'&&w.inputs?.request?.value?.operation==='builder_audit');
  const saved=await load(tool.resultRef),candidate=saved.value.request.candidateInput;
  const actual=evaluateCandidate(candidate),d=actual.constraintDiagnostics;
  assert.equal(actual.status,saved.value.receipt.status);assert.equal(actual.rulesErrorCode,saved.value.receipt.rulesErrorCode);
  assert.ok(d,'Native rejection must contain already-computed constraint diagnostics');
  assert.equal(d.constraintKind,'army_slot_capacity');assert.equal(d.completeArmyLegalityValidated,false);
  assert.equal(d.usedArmySlots.Core,d.unitRows.filter(u=>u.armySlotType==='Core').reduce((n,u)=>n+u.occupiedArmySlots,0));
  assert.equal(d.availableArmySlots.Core,d.initialArmySlots.Core+d.tacticalCardRows.reduce((n,c)=>n+c.armySlotsAdded.Core,0));
  assert.ok(d.usedArmySlots.Core>d.availableArmySlots.Core);
  assert.equal(d.unitRows.find(u=>/marauder/i.test(u.unitName)).armySlotType,'Core');
  assert.equal(verifyArmyBuilderRejectionReceiptV1(actual),true);
  observations.push({code:actual.rulesErrorCode,used:d.usedArmySlots,available:d.availableArmySlots});
  const gas=await load(state.events.find(e=>e.sequence===957).resultRef),gasResult=evaluateCandidate(gas.value.request.candidateInput),g=gasResult.constraintDiagnostics;
  assert.equal(gasResult.rulesErrorCode,gas.value.receipt.rulesErrorCode);assert.equal(g.constraintKind,'vespene_budget');
  assert.equal(g.vespeneSpent,g.tacticalCardRows.reduce((n,c)=>n+c.vespeneGasCost,0));
  assert.ok(g.vespeneSpent*g.vespeneLimit.denominator>g.vespeneLimit.numerator);
  assert.equal(verifyArmyBuilderRejectionReceiptV1(gasResult),true);observations.push({code:gasResult.rulesErrorCode,spent:g.vespeneSpent,limit:g.vespeneLimit});
  const {refreshRosterBuilderConstraintDiagnosticsV1}=await import('../packages/roster-strategist/roster-builder-constraint-diagnostics-v1.mjs');
  const recovery=await refreshRosterBuilderConstraintDiagnosticsV1({state:current,workId:work.id,request,readArtifact,evaluateCandidate,publishEvidence});
  assert.equal(recovery?.repairKind,'builder_constraint_diagnostics');assert.ok(recovery.publishedEvidenceIds.length);
  const continuation=await projectRosterInvestigationContinuationV1({state:current,workId:work.id,readArtifact});
  const refreshed=continuation.answeredCandidateQueries.find(q=>q.audit.evidenceId==='tool:'+tool.id).audit;
  assert.deepEqual(refreshed.constraintDiagnostics,d);assert.ok(refreshed.diagnosticSource.artifactRef);
  const before=audits;
  const delivered={...request,promptNodes:[...request.promptNodes.filter(n=>n.kind!=='investigation_continuation_contract'),
    {kind:'investigation_continuation_contract',...continuation}]};
  assert.equal(await refreshRosterBuilderConstraintDiagnosticsV1({state:current,workId:work.id,request:delivered,readArtifact,evaluateCandidate,publishEvidence}),null);
  assert.equal(audits,before,'No audit/recovery renewal once source feedback was delivered');
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'actual_slot_and_gas_failures_keep_verdict_and_reach_author_with_exact_native_totals',pass:true});
  }
}catch(e){checks.push({name:deliveryOnly?'delivered_native_feedback_cannot_renew_recovery':'actual_slot_and_gas_failures_keep_verdict_and_reach_author_with_exact_native_totals',pass:false,message:e.message,code:e.code});}
const out=await fs.mkdtemp(path.resolve('build/slice272-builder-diagnostics-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,observations,nativeAudits:audits,providerCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
