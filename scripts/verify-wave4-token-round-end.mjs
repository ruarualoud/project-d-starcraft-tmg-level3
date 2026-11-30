import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { compileWave4PvpDataCandidate, createWave4PvpCocoonStandardRosters,
  createWave4PvpFireWallTokenSkirmishRosters, createWave4PvpRosterCandidates } from './compile-wave4-pvp-data-candidate.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY }
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { prepareOfficialSkirmish500EngineeringOpeningV1 }
  from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import { createWave4PvpScopedTableV1, WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE, WAVE4_TOKEN_ROUND_END_DEFINITIONS,
  WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE, WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE }
  from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { fillWave4NativeFormUiV1 } from './support/wave4-native-form-ui-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { createStarcraftTmgLevel3HttpAdapter, STARCRAFT_TMG_LEVEL3_API_PREFIX } from '../packages/http-adapter/handler-v1.mjs';
import { createRosterWorkspaceServerV1 } from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [inputs, setups] = await Promise.all([
  compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true, includeReviewedBurrow: true }),
  loadWave3HumanMatchSetupsV1(root),
]);
const fireWallRoundEnd = process.argv.includes('--fire-wall-round-end');
const fireWallProbe = fireWallRoundEnd || process.argv.includes('--fire-wall-probe');
const fireWallLethal = process.argv.includes('--fire-wall-lethal');
const fireWallReplan = process.argv.includes('--fire-wall-replan');
const fireWallWatchers = process.argv.includes('--fire-wall-watchers');
const setup = setups.find(row => row.scale === (fireWallReplan ? 'Skirmish' : 'Standard'));
const candidates = fireWallReplan ? createWave4PvpFireWallTokenSkirmishRosters({ watchers: fireWallWatchers })
  : createWave4PvpCocoonStandardRosters();
if (fireWallProbe && !fireWallReplan) candidates[0] = createWave4PvpRosterCandidates({ siegeTemplateDemo: true, fireWallDemo: true })
  .find(row => row.sideKey === 'player1' && row.scaleId === 'Standard');
const recipes = Object.fromEntries(candidates.map(row => [row.sideKey, {
  factionRecordKey: row.factionRecordKey, tacticalCardRecordKeys: row.tacticalCardRecordKeys,
  units: row.units.map(({ upgrades, ...unit }) => ({ ...unit, upgradeNames: upgrades.map(upgrade => upgrade.upgradeName) })),
}]));
const runPrefix = path.join(root, 'build/wave4-web/token-round-end-');
const resume = process.argv.find(arg => arg.startsWith('--resume-round-end='))?.slice('--resume-round-end='.length);
const webRoot = process.argv.find(arg => arg.startsWith('--web='))?.slice('--web='.length);
const originalV26 = process.argv.includes('--v26');
assert.ok(!webRoot || !resume && !originalV26 && path.resolve(webRoot).startsWith(path.join(root, 'build/wave4-web') + path.sep));
assert.ok(!fireWallProbe || !originalV26 && (!webRoot || fireWallRoundEnd));
assert.ok(!fireWallLethal || fireWallRoundEnd && !webRoot && !resume);
assert.ok(!fireWallReplan || fireWallRoundEnd && !fireWallLethal && !resume);
assert.ok(!fireWallWatchers || fireWallReplan);
const abilityScope = originalV26 ? WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE
  : fireWallRoundEnd ? WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE : WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE;
