import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import path from 'node:path';
import { createInterface } from 'node:readline';

const [roomDirectory, artifactRoot] = process.argv.slice(2);
assert.ok(roomDirectory && artifactRoot, 'Usage: node scripts/verify-wave4-observer-media-v1.mjs <room-directory> <artifact-root>');
const observer = spawn(process.execPath, [path.join(import.meta.dirname, 'serve-dual-authored-room-observer-v1.mjs'),
  roomDirectory, '--artifact-root', artifactRoot], { stdio: ['ignore', 'pipe', 'inherit'] });
const stopped = once(observer, 'exit');
const output = createInterface({ input: observer.stdout });
const timeout = setTimeout(() => observer.kill(), 45_000);

try {
  let info;
  for await (const line of output) {
    if (line.startsWith('{')) {
      info = JSON.parse(line);
      break;
    }
  }
  assert.equal(info?.readOnly, true);
  const origin = new URL(info.observerUrl).origin;
  const read = (route, options = {}) => fetch(new URL(route, origin),
    { ...options, signal: AbortSignal.timeout(8_000) });
  const roomPath = '/starcraft-tmg-level3/api/v1/rooms/' + info.roomId;
  const roomResponse = await read(roomPath);
  assert.equal(roomResponse.status, 200);
  const { result: { projection } } = await roomResponse.json();
  assert.equal(projection.viewer.roleMode, 'public_observer');
  const { releaseId, normalizedDatasetHash } = projection.matchBinding.releaseBinding;
  assert.match(releaseId, /-authored-simulation-[a-f0-9]{12}$/u);
  const catalogUrl = new URL('/starcraft-tmg-level3/media/v1/release-units', origin);
  catalogUrl.searchParams.set('releaseId', releaseId);
  catalogUrl.searchParams.set('datasetHash', normalizedDatasetHash);
  const catalogResponse = await read(catalogUrl);
  assert.equal(catalogResponse.status, 200);
  const { gameMedia } = await catalogResponse.json();
  assert.equal(Object.keys(gameMedia).length, 15);
  assert.ok(Object.values(gameMedia).every(row => row.animated && (row.voice.selected.length || row.effect)));

  for (const unit of ['tal_darim_pylon', 'infested_missile_turret', 'infested_siege_tank']) {
    const row = gameMedia['army_units:' + unit];
    assert.ok(row.selectedAudioSource && row.voice.selected.length, unit);
  }
  const assets = new Set(Object.values(gameMedia).flatMap(row => [
    row.identityPath, row.portraitPath, row.effect?.path, ...Object.values(row.voice).flat(),
  ]).filter(Boolean));
  for (const asset of assets) {
    const response = await read(asset);
    assert.equal(response.status, 200, asset);
    const actual = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
    assert.equal(actual, path.basename(asset).split('.')[0], asset);
  }
  catalogUrl.searchParams.set('releaseId', releaseId.split('-authored-simulation-')[0]);
  assert.equal((await read(catalogUrl)).status, 404);
  catalogUrl.searchParams.set('releaseId', releaseId);
  catalogUrl.searchParams.set('datasetHash', '0'.repeat(64));
  assert.equal((await read(catalogUrl)).status, 404);
  assert.equal((await read(roomPath + '/apply', { method: 'POST' })).status, 403);
  assert.equal((await read('/packages/%2e%2e%2fpackage.json')).status, 404);
  const { tracks } = await (await read('/assets/soundtrack/catalog.json')).json();
  assert.equal(tracks.filter(track => track.installed).length, 3);
  const recording = await read('/assets/soundtrack/protoss-one.mp3', { method: 'HEAD' });
  assert.equal(recording.status, 200);
  assert.equal(recording.headers.get('content-type'), 'audio/mpeg');
  assert.ok(Number(recording.headers.get('content-length')) > 0);
  console.log(JSON.stringify({ releaseId, unitEntries: 15, checkedAssets: assets.size, installedTracks: 3,
    observersUsePublicProjection: true, rejectsOtherBindings: true, rejectsApply: true }));
} finally {
  clearTimeout(timeout);
  output.close();
  observer.kill();
  await stopped;
}
