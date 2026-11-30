import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate, createWave4PvpCocoonStandardRosters } from './compile-wave4-pvp-data-candidate.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY }
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { createWave4PvpScopedTableV1, WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE, WAVE4_TOKEN_ROUND_END_DEFINITIONS,
  WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE }
  from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [inputs, setups] = await Promise.all([
  compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true, includeReviewedBurrow: true }),
  loadWave3HumanMatchSetupsV1(root),
]);
const setup = setups.find(row => row.scale === 'Standard');
const candidates = createWave4PvpCocoonStandardRosters();
const recipes = Object.fromEntries(candidates.map(row => [row.sideKey, {
  factionRecordKey: row.factionRecordKey, tacticalCardRecordKeys: row.tacticalCardRecordKeys,
  units: row.units.map(({ upgrades, ...unit }) => ({ ...unit, upgradeNames: upgrades.map(upgrade => upgrade.upgradeName) })),
}]));
const runPrefix = path.join(root, 'build/wave4-web/token-round-end-');
const resume = process.argv.find(arg => arg.startsWith('--resume-round-end='))?.slice('--resume-round-end='.length);
const originalV26 = process.argv.includes('--v26');
const abilityScope = originalV26 ? WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE : WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE;
const directory = resume ? path.resolve(root, resume) : await fs.mkdtemp(runPrefix);
assert.ok(directory.startsWith(runPrefix) && /^token-round-end-[a-z0-9]{6}$/iu.test(path.basename(directory)));
const roomId = 'wave4-' + path.basename(directory);
const opening = prepareOfficialStandardEngineeringOpeningV1({
  releaseContext: inputs.context, dataset: inputs.dataset, snapshot: inputs.snapshot, roomId, recipes,
  mapConfiguration: wave3HumanMapConfiguration(setup), deploymentRecordKey: setup.deploymentRecordKey,
  missionRecordKey: 'faction_cards:mission_hold_position', armySpendPolicy: OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,
});
opening.board.terrain = [];
const scene = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope });
const source = scene.state.officialPsionicTransferSourceBundle;
const routes = [
  { recordKey: 'army_units:adept', sideKey: 'player1', tokenKind: 'shade', type: 'set_psionic_transfer_shade',
    definitionId: WAVE4_TOKEN_ROUND_END_DEFINITIONS.adept, x: 10, y: 10, payment: 'PE' },
  { recordKey: 'army_units:ravager', sideKey: 'player2', tokenKind: 'ravager_burrow', type: 'set_deep_tunnel_burrow',
    definitionId: WAVE4_TOKEN_ROUND_END_DEFINITIONS.ravager, x: 37, y: 23, payment: 'BM' },
];
assert.deepEqual(source.definitions.map(row => row.definitionId), routes.map(row => row.definitionId));
const blocked = inputs.inventory.definitions.filter(row => row.sourceHolds.length);
assert.equal(blocked.length, 39);
assert.ok(blocked.every(row => !scene.sourceDefinitionIds.includes(row.definitionId)));
assert.equal(scene.characteristicRuntimeDefinitionIds.includes(WAVE4_TOKEN_ROUND_END_DEFINITIONS.ravagerSquadron), !originalV26);
for (const route of routes) {
  const actor = scene.state.pieces.find(piece => piece.sideKey === route.sideKey && piece.officialUnitRecordKey === route.recordKey);
  route.pieceId = actor.id;
  Object.assign(actor, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', xInches: route.x, yInches: route.y });
  const spacing = Math.max(...actor.models.map(model => Math.max(model.baseWidthInches, model.baseDepthInches))) + 0.4;
  for (const [index, model] of actor.models.entries()) {
    Object.assign(model, { isOnField: true, xInches: route.x + (index % 2) * spacing,
      yInches: route.y + Math.floor(index / 2) * spacing });
  }
  const reserve = scene.state.reserveManifestBySide?.[route.sideKey]?.find(row => row.pieceId === actor.id);
  if (reserve) reserve.deploymentStatus = 'deployed';
}
declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
const scenario = { ...scene.scenario, kind: 'wave4_shared_token_round_end', declaredOnTableOpening: true, declaredTerrainEmpty: true };
const bound = await bindWave4TurretRoom({ inputs, ...scene, directory, scenario, humanConfirmed: true });
assert.equal(bound.runtime.descriptor.engineeringRoundScope.tokenRoundEndPolicyHash,
  scene.state.officialPsionicTransferRoundEndPolicy.policyHash);
const native = bound.open();
let final;
const choices = [];
const begin = 'begin_psionic_transfer_round_end';
const choose = 'choose_psionic_transfer_round_end';
const complete = 'complete_psionic_transfer_round_end';
const cleanup = 'resolve_current_product_cleanup_refresh';
const pieceFor = (state, id) => state.pieces.find(piece => piece.id === id);
try {
  const seats = await native.create(roomId, bound.authority);
  const head = () => native.store.loadRoom(roomId);
  const legal = h => bound.runtime.enumerate(h.envelope.state, { matchBinding: h.envelope.matchBinding });
  async function act(actionType, { pieceId, parameters = () => ({}) } = {}) {
    const h = await head();
    const state = h.envelope.state;
    const menu = legal(h);
    const domain = menu.parameterDomains.find(row => row.actionType === actionType && (!pieceId || row.pieceId === pieceId));
    const candidate = menu.candidates.find(row => row.actionType === actionType && (!pieceId || row.pieceId === pieceId)
      && (actionType !== 'choose_first_actor' || row.sourceAction.chosenFirstActorSideKey === (state.phase === 'movement' ? 'player1' : state.firstPlayerSideKey)));
    assert.ok(domain || candidate, JSON.stringify({ revision: h.stateRevision, actionType, pieceId,
      domains: menu.parameterDomains.map(row => row.actionType), finite: menu.candidates.map(row => row.actionType) }));
    const result = await native.commit({ roomId, credential: seats[state.activeSideKey ?? state.firstPlayerSideKey],
      operationKey: 'signed-' + h.stateRevision, kind: domain ? 'parameterized' : 'finite',
      select: domain ? row => row.domainId === domain.domainId : row => row.action.actionType === actionType
        && (!pieceId || row.action.pieceId === pieceId)
        && (actionType !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === candidate.sourceAction.chosenFirstActorSideKey),
      parameters: () => parameters(domain) });
    console.log(JSON.stringify({ revision: (await head()).stateRevision, actionType }));
    return result;
  }
  let revision = 0;
  if (resume) {
    const h = await head();
    assert.ok([17, 22].includes(h.stateRevision));
    revision = h.stateRevision;
    assert.equal(h.envelope.state.phase, 'cleanup');
    assert.equal(h.envelope.state.pendingPsionicTransferEffects.length, routes.length);
    assert.equal(h.envelope.state.log.at(-1).action.actionType, revision === 17 ? 'check_mission_end_game' : begin);
  } else {
    await act('resolve_mission_start_of_round');
    await act('choose_first_actor');
    for (const route of routes) {
      assert.equal((await head()).envelope.state.activeSideKey, route.sideKey);
      await act(route.type, { pieceId: route.pieceId, parameters: domain => ({
        coordinate: { xMilliInches: (route.x + 6) * 1000, yMilliInches: route.y * 1000 },
        paymentCardInstanceIds: domain.parameterSchema.paymentCardInstanceIds.choices[0],
      }) });
      await act('finish_activation', { pieceId: route.pieceId });
    }
    for (let step = 0; step < 12; step++) {
      const h = await head();
      if (h.envelope.state.phase === 'cleanup') break;
      await act(legal(h).candidates.some(row => row.actionType === 'choose_first_actor') ? 'choose_first_actor' : 'pass');
    }
    assert.equal((await head()).envelope.state.phase, 'cleanup');
    for (const action of ['determine_current_product_mission_marker_control', 'score_mission', 'check_mission_end_game']) await act(action);
  }
  if (revision < 18) await act('resolve_current_product_end_of_round_effects');
  const before = (await head()).envelope.state;
  assert.equal(before.currentProductMatchLifecycle.step, 'round_end_choices');
  assert.equal(before.pendingPsionicTransferEffects.length, 2);
  for (const route of routes.slice().sort((a, b) => Number(b.sideKey === before.firstPlayerSideKey) - Number(a.sideKey === before.firstPlayerSideKey))) {
    const current = (await head()).envelope.state;
    const effect = current.pendingPsionicTransferEffects.find(row => row.sourcePieceId === route.pieceId);
    const token = current.board.tokens.find(row => row.tokenId === effect.tokenId);
    assert.equal(token.tokenKind, route.tokenKind);
    const choice = originalV26 && route.tokenKind === 'ravager_burrow' ? 'skip' : 'place';
    choices.push({ sideKey: route.sideKey, pieceId: route.pieceId, definitionId: route.definitionId, tokenId: token.tokenId,
      tokenKind: token.tokenKind, baseDiameterMm: token.baseDiameterMm, choice });
    if (current.resolvedPsionicTransferRoundEnd?.some(row => row.effectHash === effect.effectHash)) continue;
    assert.equal(current.activeSideKey, route.sideKey);
    if (!current.pendingPsionicTransferRoundEnd) await act(begin, { pieceId: route.pieceId });
    const actor = pieceFor(current, route.pieceId);
    const formation = radius => actor.models.map((model, index) => {
      const angle = 2 * Math.PI * index / actor.models.length;
      return { modelId: model.id, xMilliInches: Math.round(token.coordinate.x * 1000 + radius * Math.cos(angle)),
        yMilliInches: Math.round(token.coordinate.y * 1000 + radius * Math.sin(angle)) };
    });
    const placeAt = radius => ({ choice: 'place', placementPlan: { leadingModelId: actor.models[0].id, placements: formation(radius) } });
    if (choice === 'skip') {
      const selectionState = (await head()).envelope.state;
      assert.throws(() => bound.runtime.queryDeepTunnelRoundEndPlacement(selectionState, actor.id, placeAt(2800)),
        /MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED/u);
      assert.throws(() => bound.runtime.queryDeepTunnelRoundEndPlacement(selectionState, actor.id, placeAt(2000)),
        /TOKEN_MODEL_END_OVERLAP_PROHIBITED/u);
    }
    await act(choose, { pieceId: route.pieceId, parameters: () => choice === 'place' ? placeAt(2800) : { choice } });
    const placed = pieceFor((await head()).envelope.state, route.pieceId);
    assert.deepEqual(placed.models.map(model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000),
      yMilliInches: Math.round(model.yInches * 1000) })), choice === 'place' ? formation(2800)
      : actor.models.map(model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000),
        yMilliInches: Math.round(model.yInches * 1000) })));
    await act(complete);
  }
  await act(cleanup);
  final = await head();
  const state = final.envelope.state;
  assert.equal(state.currentProductMatchLifecycle.step, 'determine_initiative');
  assert.deepEqual(state.pendingPsionicTransferEffects, []);
  assert.ok(choices.every(row => !state.board.tokens.some(token => token.tokenId === row.tokenId)));
} finally { native.close(); }

