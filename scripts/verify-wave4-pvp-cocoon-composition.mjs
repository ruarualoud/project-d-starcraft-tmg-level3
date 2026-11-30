import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate, createWave4PvpCocoonSkirmishRosters, createWave4PvpRosterCandidates }
  from './compile-wave4-pvp-data-candidate.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration }
  from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY }
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { createWave4PvpScopedTableV1, WAVE4_COCOON_ABILITY_SCOPE, WAVE4_CREEP_ABILITY_SCOPE,
  WAVE4_PVP_COCOON_DEFINITION_IDS, WAVE4_PVP_REAVER_DEFINITIONS } from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [inputs, setups] = await Promise.all([
  compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true }), loadWave3HumanMatchSetupsV1(root),
]);
const { context, dataset, snapshot } = inputs;
const held = new Set(inputs.inventory.definitions.filter(row => row.sourceHolds.length).map(row => row.definitionId));
assert.equal(held.size, 39);
const setup = setups.find(row => row.scale === 'Standard');
const reaver = createWave4PvpRosterCandidates({ reaverDemo: true })
  .find(row => row.scaleId === 'Standard' && row.sideKey === 'player1');
const skirmishZerg = createWave4PvpCocoonSkirmishRosters()[1];
const zerg = { ...skirmishZerg, scaleId: 'Standard', mineralBudget: 2000,
  units: skirmishZerg.units.filter(unit => unit.recordKey !== 'army_units:hydralisk') };
const parent = await fs.mkdtemp(path.join(root, 'build/wave4-web/cocoon-v21-composition-'));
const results = [];

for (const ownsCocoon of [true, false]) {
  const candidates = [reaver, ownsCocoon ? zerg : { ...zerg, tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'] }];
  const recipes = Object.fromEntries(candidates.map(({ sideKey, factionRecordKey, tacticalCardRecordKeys, units }) => [
    sideKey, { factionRecordKey, tacticalCardRecordKeys,
      units: units.map(({ upgrades, ...unit }) => ({ ...unit, upgradeNames: upgrades.map(row => row.upgradeName) })) },
  ]));
  const opening = prepareOfficialStandardEngineeringOpeningV1({ releaseContext: context, dataset, snapshot,
    recipes, roomId: 'wave4-cocoon-reaver-' + Number(ownsCocoon), mapConfiguration: wave3HumanMapConfiguration(setup),
    deploymentRecordKey: setup.deploymentRecordKey, armySpendPolicy: OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY });
  const base = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope: WAVE4_CREEP_ABILITY_SCOPE });
  const current = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope: WAVE4_COCOON_ABILITY_SCOPE });
  const previous = base.state.officialUnitLifecycleFamilySourceBundle;
  const lifecycle = current.state.officialUnitLifecycleFamilySourceBundle;
  assert.equal(previous.semanticVersion, '2.27.0');
  assert.equal(lifecycle.semanticVersion, ownsCocoon ? '2.28.0' : previous.semanticVersion);
  assert.deepEqual(lifecycle.routes.filter(route => previous.definitionIds.includes(route.definitionId)), previous.routes);
  const addedDefinitionIds = current.sourceDefinitionIds.filter(id => !base.sourceDefinitionIds.includes(id));
  assert.deepEqual(addedDefinitionIds, ownsCocoon ? WAVE4_PVP_COCOON_DEFINITION_IDS : []);
  const reaverDefinitions = Object.values(WAVE4_PVP_REAVER_DEFINITIONS).flat();
  assert.ok(reaverDefinitions.every(id => current.sourceDefinitionIds.includes(id)));
  assert.ok(current.sourceDefinitionIds.every(id => !held.has(id)));
  if (ownsCocoon) {
    const respawnMorph = current.state.officialRespawnMorphDataBundle;
    assert.equal(respawnMorph.currentMorphCarriers[0].definitionId, WAVE4_PVP_COCOON_DEFINITION_IDS[0]);
    assert.equal(respawnMorph.currentRespawnCarriers[0].definitionId, WAVE4_PVP_COCOON_DEFINITION_IDS[1]);
    assert.equal(current.runtimeOptions.includeFireWallMorphSet, true);
    assert.equal(current.runtimeOptions.includeFireWallRespawnSet, true);
  } else {
    assert.deepEqual(current.state, base.state);
    assert.deepEqual(current.runtimeOptions, base.runtimeOptions);
  }
  const bound = await bindWave4TurretRoom({ inputs, ...current, humanConfirmed: true, humanParameterConstraints: true,
    directory: path.join(parent, ownsCocoon ? 'selected' : 'not-selected') });
  const manifestActions = bound.runtime.descriptor.executorManifest.flatMap(row => row.actionTypes);
  assert.ok(['resolve_unit_lifecycle_ability', 'resolve_unit_lifecycle_consumer', 'choose_fire_wall_source']
    .every(type => manifestActions.includes(type)));
  results.push({ ownsCocoon, addedDefinitionIds, retainedLifecycleRoutes: previous.definitionIds,
    lifecycleVersion: lifecycle.semanticVersion, stateAndOptionsMatchV20WhenUnselected: !ownsCocoon,
    retainedReaverDefinitions: reaverDefinitions });
}

const report = { schema: 'starcraft_tmg_wave4_pvp_cocoon_composition_v1', status: 'passed_scoped_composition',
  directoryRef: path.relative(root, parent), releaseId: context.manifest.releaseId, sourceHash: context.manifest.manifestHash,
  abilityScope: WAVE4_COCOON_ABILITY_SCOPE, sourceHeldDefinitions: held.size, results,
  newGameAtoms: 0, signedActions: 0, fullMatchAdmission: false, modelCalls: 0, trainingTruth: false };
await atomicWrite(path.join(root, 'docs/development/wave4/evidence/pvp-cocoon-composition-standard.public.json'),
  JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, directoryRef: report.directoryRef, standardCases: results.length }));
