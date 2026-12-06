import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseResolverV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = 'build/ticket-28-wave2-capabilities-20261113-v1/tank-template-coverage';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, directory, 'releases.sqlite') });
const output = { sourceRef: directory + '/query-checkpoint.json', nativeCheckpointUnmodified: true,
  usesProductFactory: true, paidCalls: 0 };
try {
  const context = await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
    releaseId: 'wave3-u83-c84-r50-tank-template-coverage-v1', purpose: 'ability_component' });
  const state = (await read(output.sourceRef)).envelope.state;
  const selection = await read('build/ticket-28-wave2-capabilities-20261113-v1/tank-spatial/selection.json');
  const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
    definitionIds: selection.definitionIds, spatialState: state, includeRanged: true });
  assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
  const request = { queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon',
    primaryTargetUnitId: 'opponent-marines', primaryTargetModelId: 'opponent-marines-model-1' };
  assert.deepEqual(runtime.query(state, request), await read(directory + '/query.json'));
  assert.ok(runtime.enumerate(state, { sideKey: 'player1' }).unsupportedDiagnostics
    .some(row => row.disabledReason === 'OFFICIAL_TEMPLATE_DAMAGE_RUNTIME_REQUIRED'));
  // The factory must own its source binding even if its original input object
  // is changed and rehashed after construction.
  const asset = state.officialBlastTemplateGeometryAsset;
  asset.semanticVersion = '2.0.2';
  const { assetHash, ...body } = asset;
  asset.assetHash = hash(body);
  assert.throws(() => runtime.query(state, request), /BLAST_TEMPLATE_GEOMETRY_BINDING_STALE/);
  output.status = 'passed';
  output.validCoverageUnchanged = true;
  output.mutatedConstructorInputRejected = true;
} catch (error) {
  output.status = 'failed';
  output.error = error.message;
  process.exitCode = 1;
} finally {
  store.close();
}
const filename = process.argv.includes('--fixed') ? 'source-ownership-green.json' : 'source-ownership-red.json';
await atomicWrite(path.join(root, directory, filename), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output));
