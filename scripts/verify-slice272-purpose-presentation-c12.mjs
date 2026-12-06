// Actual r12 regressed by retaining conflicting second descriptions. Verify
// one authored definition and derived views; no invented strategy/evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {rosterComparisonPurposeFromProposalV1,ROSTER_COMPARISON_PURPOSE_SCHEMA_V1,rosterComparisonDecisionContractV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {projectRosterComparisonInterventionsV1} from '../packages/roster-strategist/roster-comparison-intervention-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before),artifact=r=>read(dir+'/artifacts/'+r+'.json');
const work=state.work.find(w=>w.id.endsWith(':purpose:v12')),original=await artifact(work.resultRef);
const old=original.value.proposals[0].comparisonPurpose;
const out=await fs.mkdtemp(root+'/build/slice272-purpose-presentation-c12-');
const report={status:'running',sourceDesign:work.resultRef,checks:[],providerCalls:0,nativeActions:0,productionWrites:0};
try{
  const verdict=await assessRosterComparisonDesignSubmissionV1({state,work,purpose:old,readArtifact:artifact});
  report.originalAdmission=verdict.status;
  assert.equal(verdict.status,'decision_contract_invalid','Actual r12 independently authored decision summaries must not authorize a new execution');
  assert.ok(verdict.decisionErrors.some(e=>e.code==='comparison_single_representation_required'));
  report.checks.push('actual r12 historical narrative cannot authorize current execution; original remains unchanged');
  const saved=JSON.parse(zlib.gunzipSync(await fs.readFile(root+'/build/slice272-product-generation-v645-UqljZ4/workspace/laboratory-sources/d5019f47cf22db0e1549c0a1eab84a6da2d45af5f788dadd787f3ee8d4a86839.json.gz')));
  const native=saved.authority.state,reference=projectRosterComparisonInterventionsV1({state:native,sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules});
  const raptor=reference.unitFacts.find(u=>u.unitId==='player2-raptor');
  assert.equal(raptor.currentModels,18);assert.equal(raptor.currentSupply,2);
  assert.equal(raptor.speedProfile.printedValue,'5/9');assert.equal(raptor.speedProfile.multiModelInches,5);assert.equal(raptor.speedProfile.singleModelInches,9);
  const actual=saved.authority.state.officialArmyResourceBudgetDataBundle.factionArmyEligibilityDataBundle.unitDataBundle.unitProfiles.find(u=>u.recordKey==='army_units:raptor__zergling_');
  assert.deepEqual(raptor.speedProfile,actual.speed);assert.equal(raptor.profileHash,actual.profileHash);
  assert.equal(raptor.currentActionEligibilityProven,false);
  report.checks.push('Native parsed profile and actual 18-model / Supply2 state are projected without recomputing speed or legal activation');
  const authored={version:2,decisionTest:structuredClone(old.decisionTest),
    participantConfigurationsByArm:structuredClone(old.participantConfigurationsByArm),
    mechanismSteps:['Injected interface fixture: actual Native charge declaration, reaction and resolution; not a new model strategy.'],
    invalidIf:structuredClone(old.invalidIf)};
  assert.equal(validate(ROSTER_COMPARISON_PURPOSE_SCHEMA_V1,authored).ok,true);
  for(const field of ['decisionQuestion','currentChoice','alternative','experimentPurpose','expectedBenefit','measurements','observationEndpoint','meaningfulDifference','decisionIfSupported','decisionIfRefuted']){
    assert.equal(validate(ROSTER_COMPARISON_PURPOSE_SCHEMA_V1,{...authored,[field]:old[field]}).ok,false,field);
  }
  const projected=rosterComparisonPurposeFromProposalV1({value:{proposals:[{comparisonPurpose:authored}]}});
  assert.equal(projected.version,2);assert.equal(projected.presentationSource,'host_derived_from_authored_decision_test_v1');
  assert.match(projected.expectedBenefit,/lower/);assert.match(projected.decisionIfSupported,/prefer alternative/);
  assert.match(projected.decisionIfRefuted,/prefer current/);
  assert.deepEqual(projected.measurements,authored.decisionTest.measurements.map(m=>`${m.id}: ${m.observable} [${m.unit}] — ${m.endpoint}`));
  assert.equal(projected.observationEndpoint,authored.decisionTest.measurements.find(m=>m.id===authored.decisionTest.comparisonRule.measurementId).endpoint);
  assert.equal(projected.decisionTest.decisionUse.opportunityCost,old.decisionTest.decisionUse.opportunityCost);
  assert.equal(rosterComparisonPurposeFromProposalV1({value:{proposals:[{comparisonPurpose:{...authored,decisionIfSupported:'override'}}]}}),null);
  assert.deepEqual(rosterComparisonPurposeFromProposalV1(original),old,'Historical raw descriptions must not be rewritten into an accepted new proposal');
  const freshWork=structuredClone(work),catalogue=freshWork.operationState.comparisonCapabilityContext.catalogue;
  catalogue.nativeInterventions=reference;catalogue.purposeContractVersion=2;
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work:freshWork,purpose:authored,readArtifact:artifact})).status,'matched');
  const contract=rosterComparisonDecisionContractV1({purpose:projected,designResultRef:'injected-not-production',catalogue});
  assert.equal(contract.decisionQuestion,projected.decisionQuestion);
  assert.equal(contract.executionQuestion.decisionIntent.rule.direction,'lower');
  assert.equal(contract.executionQuestion.intervention.sourceDefinition.resourceCost,1);
  report.checks.push('author schema has one decision definition; method/review views derive metrics, endpoint and consequences from it');
  report.checks.push('old raw design remains readable, attempts to override derived fields rejected, no owner opportunity-cost choice silently changed');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
