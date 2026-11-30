import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { verifyOfficialBattlefieldTokenV1 } from '../packages/rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-placement-'));
const results = [];
for (const purchased of [true, false]) {
  const kind = purchased ? 'purchased' : 'unpurchased';
  const roomId = `wave4-fire-wall-${kind}-${path.basename(directory)}`;
  const caseDirectory = path.join(directory, kind);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true,
    upgrades: purchased ? [{ upgradeName: 'Incinerator Gauntlets' }] : [] });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: caseDirectory });
  const room = bound.open();
  let final;
  try {
    const credentials = await room.create(roomId, bound.authority);
    const load = () => room.store.loadRoom(roomId);
    for (const actionType of ['resolve_mission_start_of_round', 'choose_first_actor']) {
      const before = await load();
      const state = before.envelope.state;
      await room.commit({ roomId, credential: credentials[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: actionType, kind: 'finite', select: row => row.action.actionType === actionType
          && (actionType !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    }
    const before = await load();
    const state = before.envelope.state;
    assert.equal(state.phase, 'movement');
    assert.equal(state.activeSideKey, 'player1');
    const menu = sideKey => bound.runtime.enumerate(state, { sideKey, matchBinding: before.envelope.matchBinding });
    const domain = menu('player1').parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    assert.equal(Boolean(domain), purchased);
    assert.ok(!menu('player2').parameterDomains.some(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID));
    if (purchased) {
      const raw = domain.sourceDomain || domain;
      assert.equal(raw.constraints.fireWall.baseWidthMm, 100);
      assert.equal(raw.constraints.fireWall.baseDepthMm, 40);
      const payment = raw.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1);
      assert.ok(payment?.length);
      const parameters = (x, y, rotationDegrees = 30, paymentCardInstanceIds = payment) => ({
        activeUnitId: 'firebat', paymentCardInstanceIds,
        positions: [{ xMilliInches: x, yMilliInches: y, rotationDegrees }],
      });
      for (const [input, reason] of [[parameters(12000, 12000), /FIRE_WALL_POSITION_OCCUPIED/u],
        [parameters(41000, 20000), /FIRE_WALL_OUT_OF_RANGE/u],
        [parameters(100, 100), /BATTLEFIELD_TOKEN_COORDINATE_INVALID/u],
        [parameters(16600, 15600, 30, []), /PAYMENT/u]]) {
        assert.throws(() => bound.runtime.instantiate(state, domain, input), reason);
      }
      assert.equal((await load()).envelope.stateHash, before.envelope.stateHash);
      const result = await room.commit({ roomId, credential: credentials.player1, operationKey: 'set-fire-wall',
        select: row => row.domainId === domain.domainId, parameters: () => parameters(16600, 15600) });
      assert.equal(result.idempotentReplayVerified, true);
      const changed = (await load()).envelope.state;
      const tokens = changed.board.tokens.filter(token => token.tokenKind === 'fire_wall');
      assert.equal(tokens.length, 1);
      const [token] = tokens;
      verifyOfficialBattlefieldTokenV1(token, changed.officialBattlefieldTokenMarkerRegistry);
      assert.deepEqual([token.baseWidthMm, token.baseDepthMm, token.baseRotationDegrees], [100, 40, 30]);
      assert.equal(token.createdByPieceId, 'firebat');
      const binding = changed.officialBattlefieldAssetBindings.find(row => row.assetId === token.tokenId);
      assert.equal(binding?.assetHash, token.tokenHash);
      assert.equal(binding.sourceDefinitionId, OFFICIAL_INCINERATOR_GAUNTLETS_ID);
      assert.equal(changed.cardResources.player1.find(row => row.cardInstanceId === payment[0]).readiness, 'exhausted');
      assert.deepEqual(changed.pieces.find(piece => piece.id === 'firebat').models,
        state.pieces.find(piece => piece.id === 'firebat').models);
      assert.ok(!bound.runtime.enumerate(changed, { sideKey: 'player1' }).parameterDomains
        .some(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID));
    }
    final = await load();
  } finally {
    room.close();
  }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    assert.equal(journal.length, purchased ? 3 : 2);
    const events = journal.flatMap(row => row.events);
    assert.equal(events.filter(event => event.type === 'battlefield_asset_created' && event.assetKind === 'fire_wall').length, purchased ? 1 : 0);
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.equal(replay.ok, true);
    assert.deepEqual(replay.envelope, final.envelope);
    results.push({ roomId, directoryRef: path.relative(root, caseDirectory), purchased, signedActions: journal.length,
      actualPaidPlacement: purchased, coldReplay: true, stateHash: final.envelope.stateHash });
  } finally {
    cold.close();
  }
}
const report = { schema: 'starcraft_tmg_wave4_fire_wall_placement_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, officialProductDimensionsMillimetres: [100, 40],
  contourAuthority: 'engineering_ellipse_from_product_photo', geometryNegativeCases: 3,
  wrongSeatNoChoice: true, noFreePayment: true, sameRoundReuseRejected: true,
  triggeredDamageAndMovementSuccessorsVerified: false, sourceHeldDefinitions: 39, fullMatchAdmission: false, results };
await atomicWrite(path.join(root, 'docs/development/wave4/evidence/fire-wall-placement.public.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
