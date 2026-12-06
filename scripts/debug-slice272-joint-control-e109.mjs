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
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-joint-control-e109-');
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,engineeringSelectedSchedule:true};if(process.argv[2]){report.attempts=[...(report.attempts??[]),{error:report.error,checks:[...report.checks]}];delete report.error;report.status='running';}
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

  const savedNative=await read(root+'build/slice272-joint-native-e109-lbol0M/product-result.json');
  const unitIds=['player1-marine-1','player1-branch-1a15f2f25a04-3'];
  const placements=unitIds.map(pieceId=>({pieceId,modelPositions:savedNative.value.receipt.nativeTransitions.findLast(t=>t.nativeAction.pieceId===pieceId&&t.nativeAction.sourceAction?.spatialPlan).nativeAction.sourceAction.spatialPlan.finalModelPositions.map(p=>({modelId:p.modelId,xInches:p.xMilliInches/1000,yInches:p.yMilliInches/1000,elevation:p.elevation,supportTerrainIds:p.supportTerrainIds,rotationDegrees:p.rotationDegrees}))}));
  // These are explicitly hypothetical starting snapshots, NOT legal reserve-entry histories.
  // The Native tool must still advance to the checkpoint; static eligibility is not success.
  const adversary=sourceState.pieces.find(p=>p.id==='player2-stalker-2');
  const enemy={pieceId:adversary.id,xInches:14.5,yInches:22.5}; // Shared static solver fills the remaining actual 80mm bases; no guessed secondary placement.
  state={scope:saved.scope,draftRevision:0,work:[],evidence:[],events:[]};
  const store={load:async()=>structuredClone(state),get:async ref=>structuredClone(memory.get(ref)),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  for(const contested of [false,true]){
    const tag=contested?'contested':'friendly';if(report.checks.some(c=>c.startsWith(tag+':')))continue;
    const scene=lab.runScenarioBranch({branchId:'e109-control-'+tag,base:{kind:'branch',branchStateHash:init.receipt.branchStateHash},spec:{kind:'hypothetical_geometry',phase:'movement',activeSideKey:'player1',placements:[...placements,...(contested?[enemy]:[])]}});
    await save(tag+'-scenario',scene);assert.ok(scene.hypotheticalPlacementAssessment.units.every(u=>u.resultStatus==='ok'),'Conditional initial geometry must be Native legal');
    const base={kind:'branch',branchStateHash:scene.branchStateHash};
    const args={base,seatKey:'player1',participants:unitIds.map((unitId,i)=>({unitId,markerId:i?'mission-marker-3':'mission-marker-1'})),actionSchedule:[],evaluation:{kind:'native_control_checkpoint',round:1},throughRound:1,maximumStates:25,maximumActionsPerPath:24,phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices'};
    const early=await lab.querySpatial({base,seatKey:'player1',queryId:'e109-early-'+tag,queryKind:'mission_marker_control',argumentsJson:JSON.stringify({markerIds:['mission-marker-1','mission-marker-3'],unitIds})});await save(tag+'-early-control',early);assert.equal(early.resultStatus,'ok');
    const experimentScope={kind:'route_feasibility',decisionQuestion:'Does shared eligibility AND control hold only at the declared checkpoint?',decisionImpact:'Completion predicate validation only',participantUnitIds:unitIds,participantConfigurations:[],scenarioDescription:'Explicit hypothetical positioned snapshot; not an actual arrival history or D strategy',stopPredicate:'R1 Native control checkpoint',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
    const [work]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:'e109-control-'+tag,evidenceDirectory:[],order:{orderId:tag,purpose:'Checkpoint predicate',experimentScope,scenarioAssumptions:[args.opponentAssumption,'Hypothetical positioned start, no reserve-entry claim'],stopAndReturnToModelWhen:'At Native control',steps:[{stepId:tag,operation:'bounded_joint_temporal',argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'Engineering completion predicate'}]}});
    state.work.push({...work,status:'running'});operationState=null;const control={get operationState(){return operationState;},checkpointOperation:async v=>{operationState=structuredClone(v);await save(tag+'-operation',v);}};
    const assignment={workId:work.id,scope:state.scope,inputs:{request:{value:work.inputs.request.value}}};const result=await createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store}).execute(assignment,control);await save(tag+'-product-result',result);
    const r=result.value.receipt;assert.equal(r.outcome,contested?'bounded_search_no_witness':'witness_found');assert.equal(r.failures.length,0);assert.ok(r.nativeTransitions.length>0,'Already-in-range movement snapshot cannot be treated as terminal');assert.ok(r.nativeTransitions.every(t=>t.round===1&&t.nativeAction.actionType!=='score_mission'));assert.ok(r.nativeTransitions.at(-1).nativeEvents.some(e=>e.type==='mission_marker_control_determined'));
    const goal=r.observations.findLast(o=>o.kind==='joint_goal');assert.ok(goal.qualification.every(p=>p.qualifies));assert.equal(goal.successful,!contested);assert.equal(goal.control.find(m=>m.markerId==='mission-marker-1').sideControls,!contested);
    if(!contested){assert.equal(r.witness.round,1);assert.equal(r.witness.phase,'cleanup');}else assert.equal(r.witness,null);
    const before=report.nativeCalls;const recovered=await createRosterWorkflowLaboratoryExecutorV1({laboratory:{...lab,queryJointTemporal:()=>assert.fail('No replay')},store}).execute(assignment,control);assert.deepEqual(recovered,result);assert.equal(report.nativeCalls,before);
    report.checks.push(tag+': actual Native checkpoint qualification/control and cold return correct');await save('result',report);
  }
  lab.proveMutationZero();report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,detail:error.detail??null,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(original+'/workflow.json'),originalBytes);await save('result',report);console.log(JSON.stringify({out,...report}));
