// Targeted acceptance for the event1950 fix. The cleanup checkpoint below is
// explicitly an injected test fixture, NOT prior match history or a Plan fact.
// Frozen game/map/roster inputs and actual product V6->V1 rules are used.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6,projectOfficialSingletonIdentityStateV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {initiativeRollOffDistributionV1} from '../packages/rule-atoms/initiative-roll-off-kernel-v1.mjs';
import {projectPregameTemporalOutcomeV1} from '../packages/roster-strategist/pregame-temporal-outcome-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),run=path.join(root,'build/slice272-product-generation-v645-E7Jbhw');
const out=await fs.mkdtemp(path.join(root,'build/slice272-initiative-native-c12-'));
const report={status:'running',checks:[],providerCalls:0,productionWrites:0,injectedCleanupCheckpoint:true,trainingTruth:false,nativeApplies:0};
try{
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  let frozen;
  for(const name of await fs.readdir(path.join(run,'workspace/laboratory-sources'))){
    if(!name.endsWith('.json.gz'))continue;
    const value=JSON.parse(gunzipSync(await fs.readFile(path.join(run,'workspace/laboratory-sources',name))));
    if(hash(value.authority.state)==='4871ab61260d5d9ca0052bb7cc5ac68ebeb95d0967e2d484967c924dd3d8d6a7'){frozen=value;break;}
  }
  assert.ok(frozen,'exact E7Jbhw frozen source required');
  const state=projectOfficialSingletonIdentityStateV6(structuredClone(frozen.authority.state)).state;
  state.phase='cleanup';state.activeSideKey=null;
  state.scores={player1:0,player2:0};state.firstPlayerSideKey='player1';
  state.currentProductMatchLifecycle={schema:'starcraft_tmg_current_product_match_lifecycle_v1',round:state.round,step:'determine_initiative',trainingTruth:false};
  state.officialMissionRuntimeState.roundProgressByRound[state.round]={startRoundApplied:true,scoringApplied:true,endGameChecked:true};
  const {runtimeStateHash:unusedHash,...missionBody}=state.officialMissionRuntimeState;
  state.officialMissionRuntimeState.runtimeStateHash=hash(missionBody);
  state.log=[{id:'injected-control-complete',events:[{type:'mission_marker_control_determined',round:state.round}]}];
  // The runtime factory is constructed from its original valid planning root;
  // the injected lifecycle state is then supplied to its existing transition.
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(frozen.authority.state)})});
  const menu=runtime.enumerate(state,{sideKey:'player1'});
  const action=menu.candidates.find(a=>a.actionType==='resolve_current_product_next_round_initiative');
  assert.ok(action,'actual Native legal action required');
  const distribution=initiativeRollOffDistributionV1(action.chance);
  assert.ok(distribution,'Native chance must match the source probability contract');
  const apply=(parent,candidate,rolls)=>{report.nativeApplies++;return runtime.apply(parent,candidate,{chanceReveals:rolls.map((outcome,counter)=>({counter,faces:6,outcome}))});};
  const tied=apply(state,action,[2,2,2,2]);
  assert.equal(tied.state.round,state.round);assert.equal(tied.state.phase,'cleanup');
  const withoutLog=s=>{const {log,...rest}=s;return rest;};
  assert.deepEqual(withoutLog(tied.state),withoutLog(state),'Tie reduction requires no gameplay effect other than history');
  report.checks.push('Actual V6 Native tied roll changes history only, not round, resources, geometry or eligibility');
  const next=runtime.enumerate(tied.state,{sideKey:'player1'}).candidates.find(a=>a.actionType===action.actionType);
  const outcomes=[];
  for(const branch of distribution.branches){
    const result=apply(tied.state,next,branch.representativeRolls);
    assert.equal(result.state.firstPlayerSideKey,branch.winnerSideKey);
    assert.equal(result.state.round,state.round+1);assert.equal(result.state.phase,'start_of_round');
    outcomes.push({winnerSideKey:branch.winnerSideKey,probability:branch.eventualProbability,events:result.events});
  }
  report.checks.push('Both analytically weighted terminal cases are accepted by actual Native without random draws');
  const deterministic=structuredClone(state);deterministic.scores={player1:2,player2:5};
  const noDice=runtime.enumerate(deterministic,{sideKey:'player1'}).candidates.find(a=>a.actionType===action.actionType);
  assert.equal(noDice.chance,undefined);
  const resolved=apply(deterministic,noDice,[]);assert.equal(resolved.state.firstPlayerSideKey,'player1');
  report.checks.push('Unequal scores remain deterministic; no probability branch or dice requested');
  const saved=JSON.parse(await fs.readFile(path.join(root,'build/slice272-temporal-chance-branches-c12-Mb3QO6/result.json'),'utf8'));
  const projected=projectPregameTemporalOutcomeV1(saved.receipt);
  assert.equal(projected.chanceAnalysis.allEncounteredCasesHaveWitness,true);
  assert.equal(projected.chanceAnalysis.overallArrivalProbability,null);
  assert.equal(projected.chanceAnalysis.conditionalWitnessDoesNotProveUniversalArrival,true);
  report.checks.push('Actual result projection retains both cases and refuses an invented overall strategy-success probability');
  assert.equal(hash(frozen.authority.state),'4871ab61260d5d9ca0052bb7cc5ac68ebeb95d0967e2d484967c924dd3d8d6a7');
  report.status='passed';report.outcomes=outcomes;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
