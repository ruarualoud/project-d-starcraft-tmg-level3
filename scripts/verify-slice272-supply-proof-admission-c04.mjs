// Concrete admission omission: current Native contextual Supply and deployment
// capacity exist, but the new proof registry cannot express or authorize them.
// This checks protocol registration only; it does not measure Native Supply.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {rosterDecisionInvestigationErrorV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {rosterInvestigationCapabilityContractV1,rosterInvestigationCapabilityErrorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {describePregameWorkflowInputContractsV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1 as native} from '../packages/online-agent-session/spatial-query-contracts-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c04-supply-admission-'));
const report={passed:false,checks:[],realModelCalls:0,nativeExecutions:0,productionWrites:0,
  evidenceClass:'protocol_registration_with_explicit_descriptor_fixture',trainingTruth:false};
const descriptor={schema:'roster_workflow_tools_v1',operations:[{operation:'inspect'},
  {operation:'spatial',queryContracts:{contextual_supply_projection:native.contextual_supply_projection}}]};
const proposal=observation=>({disposition:'investigate',dataQuestions:[{classification:'necessary_fact'}],
  nextInvestigation:{questionNumbers:[1],decisionToEnable:'Assess this fixed scene resource premise',
    whyExistingEvidenceInsufficient:'Need the current Native value, not a guessed value',
    expectedNewObservation:'Current state verdict with its original context',stopWhen:'Return the one scoped result',
    proofContract:{version:1,obligations:[{questionNumber:1,planClaimPath:'/plan/deploymentConcept',observation,
      proofRequirement:'state_verdict',conditions:['Explicit fixed scene, no future casualties or arrivals assumed'],
      roundScope:{kind:'current_state',throughRound:null},ifSupported:'Retain this resource premise',
      ifRefuted:'Reconsider the premise without claiming future victory'}]}}});
try{
  assert(describePregameWorkflowInputContractsV1().inspect.resultSections.deploymentSupplyBySide);
  assert(native.contextual_supply_projection);
  const contract=rosterInvestigationCapabilityContractV1(descriptor);
  for(const observation of ['contextual_supply','deployment_capacity']){
    const decision=proposal(observation);
    assert.equal(rosterDecisionInvestigationErrorV1(decision,{requiredProofContractVersion:1}),null,
      'Current Native observation must be expressible: '+observation);
    assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract}),null,
      'Delivered Native tool must be registered: '+observation);
    assert.equal(contract.toolResultsAlreadyObserved,false);
    report.checks.push(observation+'_current_state_registered_without_claiming_measurement');
    const absent=rosterInvestigationCapabilityContractV1({schema:descriptor.schema,operations:[]},{sourceReadAvailable:false});
    assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract:absent})?.code,'investigation_capability_unsupported');
    decision.nextInvestigation.proofContract.obligations[0].roundScope={kind:'bounded_rounds',throughRound:2};
    assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract})?.code,'investigation_capability_unsupported');
  }
  report.checks.push('absent_tools_and_future_scope_still_not_admitted');
  report.passed=true;
}catch(error){report.error={name:error.name,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
