// Concrete E109 gap: the product cannot express a shared, bounded four-unit
// route/control experiment. No Provider or original workflow mutation.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {describePregameWorkflowInputContractsV1,PREGAME_LAB_RECEIPT_METHODS_V1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const out=await fs.mkdtemp(root+'build/slice272-joint-temporal-e109-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
try{
  const contracts=describePregameWorkflowInputContractsV1();
  assert.ok(contracts.bounded_joint_temporal,'Product input catalogue must expose the authorized joint experiment');
  assert.ok(PREGAME_LAB_RECEIPT_METHODS_V1.includes('queryJointTemporal'));
  const joint=await import('../packages/roster-strategist/pregame-joint-temporal-v1.mjs');
  const args={seatKey:'player1',participants:[{unitId:'marine-1',markerId:'marker-1'},{unitId:'marine-2',markerId:'marker-3'}],
    actionSchedule:[],throughRound:2,maximumStates:40,maximumActionsPerPath:30,phaseFirstActorSideKey:'player1',
    opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',evaluation:{kind:'native_control_checkpoint',round:2}};
  joint.assertJointTemporalInputV1(args,{allowWorkflowReferences:true});
  for(const bad of [{...args,throughRound:3},{...args,participants:[args.participants[0],args.participants[0]]},
    {...args,evaluation:{kind:'future_vp',round:2}},{...args,actionSchedule:[{round:1,phase:'assault',unitId:'marine-1',actionType:'ranged_attack'}]}])
    assert.throws(()=>joint.assertJointTemporalInputV1(bad),/PREGAME_JOINT_TEMPORAL_INPUT_INVALID/);
  report.checks.push('source contract rejects extended rounds, duplicate units, VP and combat');
  const scope={kind:'route_feasibility',decisionQuestion:'Joint control in R2?',decisionImpact:'Conditional feasibility only',
    participantUnitIds:args.participants.map(p=>p.unitId),participantConfigurations:[],scenarioDescription:'Engineering contract fixture; no Native evidence fabricated',
    stopPredicate:'R2 native control checkpoint or finite bound',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
  const order={orderId:'joint',purpose:'Verify shared state scope',experimentScope:scope,scenarioAssumptions:[args.opponentAssumption],
    stopAndReturnToModelWhen:'At the declared bound',steps:[{stepId:'joint',operation:'bounded_joint_temporal',argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'Concrete E109 contract regression'}]};
  const jobs=compileRosterWorkflowExperimentV1({scope:{},namespace:'e109',evidenceDirectory:[],order});
  assert.equal(jobs[0].inputs.request.value.operation,'bounded_joint_temporal');
  assert.throws(()=>compileRosterWorkflowExperimentV1({scope:{},namespace:'e109-wrong',evidenceDirectory:[],order:{...order,experimentScope:{...scope,participantUnitIds:['marine-1']}}}),/JOINT_PARTICIPANTS/);
  report.checks.push('actual product compiler binds exactly the authorized participant set');
  // Product execution, Native geometry and cold recovery are separate remaining
  // gates; these assertions do not stand in for their evidence.
  report.status='passed';report.coverage='input_and_product_compilation_only';
}catch(error){report.status='failed';report.error={message:error.message,detail:error.detail??null,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