const cold = bound.open({ readOnly: true });
try {
  await cold.restoreDependencies(roomId, bound.authority);
  const bundle = await cold.store.loadReplayBundle(roomId);
  const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  assert.ok(journal.every(receipt => receipt.refereeSignature));
  for (const [index, choice] of choices.entries()) {
    const paid = journal.find(receipt => receipt.events.some(event => event.pieceId === choice.pieceId && event.tokenId === choice.tokenId
      && event.resourceType === routes.find(route => route.pieceId === choice.pieceId).payment && event.resourceCost === 1));
    assert.ok(paid);
    assert.equal(paid.applyingSeatKey, choice.sideKey);
    const placed = journal.filter(receipt => receipt.events.some(event => event.type === 'psionic_transfer_round_end_choice_resolved'))[index];
    assert.equal(placed.applyingSeatKey, choice.sideKey);
    assert.ok(placed.events.some(event => event.tokenId === choice.tokenId && event.choice === choice.choice));
    Object.assign(choice, { paidRevision: paid.postStateRevision, placementRevision: placed.postStateRevision, resourceCost: 1 });
  }
  const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
  assert.equal(replay.ok, true);
  assert.deepEqual(replay.envelope, final.envelope);
  const result = {
    schema: 'starcraft_tmg_wave4_shared_token_round_end_v1', status: 'passed_scoped',
    abilityScope, roomId, directoryRef: path.relative(root, directory),
    releaseId: inputs.context.manifest.releaseId, sourceHash: inputs.context.manifest.manifestHash,
    sourceBundleHash: source.bundleHash, choices, signedActions: final.stateRevision, stateHash: final.envelope.stateHash,
    coldReplayVerified: true, sourceHeldDefinitions: 39, newGameAtoms: 0, fullMatchAdmission: false, modelCalls: 0,
  };
  const evidenceFile = originalV26 ? 'token-round-end-native-v26.public.json' : 'token-round-end-native.public.json';
  await atomicWrite(path.join(root, 'docs/development/wave4/evidence', evidenceFile), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { cold.close(); }
