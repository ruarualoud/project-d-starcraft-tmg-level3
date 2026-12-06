// Concrete missing registrations for the newly exposed product operation:
// its proof offer and the existing intended-participant configuration guard.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterInvestigationCapabilityContractV1,rosterInvestigationCapabilityErrorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {rosterDecisionInvestigationErrorV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {needsRosterParticipantConfigurationV1,checkRosterParticipantConfigurationV1} from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c04-registration-'));
const report={passed:false,checks:[],providerCalls:0,nativeExecutions:0,productionWrites:0};
try{
  const descriptor=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c04-native-product-Nbn4PP/06-product-tools.json'),'utf8'));
  const decision={disposition:'investigate',dataQuestions:[{classification:'necessary_fact'}],nextInvestigation:{
    questionNumbers:[1],decisionToEnable:'Decide whether to use this current action to contest marker 1',
    whyExistingEvidenceInsufficient:'Need a complete legal candidate and that same candidate control',
    expectedNewObservation:'Current action witness only',stopWhen:'One bounded candidate query',
    proofContract:{version:1,obligations:[{questionNumber:1,planClaimPath:'/plan/deploymentConcept',
      observation:'current_action_arrival',proofRequirement:'conditional_witness',conditions:['Named current action, same army/map, unchanged other units'],
      roundScope:{kind:'current_state',throughRound:null},ifSupported:'Consider the conditional route',ifRefuted:'Reconsider this premise; an incomplete search is not refutation'}]}}};
  assert.equal(rosterDecisionInvestigationErrorV1(decision,{requiredProofContractVersion:1}),null,
    'A current-action arrival must have an honest expressible proof kind');
  const contract=rosterInvestigationCapabilityContractV1(descriptor);
  assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract}),null);
  report.checks.push('actual_product_descriptor_admits_only_the_implemented_current_action_witness');
  decision.nextInvestigation.proofContract.obligations[0].observation='earliest_arrival';
  decision.nextInvestigation.proofContract.obligations[0].proofRequirement='optimality_proof';
  decision.nextInvestigation.proofContract.obligations[0].roundScope={kind:'bounded_rounds',throughRound:2};
  assert.equal(rosterInvestigationCapabilityErrorV1({decision,contract})?.code,'investigation_capability_unsupported');
  const selected={unitInstanceId:'goliath-1',recordKey:'army_units:goliath',compositionKind:'small',upgrades:[]};
  const scope={participantUnitIds:['goliath-1'],participantConfigurations:[selected]};
  assert.equal(needsRosterParticipantConfigurationV1({scope,operation:'bounded_arrival_control'}),true);
  assert.throws(()=>checkRosterParticipantConfigurationV1({scope,operation:'bounded_arrival_control',
    candidateInput:{units:[{...selected,compositionKind:'large'}]}}),{code:'ROSTER_EXPERIMENT_PARTICIPANT_CONFIGURATION_MISMATCH'});
  assert.equal(checkRosterParticipantConfigurationV1({scope,operation:'bounded_arrival_control',candidateInput:{units:[selected]}}).status,'matched');
  report.checks.push('declared_arm_mismatch_rejected_before_query_and_matching_arm_accepted');
  report.passed=true;
}catch(error){report.error={name:error.name,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