const directory = resume ? path.resolve(root, resume) : await fs.mkdtemp(runPrefix);
assert.ok(directory.startsWith(runPrefix) && /^token-round-end-[a-z0-9]{6}$/iu.test(path.basename(directory)));
const roomId = webRoot ? 'product-wave4-pvp-' + randomUUID() : 'wave4-' + path.basename(directory);
const prepareOpening = fireWallReplan ? prepareOfficialSkirmish500EngineeringOpeningV1 : prepareOfficialStandardEngineeringOpeningV1;
const opening = prepareOpening({
  releaseContext: inputs.context, dataset: inputs.dataset, snapshot: inputs.snapshot, roomId, recipes,
  mapConfiguration: wave3HumanMapConfiguration(setup), deploymentRecordKey: setup.deploymentRecordKey,
  missionRecordKey: fireWallReplan ? 'faction_cards:mission_hold_position__skirmish_' : 'faction_cards:mission_hold_position',
  ...(fireWallReplan ? {} : { armySpendPolicy: OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY }),
});
opening.board.terrain = [];
const scene = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope });
const source = scene.state.officialPsionicTransferSourceBundle;
const routes = [
  { recordKey: fireWallWatchers ? 'army_units:nerazim_watchers__adept_' : 'army_units:adept',
    sideKey: 'player1', tokenKind: 'shade', type: 'set_psionic_transfer_shade',
    definitionId: WAVE4_TOKEN_ROUND_END_DEFINITIONS[fireWallWatchers ? 'watchers' : 'adept'], x: 10, y: 10, payment: 'PE' },
  { recordKey: 'army_units:ravager', sideKey: 'player2', tokenKind: 'ravager_burrow', type: 'set_deep_tunnel_burrow',
    definitionId: WAVE4_TOKEN_ROUND_END_DEFINITIONS.ravager, x: 37, y: 23, payment: 'BM' },
];
if (fireWallProbe) {
  routes.splice(fireWallReplan ? 1 : 0, 1);
  Object.assign(routes[0], { sideKey: 'player2', x: 10, y: 10 });
}
assert.deepEqual(source.definitions.map(row => row.definitionId).sort(), [
  ...routes.map(row => row.definitionId), ...(fireWallWatchers ? [WAVE4_TOKEN_ROUND_END_DEFINITIONS.farsight] : []),
].sort());
const blocked = inputs.inventory.definitions.filter(row => row.sourceHolds.length);
assert.equal(blocked.length, 39);
assert.ok(blocked.every(row => !scene.sourceDefinitionIds.includes(row.definitionId)));
assert.equal(scene.characteristicRuntimeDefinitionIds.includes(WAVE4_TOKEN_ROUND_END_DEFINITIONS.ravagerSquadron), !originalV26 && !fireWallReplan);
const firebat = fireWallProbe ? { recordKey: 'army_units:firebat', sideKey: 'player1', x: 26, y: 10 } : null;
for (const route of firebat ? [firebat, ...routes] : routes) {
  const actor = scene.state.pieces.find(piece => piece.sideKey === route.sideKey && piece.officialUnitRecordKey === route.recordKey);
  route.pieceId = actor.id;
  Object.assign(actor, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', xInches: route.x, yInches: route.y });
  const spacing = Math.max(...actor.models.map(model => Math.max(model.baseWidthInches, model.baseDepthInches))) + 0.4;
  for (const [index, model] of actor.models.entries()) {
    Object.assign(model, { isOnField: true, xInches: route.x + (index % 2) * spacing,
      yInches: route.y + Math.floor(index / 2) * spacing });
  }
  if ((fireWallLethal || fireWallReplan) && route !== firebat) {
    assert.equal(actor.models.length > 1, fireWallReplan);
    const [model] = actor.models;
    actor.statuses = actor.statuses.filter(status => status !== 'Shielded');
    actor.firstModelShieldCapacityApplied = false;
    actor.damageMarker = model.remainingWounds - 1;
    Object.assign(model, { damage: actor.damageMarker, remainingWounds: 1 });
  }
  const reserve = scene.state.reserveManifestBySide?.[route.sideKey]?.find(row => row.pieceId === actor.id);
  if (reserve) reserve.deploymentStatus = 'deployed';
}
declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
const scenario = { ...scene.scenario, kind: 'wave4_shared_token_round_end', declaredOnTableOpening: true, declaredTerrainEmpty: true,
  ...(fireWallLethal || fireWallReplan ? { declaredTokenLeadingFirstModelRemainingWounds: 1 } : {}) };
const bound = await bindWave4TurretRoom({ inputs, ...scene, directory, scenario, humanConfirmed: true });
assert.equal(bound.runtime.descriptor.engineeringRoundScope.tokenRoundEndPolicyHash,
  scene.state.officialPsionicTransferRoundEndPolicy.policyHash);
const native = bound.open();
let final;
let browser;
let server;
let wallWitness;
const webActions = [];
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
  const pages = new Map();
  const recover = async (page, side) => {
    const { recovery } = await native.room.issueSeatRecovery({ roomId, seatToken: seats[side].seatToken });
    await page.goto('about:blank');
    const exchange = page.waitForResponse(row => row.url().endsWith('/recovery-exchange') && row.request().method() === 'POST');
    await page.goto(server.origin + '/room/' + roomId + '#recovery=' + encodeURIComponent(recovery.recoveryToken));
    const { credential } = (await (await exchange).json()).result;
    assert.equal(credential.seatKey, side);
    seats[side] = credential;
    await page.getByTestId('battlefield-map-contract-v1').waitFor();
  };
  if (webRoot) {
    const adapter = createStarcraftTmgLevel3HttpAdapter({ roomRuntime: native.room, assetRoot: root });
    server = await createRosterWorkspaceServerV1({ root, webRoot: path.resolve(webRoot), dataDirectory: directory,
      lazyWorkspace: true, port: 0, liveEnabled: false,
      productHandler: request => request.pathname.startsWith(STARCRAFT_TMG_LEVEL3_API_PREFIX + '/') ? adapter.handle(request) : null });
    browser = await chromium.launch({ headless: true,
      ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) });
    for (const [side, width] of [['player1', 1500], ['player2', 390]]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(240000);
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === server.origin || ['data:', 'blob:'].includes(url.protocol) ? route.continue() : route.abort();
      });
      pages.set(side, page);
    }
  }
  async function applyThroughForm(before, domain, intent) {
    const { state, stateHash } = before.envelope;
    const sideKey = state.activeSideKey;
    const page = pages.get(sideKey);
    const responseFor = endpoint => page.waitForResponse(row =>
      row.url().endsWith('/' + endpoint) && row.request().method() === 'POST');
    await recover(page, sideKey);
    await page.getByRole('button', { name: /^(行动|Actions)$/u }).click();
    const loaded = responseFor('legal-space');
    await page.getByRole('button', { name: 'Load LegalSpace', exact: true }).click();
    const { legalSpace } = (await (await loaded).json()).result;
    const publicDomain = legalSpace.parameterDomains.find(row => row.actionType === domain.actionType
      && row.pieceId === domain.pieceId && row.definitionId === domain.definitionId);
    assert.ok(publicDomain, 'The active seat did not receive the token parameter domain');
    await page.getByTestId('native-domain-' + publicDomain.domainId).getByRole('button', { name: '设置行动', exact: true }).click();
    const form = page.getByTestId('native-action-form');
    const fields = await fillWave4NativeFormUiV1(form, publicDomain, intent, state, { wave4Pvp: true });
    const dimensions = await form.evaluate(el => ({ clientWidth: el.clientWidth, scrollWidth: el.scrollWidth }));
    assert.ok(dimensions.scrollWidth <= dimensions.clientWidth + 1);
    const previewResponse = responseFor('preview');
    await form.getByRole('button', { name: '预览此行动', exact: true }).click();
    const response = await previewResponse;
    assert.deepEqual(response.request().postDataJSON().proposal.parameters, intent);
    const preview = (await response.json()).result;
    assert.equal(preview.ok, true, preview.reason || preview.message);
    assert.equal(preview.preview.core.confirmationPolicy.requiresExplicitHuman, true);
    assert.equal((await head()).envelope.stateHash, stateHash);
    const applied = responseFor('apply');
    await page.getByRole('button', { name: '确认并应用', exact: true }).click();
    const result = (await (await applied).json()).result;
    assert.equal(result.ok, true, result.reason || result.message);
    const after = await head();
    assert.equal(after.stateRevision, before.stateRevision + 1);
    webActions.push({ actionType: domain.actionType, sideKey, revision: after.stateRevision,
      viewportWidth: page.viewportSize().width, ...dimensions, ...fields });
    return result;
  }
  async function act(actionType, { pieceId, definitionId, parameters = () => ({}) } = {}) {
    const h = await head();
    const state = h.envelope.state;
    const menu = legal(h);
    const domain = menu.parameterDomains.find(row => row.actionType === actionType && (!pieceId || row.pieceId === pieceId)
      && (!definitionId || row.definitionId === definitionId));
    const candidate = menu.candidates.find(row => row.actionType === actionType && (!pieceId || row.pieceId === pieceId)
      && (actionType !== 'choose_first_actor' || row.sourceAction.chosenFirstActorSideKey === (state.phase === 'movement' ? 'player1' : state.firstPlayerSideKey)));
    assert.ok(domain || candidate, JSON.stringify({ revision: h.stateRevision, actionType, pieceId,
      domains: menu.parameterDomains.map(row => row.actionType), finite: menu.candidates.map(row => row.actionType) }));
    const webFormAction = actionType === choose || routes.some(route => route.type === actionType)
      || definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID;
    const result = webRoot && webFormAction ? await applyThroughForm(h, domain, parameters(domain))
      : await native.commit({ roomId, credential: seats[state.activeSideKey ?? state.firstPlayerSideKey],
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
    assert.ok((fireWallProbe ? [19] : [17, 22]).includes(h.stateRevision));
    revision = h.stateRevision;
    assert.equal(h.envelope.state.phase, 'cleanup');
    assert.equal(h.envelope.state.pendingPsionicTransferEffects.length, routes.length);
    assert.equal(h.envelope.state.log.at(-1).action.actionType, revision === 17 ? 'check_mission_end_game' : begin);
  } else {
    await act('resolve_mission_start_of_round');
    await act('choose_first_actor');
    if (firebat) {
      await act('resolve_characteristic_status_ability', { pieceId: firebat.pieceId,
        definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, parameters: domain => {
        return { activeUnitId: firebat.pieceId,
          paymentCardInstanceIds: domain.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
          positions: [{ xMilliInches: fireWallReplan ? 22000 : 22800, yMilliInches: 10000, rotationDegrees: 0 }] };
      } });
      await act('finish_activation', { pieceId: firebat.pieceId });
    }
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
  assert.equal(before.pendingPsionicTransferEffects.length, routes.length);
  for (const route of routes.slice().sort((a, b) => Number(b.sideKey === before.firstPlayerSideKey) - Number(a.sideKey === before.firstPlayerSideKey))) {
    const current = (await head()).envelope.state;
    const effect = current.pendingPsionicTransferEffects.find(row => row.sourcePieceId === route.pieceId);
    const token = current.board.tokens.find(row => row.tokenId === effect.tokenId);
    assert.equal(token.tokenKind, route.tokenKind);
    const choice = originalV26 && route.tokenKind === 'ravager_burrow' ? 'skip' : 'place';
    choices.push({ sideKey: route.sideKey, pieceId: route.pieceId, definitionId: route.definitionId, tokenId: token.tokenId,
      tokenKind: token.tokenKind, baseDiameterMm: token.baseDiameterMm, choice: fireWallLethal ? 'cancelled' : choice });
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
    if (fireWallProbe) {
      const selection = await head();
      const domain = legal(selection).parameterDomains.find(row => row.actionType === choose && row.pieceId === actor.id);
      const wall = selection.envelope.state.board.tokens.find(row => row.tokenKind === 'fire_wall');
      assert.ok(domain && wall);
      let intent = bound.runtime.instantiate(selection.envelope.state, domain, placeAt(2800)).action;
      while (intent && !intent.fireWallThreat) intent = intent.sourceAction;
      assert.ok(intent?.fireWallThreat, 'A round-end Set within one inch must open Fire Wall before placing the unit');
      assert.deepEqual(intent.fireWallThreat.endpointModelIds, [actor.models[0].id]);
      wallWitness = { tokenId: wall.tokenId, firstRevision: selection.stateRevision + 1 };
    }
    if (choice === 'skip') {
      const selectionState = (await head()).envelope.state;
      assert.throws(() => bound.runtime.queryDeepTunnelRoundEndPlacement(selectionState, actor.id, placeAt(2800)),
        /MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED/u);
      assert.throws(() => bound.runtime.queryDeepTunnelRoundEndPlacement(selectionState, actor.id, placeAt(2000)),
        /TOKEN_MODEL_END_OVERLAP_PROHIBITED/u);
    }
    await act(choose, { pieceId: route.pieceId, parameters: () => choice === 'place' ? placeAt(2800) : { choice } });
    if (fireWallRoundEnd) {
      const held = await head(), waiting = held.envelope.state;
      assert.equal(waiting.pendingOfficialFireWallMovement.stage, 'damage');
      assert.deepEqual(pieceFor(waiting, actor.id).models, actor.models);
      assert.ok(!waiting.board.tokens.some(row => row.tokenId === wallWitness.tokenId));
      assert.ok(waiting.board.tokens.some(row => row.tokenId === token.tokenId));
      assert.equal(waiting.selectedRosterActivationWindow, undefined);
      for (let step = 0; step < 12; step++) {
        const h = await head();
        if (!h.envelope.state.pendingOfficialFireWallMovement) break;
        const menu = legal(h), stepDomain = menu.parameterDomains[0];
        const finite = menu.candidates.find(row => row.actionType === 'pass_reaction') || menu.candidates[0];
        assert.ok(stepDomain || finite, 'The shared round-end parent must expose its Fire Wall child');
        if (h.envelope.state.pendingOfficialFireWallMovement.stage === 'replan') {
          assert.ok(fireWallReplan);
          const revised = pieceFor(h.envelope.state, actor.id);
          assert.ok(revised.models[0].isDestroyed);
          const survivors = revised.models.filter(row => !row.isDestroyed).map(row => row.id);
          await act(choose, { pieceId: actor.id, parameters: () => ({ choice: 'place',
            placementPlan: { leadingModelId: survivors[0], placements: formation(2800).filter(row => survivors.includes(row.modelId)) } }) });
        } else if (stepDomain?.actionType === 'choose_automatic_hits_casualties' && fireWallReplan) {
          const casualty = h.envelope.state.pendingOfficialAutomaticHits.casualtyDomain;
          const selected = casualty.legalSelections.find(row => row.casualtyModelIds.includes(actor.models[0].id));
          assert.ok(selected);
          await act(stepDomain.actionType, { pieceId: stepDomain.pieceId,
            parameters: () => ({ casualtySelectionHash: selected.selectionHash }) });
        } else if (stepDomain) await act(stepDomain.actionType, { pieceId: stepDomain.pieceId,
          parameters: () => timingParameters(stepDomain.sourceDomain || stepDomain) });
        else await act(finite.actionType);
      }
      const afterWall = await head();
      assert.equal(afterWall.envelope.state.pendingOfficialFireWallMovement, undefined);
      assert.deepEqual(afterWall.envelope.state.cardResources, waiting.cardResources);
    }
    const placed = pieceFor((await head()).envelope.state, route.pieceId);
    if (fireWallRoundEnd) assert.equal(placed.isDestroyed, fireWallLethal);
    const survivors = new Set(placed.models.filter(row => !row.isDestroyed).map(row => row.id));
    const compared = fireWallReplan ? placed.models.filter(row => survivors.has(row.id)) : placed.models;
    assert.deepEqual(compared.map(model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000),
      yMilliInches: Math.round(model.yInches * 1000) })), choice === 'place' && !fireWallLethal
      ? formation(2800).filter(row => !fireWallReplan || survivors.has(row.modelId))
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
  for (const [side, page] of pages) await recover(page, side);
} finally {
  await browser?.close();
  await server?.close();
  native.close();
}

const cold = bound.open({ readOnly: true });
try {
  await cold.restoreDependencies(roomId, bound.authority);
  const bundle = await cold.store.loadReplayBundle(roomId);
  const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  assert.ok(journal.every(receipt => receipt.refereeSignature));
  if (fireWallRoundEnd) {
    const events = journal.flatMap(receipt => receipt.events);
    const trigger = events.findIndex(row => row.type === 'fire_wall_triggered_before_movement' && row.tokenId === wallWitness.tokenId);
    const damage = events.findIndex(row => row.type === 'automatic_hits_damage');
    const placed = events.findIndex(row => row.type === 'psionic_transfer_round_end_choice_resolved');
    const settledType = fireWallLethal ? 'fire_wall_round_end_set_cancelled'
      : fireWallReplan ? 'fire_wall_round_end_set_replan_required' : 'fire_wall_round_end_set_resumed';
    const settled = events.findIndex(row => row.type === settledType);
    assert.ok(trigger >= 0 && trigger < damage && damage < settled);
    if (fireWallLethal) {
      const removal = events.findIndex(row => row.type === 'psionic_transfer_source_destroyed_tokens_removed');
      assert.ok(damage < removal && removal < settled);
      assert.equal(placed, -1);
    } else if (fireWallReplan) assert.ok(settled < placed);
    else assert.ok(damage < placed && placed < settled);
    const hits = events[damage];
    const completion = events.find(row => row.type === 'automatic_hits_complete' && row.sourcePlanHash === hits.sourcePlanHash);
    assert.equal(completion.originalActivationPreserved, false);
    assert.equal(hits.stages.hits, 5);
    assert.equal(hits.stages.damagePerDie, 1);
    Object.assign(wallWitness, { hits: hits.stages.hits, totalDamage: hits.stages.totalDamage,
      casualties: hits.casualtyModelIds.length, resolution: fireWallLethal ? 'cancelled' : fireWallReplan ? 'replanned' : 'resumed',
      endpointModelIds: events[trigger].endpointModelIds, timing: 'outside_activation' });
  }
  if (webRoot) {
    assert.equal(webActions.length, fireWallRoundEnd && !fireWallReplan ? 3 : 4);
    for (const { revision, sideKey, actionType } of webActions) {
      const receipt = journal[revision - 1];
      assert.equal(receipt.applyingSeatKey, sideKey);
      assert.equal(receipt.action.actionType, actionType);
      assert.ok(receipt.confirmationProofHash);
    }
  }
  for (const [index, choice] of choices.entries()) {
    const paid = journal.find(receipt => receipt.events.some(event => event.pieceId === choice.pieceId && event.tokenId === choice.tokenId
      && event.resourceType === routes.find(route => route.pieceId === choice.pieceId).payment && event.resourceCost === 1));
    assert.ok(paid);
    assert.equal(paid.applyingSeatKey, choice.sideKey);
    if (fireWallLethal) {
      const cancelled = journal.find(receipt => receipt.events.some(event => event.type === 'fire_wall_round_end_set_cancelled'));
      assert.ok(cancelled);
      Object.assign(choice, { paidRevision: paid.postStateRevision, cancellationRevision: cancelled.postStateRevision, resourceCost: 1 });
      continue;
    }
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
    ...(fireWallRoundEnd ? { scale: setup.scale,
      budgetBySide: Object.fromEntries(Object.entries(final.envelope.state.armyCompositionUpgradeAuditsBySide)
        .map(([side, { armyResourceBudgetResult: { mineralSpent, mineralUnspent } }]) =>
          [side, { mineralBudget: mineralSpent + mineralUnspent, mineralSpent }])) } : {}),
    releaseId: inputs.context.manifest.releaseId, sourceHash: inputs.context.manifest.manifestHash,
    sourceBundleHash: source.bundleHash, choices, signedActions: final.stateRevision, stateHash: final.envelope.stateHash,
    ...(webRoot ? { webActions, twoSeatsRecovered: true } : {}),
    ...(wallWitness ? { fireWall: wallWitness } : {}),
    coldReplayVerified: true, sourceHeldDefinitions: 39, newGameAtoms: 0, fullMatchAdmission: false, modelCalls: 0,
  };
  const evidenceFile = fireWallRoundEnd ? `token-round-end-fire-wall-${fireWallLethal ? 'lethal' : fireWallReplan
    ? `${fireWallWatchers ? 'watchers-' : ''}replan-${webRoot ? 'web' : 'native'}` : webRoot ? 'web' : 'native'}.public.json`
    : webRoot ? 'token-round-end-web.public.json'
    : originalV26 ? 'token-round-end-native-v26.public.json' : 'token-round-end-native.public.json';
  await atomicWrite(path.join(root, 'docs/development/wave4/evidence', evidenceFile), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { cold.close(); }
