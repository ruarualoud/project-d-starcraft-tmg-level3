import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseResolverV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const relative = 'build/ticket-28-wave2-capabilities-20261113-v1/tank-template-attack';
const directory = path.join(root, relative);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
const context = await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
  releaseId: 'wave3-u83-c84-r50-tank-template-attack-v1', purpose: 'ability_component' });
store.close();
const authority = await read(relative + '/authority.json');
const selection = await read('build/ticket-28-wave2-capabilities-20261113-v1/tank-spatial/selection.json');
const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds,
  spatialState: authority.state, includeRanged: true, includeTemplateAttacks: true });
const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite',
  rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
const roomId = 'wave2-tank-template-attack';
try {
  const credentials = await native.create(roomId, authority);
  const before = await native.store.loadRoom(roomId);
  const bundle = await native.store.loadReplayBundle(roomId);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  const first = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, 1) });
  assert.equal(first.ok, true, JSON.stringify(first));
  assert.deepEqual(first.envelope, (await read(relative + '/main-checkpoint.json')).envelope);
  const owner = first.envelope.state.activeSideKey;
  const legal = native.engine.legalSpace(first.envelope, { internalServerAuthority: true, sideKey: owner });
  assert.ok(legal.parameterDomains.every(row => row.actionType === 'choose_blast_template_casualties'));
  assert.equal(legal.parameterDomains.length, 1);
  const replay = await native.room.replayRoom({ roomId, seatToken: credentials.player1.seatToken });
  assert.equal(replay.ok, true, JSON.stringify(replay));
  assert.equal(replay.matchesCurrent, true);
  const after = await native.store.loadRoom(roomId);
  assert.deepEqual(after.envelope, before.envelope);
  assert.equal(after.privateJournalSequence, before.privateJournalSequence);
  const result = { status: 'passed', independentProcess: true, mainPendingReceiptReplayedExactly: true,
    pendingCasualtyOwner: owner, mainResolutionHash: first.envelope.state.pendingOfficialBlastTemplateAttack
      .currentChance.resolution.resolutionHash,
    finalReceiptCount: replay.receiptCount, finalRevision: after.stateRevision,
    finalReplayMatchesCurrent: true, nativeRoomUnchanged: true, paidCalls: 0 };
  await atomicWrite(path.join(directory, 'independent-cold-replay.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { native.close(); }
