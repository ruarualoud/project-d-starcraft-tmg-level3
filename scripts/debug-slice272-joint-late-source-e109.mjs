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
const out=await fs.mkdtemp(root+'build/slice272-joint-late-source-e109-');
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
  const makeLab=()=>{const lab=createPregameSceneLaboratoryV1({laboratoryId:'e109-joint-native',sourceState,rulesRuntime:runtime,armyBuilderPort:builder,matchBinding:{schema:'pregame_native_runtime_context_v1',liveRoomBinding:false,rulesRuntimeBinding:{runtimeId:runtime.descriptor.runtimeId,runtimeVersion:runtime.descriptor.runtimeVersion,runtimeHash:runtime.descriptor.runtimeHash}},
    onTemporalStep:step=>{report.nativeCalls++;if(report.nativeCalls%10===0)console.log(JSON.stringify({out,steps:report.nativeCalls,round:step.round,phase:step.phase}));}});
    lab.restoreHypotheticalBranch({receipt:init.receipt,spec:init.request.spec});return lab;};
  const lab=makeLab();

  const savedNative=await read(root+'build/slice272-joint-native-e109-lbol0M/product-result.json');
  const unitIds=['player1-marine-1','player1-branch-1a15f2f25a04-3'];
  const placements=unitIds.map(pieceId=>({pieceId,modelPositions:savedNative.value.receipt.nativeTransitions.findLast(t=>t.nativeAction.pieceId===pieceId&&t.nativeAction.sourceAction?.spatialPlan).nativeAction.sourceAction.spatialPlan.finalModelPositions.map(p=>({modelId:p.modelId,xInches:p.xMilliInches/1000,yInches:p.yMilliInches/1000,elevation:p.elevation,supportTerrainIds:p.supportTerrainIds,rotationDegrees:p.rotationDegrees}))}));
  const scene=await read(root+'build/slice272-joint-control-e109-DEJETH/friendly-scenario.json');
  let base={kind:'branch',branchStateHash:init.receipt.branchStateHash};
  lab.restoreHypotheticalBranch({receipt:scene,base,spec:{kind:'hypothetical_geometry',phase:'movement',activeSideKey:'player1',placements}});base={kind:'branch',branchStateHash:scene.branchStateHash};
  const retained=process.argv[2]?await read(process.argv[2]+'/prefix.json'):null;
  const prefix=[];
  if(retained){for(const row of retained){lab.restoreNativeActionBranch({receipt:row.receipt,base});base={kind:'branch',branchStateHash:row.receipt.branchStateHash};prefix.push(row);}}
  {
    const execution=await read(root+'build/slice272-joint-control-e109-DEJETH/friendly-product-result.json');
    for(const [i,t]of execution.value.receipt.nativeTransitions.entries()){if(i<prefix.length)continue;
      const a=t.nativeAction,menu=lab.describeQueryContext({base,seatKey:a.sideKey});
      const finite=menu.actionSpace.finiteActions.find(e=>hash(e.action)===hash(a));assert.ok(finite,'Exact retained checkpoint action must remain available');
      const receipt=lab.runScenarioBranch({branchId:'e109-post-control-'+i,base,seatKey:a.sideKey,spec:{kind:'native_action'},argumentsJson:JSON.stringify({actionKey:finite.proposal.actionKey})});assert.equal(receipt.branchStateHash,t.stateHash);prefix.push({receipt});base={kind:'branch',branchStateHash:receipt.branchStateHash};await save('prefix',prefix);
    }
  }
  const initial=lab.describeQueryContext({base,seatKey:'player1'});await save('initial',initial);assert.equal(initial.phase,'cleanup');
  const args={base,seatKey:'player1',participants:unitIds.map((unitId,i)=>({unitId,markerId:i?'mission-marker-3':'mission-marker-1'})),actionSchedule:[],evaluation:{kind:'native_control_checkpoint',round:1},throughRound:1,maximumStates:2,maximumActionsPerPath:2,phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',queryId:'e109-past-checkpoint'};
  let failure;try{await save('unexpected-result',await lab.queryJointTemporal(args));}catch(e){failure=e;await save('rejection',{code:e.code,detail:e.detail,queryRepair:e.queryRepair});}
  assert.equal(failure?.code,'PREGAME_JOINT_TEMPORAL_INPUT_INVALID','A source after the requested checkpoint must be rejected before executing score or next round');assert.equal(failure.detail.reason,'evaluation_checkpoint_not_pending_in_source');assert.equal(report.nativeCalls,0);assert.equal(failure.detail.searchStarted,false);
  report.checks.push('Actual post-control Native source returns typed source error before scoring/any transition');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,detail:error.detail??null,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(original+'/workflow.json'),originalBytes);await save('result',report);console.log(JSON.stringify({out,...report}));
