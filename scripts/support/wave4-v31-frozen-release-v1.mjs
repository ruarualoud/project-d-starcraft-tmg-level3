import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { hashStarcraftTmgContract } from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import { verifyOfficialReleaseManifestV2 } from '../../packages/source-data/official-release-context-v2.mjs';

export async function loadWave4V31FrozenReleaseV1(root) {
  const directory = 'content/source-releases/wave4-20261127';
  const bytes = await readFile(path.join(root, directory, 'human-bot-v31-runtime.json.gz'));
  const { payload, payloadHash } = JSON.parse(gunzipSync(bytes));
  assert.equal(hashStarcraftTmgContract(payload), payloadHash, 'WAVE4_V31_RUNTIME_HASH_MISMATCH');
  const { manifest, resources, ...selection } = payload;
  verifyOfficialReleaseManifestV2(manifest);
  assert.equal(manifest.manifestHash, '0adde6a6f9123bc148cba76ad07808f5607fe0794b74a5a6d12286a6ef493aa2');
  const read = async ref => JSON.parse(await readFile(path.join(root, ref), 'utf8'));
  const [dataset, snapshot, historicalDataset, firebatBaseSource] = await Promise.all([
    manifest.source.datasetRef, manifest.source.snapshotRef, `${directory}/compatibility/wave3-dataset.json`,
    `${directory}/firebat-product-20261128/unit-base-source.json`,
  ].map(read));
  assert.equal(dataset.datasetHash, manifest.source.datasetHash);
  assert.equal(snapshot.snapshotHash, manifest.source.snapshotHash);
  return { ...selection, dataset, snapshot, historicalDataset, firebatBaseSource, read,
    context: { manifest, resources, dataset, snapshot, allowEngineeringEstimatedGeometry: true } };
}
