import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1} from './support/wave4-pvp-scoped-table-v1.mjs';
import {loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {OFFICIAL_DEFILER_SIDEARM_DEFINITION_IDS} from '../packages/product-composition/official-melee-sidearm-sequence-v1.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const inputs=await loadWave4V31FrozenReleaseV1(root);
const setup=(await loadWave3HumanMatchSetupsV1(root)).find(row=>row.scale==='Standard');
const unit=(id,upgradeNames=[])=>({
  recordKey:'army_units:'+id, unitInstanceId:id, compositionKind:'small',
  upgrades:upgradeNames.map(upgradeName=>({upgradeName})),
});
const roster=(sideKey,faction,card,units)=>({
  sideKey, scaleId:'Standard', mineralBudget:2000, factionRecordKey:'tactical_cards:'+faction,
  tacticalCardRecordKeys:['tactical_cards:'+card], units,
});

for(const paid of [true,false]){
  const upgrades=['Plague','Burrow Ambush'];
  if(paid)upgrades.push('Cancerous Bite');
  const candidates=[
    roster('player1','terran_armed_forces','armory',[unit('goliath')]),
    roster('player2','zagara_s_swarm','reactive_creep',[unit('zergling'),unit('defiler',upgrades)]),
  ];
  const recipes=Object.fromEntries(candidates.map(candidate=>[candidate.sideKey,{
    factionRecordKey:candidate.factionRecordKey, tacticalCardRecordKeys:candidate.tacticalCardRecordKeys,
    units:candidate.units.map(({upgrades,...piece})=>({...piece,upgradeNames:upgrades.map(row=>row.upgradeName)})),
  }]));
  const opening=prepareOfficialStandardEngineeringOpeningV1({
    releaseContext:inputs.context, dataset:inputs.dataset, snapshot:inputs.snapshot, recipes,
    roomId:'defiler-bite-repair', mapConfiguration:wave3HumanMapConfiguration(setup),
    deploymentRecordKey:setup.deploymentRecordKey, armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,
  });
  const scene=createWave4PvpScopedTableV1({
    inputs, opening, candidates, abilityScope:'scoped_native_abilities_v31', playerRepairs:true, rosterImpactRoutes:true,
  });
  assert.equal(scene.state.phase,'start_of_round');
  assert.equal(Boolean(scene.state.officialMeleeSidearmPolicy),paid);
  for(const id of OFFICIAL_DEFILER_SIDEARM_DEFINITION_IDS){
    assert.equal(scene.sourceDefinitionIds.includes(id),paid);
    assert.equal(scene.state.officialMeleeWeaponSourceBundle?.routes.some(route=>route.definitionId===id)??false,paid);
  }
  console.log(JSON.stringify({purchasedCancerousBite:paid,phase:scene.state.phase,sidearmBound:paid}));
}
