import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {prepareOfficialSkirmish500EngineeringOpeningV1} from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import {loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {projectOfficialRangedFamilyModifiersV1} from '../packages/product-composition/official-ranged-family-projection-v1.mjs';
import {hashStarcraftTmgContract} from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const inputs = await loadWave4V31FrozenReleaseV1(root);
const setups = await loadWave3HumanMatchSetupsV1(root);
const frag = 'unit:marine/grenades-frag-assault-phase@1';

function fixture(upgrades, scale = 'Standard') {
  const setup = setups.find(row => row.scale === scale);
  const standard = scale === 'Standard';
  const recipes = {};
  for (const sideKey of ['player1', 'player2']) {
    const unit = {recordKey:'army_units:marine', unitInstanceId:sideKey + '-unit-1', compositionKind:'small'};
    const upgradeNames = sideKey === 'player1' ? upgrades : (standard ? [] : ['Slugthrower']);
    const units = [{...unit, upgradeNames}];
    if (!standard) {
      for (const number of [2,3]) units.push({...unit, recordKey:'army_units:marauder', unitInstanceId:sideKey + '-unit-' + number, upgradeNames:[]});
    }
    recipes[sideKey] = {factionRecordKey:'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys:standard ? ['tactical_cards:armory'] : [], units};
  }
  const candidates = Object.entries(recipes).map(([sideKey, recipe]) => ({...recipe, sideKey,
    scaleId:scale, mineralBudget:setup.minerals, units:recipe.units.map(({upgradeNames,...unit}) =>
      ({...unit, upgrades:upgradeNames.map(upgradeName => ({upgradeName}))}))}));
  const prepare = standard ? prepareOfficialStandardEngineeringOpeningV1 : prepareOfficialSkirmish500EngineeringOpeningV1;
  const opening = prepare({releaseContext:inputs.context,
    dataset:inputs.dataset, snapshot:inputs.snapshot, recipes, roomId:'roster-source-ut',
    mapConfiguration:wave3HumanMapConfiguration(setup), missionRecordKey:standard ? 'faction_cards:mission_hold_position' : 'faction_cards:mission_hold_position__skirmish_',
    deploymentRecordKey:setup.deploymentRecordKey, ...(standard ? {armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} : {})});
  return {inputs, candidates, opening, playerRepairs:true, rosterImpactRoutes:true, abilityScope:WAVE4_ALARAK_SCOPE};
}

const args = fixture(['Grenades - Frag']);
const make = (options, version) => createWave4PvpScopedTableV1({...options, rosterSourceVersion:version});
const fresh = make(args, 1);
const state = fresh.state;
assert.ok(fresh.sourceDefinitionIds.includes(frag));
assert.ok(state.officialNonLethalDamagePolicy && state.officialNonLethalStandardDamagePolicy);
assert.ok(state.officialShieldedLifecyclePolicy);
for (const [side, distanceInches, weaponName, expected] of [
  ['player1', 8, 'C-14 rifle', 'D6'], ['player1', 8.001, 'C-14 rifle', null],
  ['player1', 8, 'Commando Rifle', null], ['player2', 8, 'C-14 rifle', null],
]) {
  const piece = state.pieces.find(row => row.sideKey === side);
  const result = projectOfficialRangedFamilyModifiersV1(state.officialRangedFamilySourceBundle, state,
    {pieceId:piece.id, context:{distanceInches, weaponName}});
  assert.equal(result.surgeDiceOverride, expected);
}
const unpaid = make(fixture([]), 1);
assert.ok(!unpaid.sourceDefinitionIds.includes(frag));
assert.ok(unpaid.sourceDefinitionIds.includes('unit:marine/stimpack-movement-phase@1'));
const legacy = make(args, undefined);
assert.ok(!legacy.sourceDefinitionIds.includes(frag));
assert.equal(hashStarcraftTmgContract(legacy.state), hashStarcraftTmgContract(make(fixture(['Grenades - Frag']), 0).state));
assert.equal(hashStarcraftTmgContract(state), hashStarcraftTmgContract(make(fixture(['Grenades - Frag']), 1).state));
const smallRoster = fixture(['Grenades - Frag'], 'Skirmish');
const skirmish = make(smallRoster, 1);
assert.ok(make(smallRoster, 2).state.officialRangedFamilySourceBundle.definitionIds.includes(frag));
assert.ok(skirmish.state.officialRangedFamilySourceBundle.definitionIds.includes(frag));
assert.equal(hashStarcraftTmgContract(make(args, 4).state), hashStarcraftTmgContract(make(args, 3).state));
assert.equal(hashStarcraftTmgContract(make(args, 5).state), hashStarcraftTmgContract(make(args, 4).state));
assert.equal(hashStarcraftTmgContract(make(args, 6).state), hashStarcraftTmgContract(make(args, 5).state));
assert.throws(() => make(args, 7), /WAVE4_PVP_ROSTER_SOURCE_VERSION_UNSUPPORTED/);
console.log('PASS roster loading, purchase and per-piece isolation, weapon and distance controls, damage policies, deterministic new and legacy reconstruction, Standard and Skirmish');
