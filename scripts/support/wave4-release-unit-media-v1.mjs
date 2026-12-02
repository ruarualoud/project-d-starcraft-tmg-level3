import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadWave4GameMediaPackV1 } from './wave4-game-media-pack-v1.mjs';

export async function createWave4ReleaseUnitMediaV1({ root, inputs, gameMediaDirectory, roomReleaseBinding }) {
  const { context, dataset, historicalDataset, firebatBaseSource } = inputs;
  const { ref, byteLength, byteHash } = firebatBaseSource.productImage;
  const bytes = await readFile(path.join(root, ref));
  assert.equal(bytes.length, byteLength);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), byteHash);
  const photoPath = `/starcraft-tmg-level3/media/v1/firebat-product-${byteHash}.png`;
  const photo = { status: 'reviewed_product_photo', path: photoPath, byteHash };
  const baseReleaseId = context.manifest.releaseId;
  const releaseId = roomReleaseBinding?.releaseId ?? baseReleaseId;
  const { datasetHash } = dataset;
  if (roomReleaseBinding) {
    const authoredPrefix = baseReleaseId + '-authored-simulation-';
    assert.equal(roomReleaseBinding.normalizedDatasetHash, datasetHash, 'WAVE4_MEDIA_ROOM_DATASET_MISMATCH');
    assert.ok(releaseId === baseReleaseId || (typeof releaseId === 'string' && releaseId.startsWith(authoredPrefix)
      && /^[a-f0-9]{12}$/u.test(releaseId.slice(authoredPrefix.length))), 'WAVE4_MEDIA_ROOM_RELEASE_MISMATCH');
  }
  const selected = context.resources.armyBuilder.catalogueSelection.selectedRecordKeys;
  const unitKeys = Object.keys(dataset.recordsByKey).filter(key => key.startsWith('army_units:'));
  const game = await loadWave4GameMediaPackV1(gameMediaDirectory, unitKeys);
  const units = Object.fromEntries(selected.filter(key => key.startsWith('army_units:')
    && !historicalDataset.recordsByKey[key] && !dataset.recordsByKey[key]?.payload?.frontUrl)
    .map(key => [key, key === firebatBaseSource.recordKey ? photo : { status: 'source_unavailable' }]));

  return function handleReleaseUnitMedia({ pathname, method, query }) {
    if (method !== 'GET') return null;
    if (pathname === '/starcraft-tmg-level3/media/v1/release-units') {
      if (query.get('releaseId') !== releaseId || query.get('datasetHash') !== datasetHash) {
        return { status: 404, response: { ok: false, reason: 'WAVE4_MEDIA_RELEASE_MISMATCH' } };
      }
      return { status: 200, response: { ok: true, releaseId, datasetHash, units, gameMedia: Object.fromEntries(game.unitMedia) } };
    }
    if (pathname === photoPath) {
      return { status: 200, rawBody: bytes, headers: { 'content-type': 'image/png', 'content-length': byteLength,
        'cache-control': 'public, max-age=31536000, immutable' } };
    }
    const asset = game.assets.get(pathname);
    if (asset) return { status: 200, rawBody: asset.bytes, headers: { 'content-type': asset.mime,
      'content-length': asset.bytes.length, 'cache-control': 'private, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff' } };
    return null;
  };
}
