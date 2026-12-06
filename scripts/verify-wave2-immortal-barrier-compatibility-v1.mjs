import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const nestedOwner = process.argv.includes('--nested-owner');
const output = parent + (nestedOwner ? 'immortal-reaction-composition/' : 'immortal-barrier-attack/');
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const sources = nestedOwner ? [
  { name: 'immortal-barrier-attack', flags: { includeTargetReactions: true },
    checkpoints: ['declaration-checkpoint.json', 'priority-checkpoint.json', 'reaction-checkpoint.json', 'attack-checkpoint.json', 'checkpoint.json'] },
  { name: 'immortal-armour-reaction', flags: {
    includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true },
    checkpoints: ['hit-checkpoint.json', 'reaction-checkpoint.json', 'armour-checkpoint.json', 'checkpoint.json'] },
] : [
  { name: 'immortal-reaction-source', flags: {},
    checkpoints: ['priority-checkpoint.json', 'checkpoint.json'] },
  { name: 'immortal-armour-reaction', flags: {
    includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true },
  checkpoints: ['hit-checkpoint.json', 'reaction-checkpoint.json', 'armour-checkpoint.json', 'checkpoint.json'] },
];

async function openProduct() {
  const opened = [];
  try {
    for (const source of sources) {
      const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, source.name, 'releases.sqlite') });
      const resolver = createOfficialReleaseResolverV2({ store, loadArtifact: read });
      opened.push({ source, store, resolver });
    }
    return { opened, close() { opened.forEach(row => row.store.close()); } };
  } catch (error) {
    opened.forEach(row => row.store.close());
    throw error;
  }
}

const result = await runProductBoundaryCheck({
  directory: path.join(root, output, 'legacy-compatibility'),
  identity: { factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
    sourceRef: parent + (nestedOwner ? 'immortal-barrier-attack/compile.json' : 'immortal-reaction-source/compile.json'),
    contractVersion: nestedOwner ? 'T28-W3-07-nested-owner-old-reaction-replay-v1' : 'T28-W3-07-improved-barrier-old-reaction-replay-v1' },
  steps: [{ name: 'coldRecovery', repairRef: 'scripts/verify-wave2-immortal-barrier-compatibility-v1.mjs#standard-cold-recovery-gate', openProduct, check: async product => {
    const cases = [];
    for (const { source, resolver } of product.opened) {
      for (const id of ['use', 'decline']) {
        const prefix = parent + source.name + '/' + id + '/';
        const context = await resolver.resolve({ releaseId: 'wave3-u83-c84-r50-' + source.name + '-' + id + '-v1',
          purpose: 'ability_component' });
        const authority = await read(prefix + 'authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
          definitionIds: [], includeRanged: true, ...source.flags });
        assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const roomId = 'wave2-' + source.name + '-' + id;
          const before = await native.store.loadRoom(roomId);
          assert.ok(before);
          await native.restoreDependencies(roomId, authority);
          const bundle = await native.store.loadReplayBundle(roomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
            .map(row => row.payload.payload.receipt);
          let checked = 0;
          for (const name of source.checkpoints) {
            let checkpoint;
            try { checkpoint = await read(prefix + name); }
            catch (error) { if (error.code !== 'ENOENT') throw error; continue; }
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
              journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, checkpoint.envelope);
            checked++;
          }
          assert.ok(checked >= 2);
          assert.deepEqual(before.envelope, (await read(prefix + 'checkpoint.json')).envelope);
          assert.deepEqual(await native.store.loadRoom(roomId), before);
          cases.push({ source: source.name, id, revision: before.stateRevision, receipts: receipts.length,
            checkedCheckpoints: checked, descriptorUnchanged: true, replayExact: true, currentUnchanged: true });
        } finally { native.close(); }
      }
    }
    const ref = output + 'legacy-compatibility.json';
    await atomicWrite(path.join(root, ref), JSON.stringify({ cases,
      totalReceipts: cases.reduce((sum, row) => sum + row.receipts, 0), modelCalls: 0 }, null, 2) + '\n');
    return { evidenceRef: ref, checkpointRef: ref };
  } }],
});
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
