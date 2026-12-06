// Regression for actual event1955: the public lab accepts integer dice but
// passed them unchanged to Native, which requires entry.outcome. This exercises
// the PRODUCT laboratory -> actual V6/V1 runtime, not the pure probability kernel.
// The cleanup state is an explicit test fixture, not saved game/Plan evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6,projectOfficialSingletonIdentityStateV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),run=path.join(root,'build/slice272-product-generation-v645-E7Jbhw');
const out=await fs.mkdtemp(path.join(root,'build/slice272-native-chance-transport-c12-'));
const report={status:'running',checks:[],providerCalls:0,productionWrites:0,injectedCleanupCheckpoint:true,trainingTruth:false};
try{
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  let frozen;
  for(const name of await fs.readdir(path.join(run,'workspace/laboratory-sources'))){
    if(!name.endsWith('.json.gz'))continue;
    const value=JSON.parse(gunzipSync(await fs.readFile(path.join(run,'workspace/laboratory-sources',name))));
    if(hash(value.authority.state)==='4871ab61260d5d9ca0052bb7cc5ac68ebeb95d0967e2d484967c924dd3d8d6a7'){frozen=value;break;}
  }
  assert.ok(frozen,'exact original frozen inputs required');
  const state=projectOfficialSingletonIdentityStateV6(structuredClone(frozen.authority.state)).state;
  state.phase='cleanup';state.activeSideKey=null;state.scores={player1:0,player2:0};state.firstPlayerSideKey='player1';
  state.currentProductMatchLifecycle={schema:'starcraft_tmg_current_product_match_lifecycle_v1',round:state.round,step:'determine_initiative',trainingTruth:false};
  state.officialMissionRuntimeState.roundProgressByRound[state.round]={startRoundApplied:true,scoringApplied:true,endGameChecked:true};
  const {runtimeStateHash:ignored,...body}=state.officialMissionRuntimeState;
  state.officialMissionRuntimeState.runtimeStateHash=hash(body);
  state.log=[{id:'injected-control-complete',events:[{type:'mission_marker_control_determined',round:state.round}]}];
  const native=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(frozen.authority.state)})});
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'c12-actual-chance-transport',sourceState:state,rulesRuntime:native,
    armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})})});
  const choose=base=>lab.describeQueryContext({base,seatKey:'player1'}).actionSpace.finiteActions.find(f=>f.action.actionType==='resolve_current_product_next_round_initiative');
  let index=0;
  const apply=(base,values)=>lab.runScenarioBranch({branchId:'c12-chance-'+index++,base,seatKey:'player1',spec:{kind:'native_action'},
    argumentsJson:JSON.stringify({actionKey:choose(base).proposal.actionKey,outcome:{chanceReveals:values}})});
  const values=[2,2,2,2],before=JSON.stringify(values);
  const tied=apply(undefined,values);
  assert.equal(tied.nativeEvents[0].type,'current_product_initiative_roll_tied');
  assert.equal(JSON.stringify(values),before);
  assert.deepEqual(tied.nativeOutcomeAssumption.chanceReveals,values,'retain original public input unchanged');
  const explicit=apply(undefined,values.map((outcome,counter)=>({counter,faces:6,outcome})));
  assert.equal(explicit.branchStateHash,tied.branchStateHash,'equivalent public representations must execute identical Native state');
  report.checks.push('actual lab accepts public integer dice and explicit Native dice with identical state; original premise retained');
  const base={kind:'branch',branchStateHash:tied.branchStateHash};
  for(const [rolls,side]of [[[1,2,1,1],'player1'],[[1,1,1,2],'player2']]){
    const receipt=apply(base,rolls);
    assert.equal(receipt.nativeEvents.find(e=>e.type==='current_product_initiative_roll_resolved').nextFirstPlayer,side);
  }
  report.checks.push('both deterministic probability representatives cross the actual lab adapter into Native');
  assert.throws(()=>apply(base,[0,1,1,1]),e=>e.code==='PREGAME_LAB_NATIVE_ACTION_REJECTED'&&e.detail==='CURRENT_PRODUCT_MATCH_INITIATIVE_CHANCE_INVALID');
  report.checks.push('invalid values remain Native rejection; no clamping or strategy selection');
  lab.proveMutationZero();
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,detail:error.detail};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
