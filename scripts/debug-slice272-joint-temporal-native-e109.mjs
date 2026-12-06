// Engineering fixture, NOT a Planner proposal or new D history. Actual frozen
// D army/map, saved initialization (restored, not replayed), shared Native only.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1,compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const original=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-joint-native-e109-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,engineeringSelectedSchedule:true};
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const originalBytes=await fs.readFile(original+'/workflow.json');
const memory=new Map();let operationState=null,state;
const save=async(name,value)=>fs.writeFile(out+'/'+name+'.json',JSON.stringify(value));
try{
  const config=await read(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const saved=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
  const sourceState=saved.authority.state,sourceHash=hash(sourceState);
  const init=(await read(original+'/artifacts/a693387d06be863bd0cde4eb500a762338ce4a736ce4b20ade573a665ebeea70.json')).value;
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(sourceState)})});
  const makeLab=()=>{const lab=createPregameSceneLaboratoryV1({laboratoryId:'e109-joint-native',sourceState,rulesRuntime:runtime,armyBuilderPort:builder,
    onTemporalStep:step=>{report.nativeCalls++;if(report.nativeCalls%10===0)console.log(JSON.stringify({out,steps:report.nativeCalls,round:step.round,phase:step.phase}));}});
    lab.restoreHypotheticalBranch({receipt:init.receipt,spec:init.request.spec});return lab;};
  const lab=makeLab();
  const unitIds=['player1-marine-1','player1-branch-1a15f2f25a04','player1-branch-1a15f2f25a04-2','player1-branch-1a15f2f25a04-3'];
  const participants=unitIds.map((unitId,i)=>({unitId,markerId:i<2?'mission-marker-1':'mission-marker-3'}));
  const anchor=Object.fromEntries(sourceState.board.missionMarkers.map(m=>[m.id,{xMilliInches:Math.round(m.xInches*1000),yMilliInches:Math.round(m.yInches*1000)}]));
  // Explicit diagnostic sequence; NOT copied/summed independent path results.
  const actionSchedule=[];for(const [round,phase,actionType]of [[1,'movement','deploy'],[1,'assault','run'],[2,'movement','move'],[2,'assault','run']])
    for(const p of participants)actionSchedule.push({round,phase,unitId:p.unitId,actionType,...(actionType==='deploy'?{entrySegmentId:'red-entry-1'}:{}),
      formationIntent:{preferredAnchor:anchor[p.markerId],maximumOptions:1,tacticalPurpose:'Engineering-only shared schedule; no strategy superiority claim'}});
  const args={base:{kind:'branch',branchStateHash:init.receipt.branchStateHash},seatKey:'player1',participants,actionSchedule,
    evaluation:{kind:'native_control_checkpoint',round:2},throughRound:2,maximumStates:180,maximumActionsPerPath:90,
    phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices'};
  const scope={kind:'route_feasibility',decisionQuestion:'Does this explicitly labelled engineering schedule reach joint control?',decisionImpact:'Verify tool semantics, not select D strategy',
    participantUnitIds:unitIds,participantConfigurations:[],scenarioDescription:'Actual D frozen source and retained round-one initialization; explicit engineering schedule',
    stopPredicate:'Native R2 control checkpoint or finite bound',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
  state={scope:saved.scope,draftRevision:0,work:[],evidence:[],events:[]};
  const store={load:async()=>structuredClone(state),get:async ref=>structuredClone(memory.get(ref)),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const [work]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:'e109-native',evidenceDirectory:[],order:{orderId:'joint',purpose:'Actual Native shared schedule diagnostic',
    experimentScope:scope,scenarioAssumptions:[args.opponentAssumption],stopAndReturnToModelWhen:'At R2 control or bound',
    steps:[{stepId:'joint',operation:'bounded_joint_temporal',argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'Engineering case, not a new Planner decision'}]}});
  state.work.push({...work,status:'running'});await save('input',{args,work,sourceHash,initializationRef:'a693387d06be863bd0cde4eb500a762338ce4a736ce4b20ade573a665ebeea70'});
  const control={get operationState(){return operationState;},checkpointOperation:async value=>{operationState=structuredClone(value);await save('operation-checkpoint',operationState);}};
  const assignment={workId:work.id,scope:state.scope,inputs:{request:{value:work.inputs.request.value}}};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store});
  const started=performance.now();const result=await executor.execute(assignment,control);report.seconds=(performance.now()-started)/1000;
  await save('product-result',result);await save('stored-artifacts',[...memory]);
  const r=result.value?.receipt;assert.ok(r,'Actual Native receipt must be returned');
  assert.equal(r.schema,'pregame_joint_temporal_receipt_v1');assert.equal(r.mutatesSourceState,false);assert.equal(r.realMatchHistory,false);
  assert.ok(report.nativeCalls>0);assert.equal(hash(sourceState),sourceHash);lab.proveMutationZero();
  for(const t of r.nativeTransitions){assert.ok(t.round<=2);assert.ok(!['ranged_attack','fight','charge','resolve_charge'].includes(t.nativeAction.actionType));}
  for(const w of r.witnesses){assert.equal(w.round,2);assert.equal(w.phase,'cleanup');assert.equal(w.qualification.length,4);assert.ok(w.qualification.every(x=>x.qualifies));assert.ok(w.control.every(x=>x.sideControls));}
  report.checks.push('actual Product executes bounded shared Native lifecycle without combat or source mutation');
  report.outcome=r.outcome;report.failures=r.failures;report.search=r.search;report.witnessCount=r.witnesses.length;
  const priorCalls=report.nativeCalls;
  const coldLab=makeLab();const cold={...coldLab,queryJointTemporal:()=>assert.fail('Completed query cannot execute again on cold recovery')};
  const recovered=await createRosterWorkflowLaboratoryExecutorV1({laboratory:cold,store}).execute(assignment,control);
  assert.deepEqual(recovered,result);assert.equal(report.nativeCalls,priorCalls);report.checks.push('cold product executor returns the saved exact result without Native replay');
  report.status='passed';report.coverage='native_schedule_and_executor_recovery_only';
  report.wholeDProven=false;report.sourceAuthorHandoffProven=false;
}catch(error){report.status='failed';report.error={message:error.message,detail:error.detail??null,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(original+'/workflow.json'),originalBytes);
await save('result',report);console.log(JSON.stringify({out,...report}));
