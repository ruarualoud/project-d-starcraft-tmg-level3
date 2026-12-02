import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { battlefieldSoundtrack } from '../../packages/client-domain/battlefield-soundtrack-v1.mjs';

export function createBattlefieldSoundtrackHttpV1(dataDirectory) {
  const directory = path.join(dataDirectory, 'soundtrack');
  const filenameFor = (track) => path.join(directory, track.id + '.mp3');
  async function installedSize(track) {
    const info = await stat(filenameFor(track)).catch(error => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
      throw error;
    });
    return info?.isFile() ? info.size : 0;
  }
  return async function serveSoundtrack({ pathname, method }, response) {
    if (method !== 'GET' && method !== 'HEAD') return false;
    const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer' };
    if (pathname === '/assets/soundtrack/catalog.json') {
      const tracks = await Promise.all(battlefieldSoundtrack.map(async track => ({
        id: track.id, installed: (await installedSize(track)) > 0,
      })));
      const body = JSON.stringify({ tracks });
      response.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8',
        'content-length': Buffer.byteLength(body) });
      response.end(method === 'HEAD' ? undefined : body);
      return true;
    }
    const track = battlefieldSoundtrack.find(entry => entry.localPath === pathname);
    if (!track) return false;
    const length = await installedSize(track);
    if (!length) return false;
    response.writeHead(200, { ...headers, 'content-type': 'audio/mpeg', 'content-length': length });
    if (method === 'HEAD') response.end();
    else await pipeline(createReadStream(filenameFor(track)), response).catch(error => {
      if (!response.destroyed) throw error;
    });
    return true;
  };
}
