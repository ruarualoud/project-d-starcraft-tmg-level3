import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPpoV31Inputs } from './support/starcraft-ppo-v31-host-v1.mjs';
import { createWave4PvpFullBudgetStandardRosters } from './compile-wave4-pvp-data-candidate.mjs';
import { wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, prepareOfficialStandardReleaseOpeningV2 } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { readWave4FullStandardBudgetBySide } from './support/wave4-pvp-scoped-table-v1.mjs';
import { projectStarcraftTmgStateForViewerV3 } from '../packages/room-runtime/in-memory-room-v1.mjs';
import { buildPlayerKnowledge } from '../packages/ppo/player-knowledge-v2.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { inputs, setup } = await loadPpoV31Inputs(root);
const sides = createWave4PvpFullBudgetStandardRosters();
const recipes = Object.fromEntries(sides.map(({ sideKey, factionRecordKey, tacticalCardRecordKeys, units }) =>
  [sideKey, { factionRecordKey, tacticalCardRecordKeys, units: units.map(({ upgrades, ...unit }) =>
    ({ ...unit, upgradeNames: upgrades.map(row => row.upgradeName) })) }]));
const input = {releaseContext: inputs.context, dataset: inputs.dataset, snapshot: inputs.snapshot,
  roomId: 'ppo-v31-visibility-full-budget-inspection', recipes, armySpendPolicy: 'exact_budget',
  mapConfiguration: wave3HumanMapConfiguration(setup), deploymentRecordKey: setup.deploymentRecordKey,
  missionRecordKey: 'faction_cards:mission_hold_position'};
const opening = prepareOfficialStandardEngineeringOpeningV1(input);
const budget = readWave4FullStandardBudgetBySide(opening);
let formalError = null;
try { prepareOfficialStandardReleaseOpeningV2(input); } catch (error) { formalError = error.message; }
assert.ok(opening.pieces.every(piece => piece.isInReserves && !piece.isOnField));
const closed = prepareOfficialStandardEngineeringOpeningV1({...input, rosterVisibility:'closed'});
const visibility = [];
for (const state of [opening, closed]) {
  for (const seat of ['player1','player2']) {
    const view = projectStarcraftTmgStateForViewerV3(state,seat);
    const {observation} = buildPlayerKnowledge({state,viewerState:view,seat,dataset:inputs.dataset});
    const {self,opponent} = observation.sides;
    const ownCount=state.pieces.filter(piece=>piece.sideKey===seat).length;
    const open=state===opening;
    assert.equal(self.roster.length,ownCount);
    assert.equal(self.units.length,ownCount);
    assert.equal(opponent.roster.length,open?state.pieces.length-ownCount:0);
    assert.equal(opponent.units.length,opponent.roster.length);
    const upgradeNames=units=>units.flatMap(unit=>(unit.upgrades??unit.selectedUpgrades).map(upgrade=>upgrade.upgradeName)).sort();
    const other=seat==='player1'?'player2':'player1';
    assert.deepEqual(upgradeNames(self.roster),upgradeNames(state.authoritativeArmyRostersBySide[seat].units));
    assert.deepEqual(upgradeNames(opponent.roster),open?upgradeNames(state.authoritativeArmyRostersBySide[other].units):[]);
    assert.ok(opponent.cards.length>0 && opponent.cards.every(card=>card.readiness==='ready'&&card.printedResource!==null));
    visibility.push({mode:observation.mode,seat,ownEntries:self.roster.length,opponentEntries:opponent.roster.length,
      ownSelectedUpgrades:upgradeNames(self.roster).length,opponentSelectedUpgrades:upgradeNames(opponent.roster).length,
      opponentReserveRows:opponent.units.length,opponentPublicCards:opponent.cards.length});
  }
}
const selectedTypes=new Set(opening.pieces.map(piece=>piece.officialUnitRecordKey));
const estimatedRosterUnits=opening.officialModelBaseGeometryDataBundle.profiles
  .filter(profile=>selectedTypes.has(profile.recordKey)&&profile.engineeringImageEstimate).map(profile=>profile.recordKey);
const report = {visibility,estimatedRosterUnits,releaseId: inputs.context.manifest.releaseId, datasetHash: inputs.dataset.datasetHash,
  budget, factions: Object.fromEntries(sides.map(s => [s.sideKey, s.factionRecordKey])),
  reserves: opening.pieces.length, terrainElements: opening.board.terrain.length,
  mission: opening.mission.recordKey, formalFactoryAccepted: formalError === null, formalError,
  fullMatchVerified: false, optimizerUpdates: 0};
await atomicWrite(path.join(root, 'docs/development/ppo/evidence/standard-opening-v2.public.json'), JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
