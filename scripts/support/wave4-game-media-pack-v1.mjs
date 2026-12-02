import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

export const WAVE4_GAME_MEDIA_PACK_SCHEMA = 'starcraft_tmg_wave4_game_media_pack_v1';
const ASSET_PREFIX = '/starcraft-tmg-level3/media/v1/game/';
const MAX_ASSET_BYTES = 4 * 1024 * 1024;
const MAX_PACK_BYTES = 64 * 1024 * 1024;
const voiceEvents = ['selected', 'confirm', 'damaged', 'destroyed'];
const subjectKinds = new Set(['unit', 'hero', 'variant', 'structure', 'summon']);
const portraitDerivations = new Set(['tabletop_loop', 'tabletop_icon', 'tabletop_photo']);
const effectKinds = new Set(['scarab_impact', 'goliath_cannon', 'turret_select', 'siege_cannon']);

function isObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function webpMotion(bytes) {
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'RIFF'
    || bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.readUInt32LE(4) + 8 !== bytes.length) {
    throw Error('WAVE4_GAME_MEDIA_WEBP_INVALID');
  }
  let frames = 0;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const length = bytes.readUInt32LE(offset + 4);
    if (bytes.toString('ascii', offset, offset + 4) === 'ANMF') frames++;
    offset += 8 + length + (length % 2);
    if (offset > bytes.length) throw Error('WAVE4_GAME_MEDIA_WEBP_INVALID');
  }
  return frames > 1;
}

export async function loadWave4GameMediaPackV1(directory, allowedUnitKeys) {
  const unitMedia = new Map();
  const assets = new Map();
  if (!directory) return { unitMedia, assets };
  const manifestFile = path.join(directory, 'manifest.json');
  const raw = await readFile(manifestFile, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (raw === null) return { unitMedia, assets };
  const manifest = JSON.parse(raw);
  if (manifest.schema !== WAVE4_GAME_MEDIA_PACK_SCHEMA || !isObject(manifest.units)) {
    throw Error('WAVE4_GAME_MEDIA_MANIFEST_INVALID');
  }
  const directoryPath = await realpath(directory);
  const allowed = new Set(allowedUnitKeys);
  let size = 0;

  async function asset(ref, extension) {
    if (!isObject(ref) || !/^[a-f0-9]{64}$/u.test(ref.sha256 ?? '')
      || typeof ref.source !== 'string' || !ref.source.trim()
      || !Number.isSafeInteger(ref.byteLength) || ref.byteLength < 20 || ref.byteLength > MAX_ASSET_BYTES) {
      throw Error('WAVE4_GAME_MEDIA_ASSET_REF_INVALID');
    }
    const basename = `${ref.sha256}.${extension}`;
    const route = ASSET_PREFIX + basename;
    if (!assets.has(route)) {
      const filename = path.join(directoryPath, 'files', basename);
      if (await realpath(filename) !== filename) throw Error('WAVE4_GAME_MEDIA_PATH_ESCAPED');
      const file = await stat(filename);
      if (!file.isFile() || file.size !== ref.byteLength || size + file.size > MAX_PACK_BYTES) {
        throw Error('WAVE4_GAME_MEDIA_ASSET_SIZE_INVALID:' + basename);
      }
      const bytes = await readFile(filename);
      if (bytes.length !== ref.byteLength || createHash('sha256').update(bytes).digest('hex') !== ref.sha256) {
        throw Error('WAVE4_GAME_MEDIA_ASSET_HASH_MISMATCH:' + basename);
      }
      if (extension === 'ogg' && bytes.toString('ascii', 0, 4) !== 'OggS') throw Error('WAVE4_GAME_MEDIA_OGG_INVALID');
      if (extension === 'm4a' && bytes.toString('ascii', 4, 8) !== 'ftyp') throw Error('WAVE4_GAME_MEDIA_M4A_INVALID');
      assets.set(route, { bytes, animated: extension === 'webp' && webpMotion(bytes),
        mime: { ogg: 'audio/ogg', m4a: 'audio/mp4', webp: 'image/webp' }[extension] });
      size += bytes.length;
    } else if (assets.get(route).bytes.length !== ref.byteLength) throw Error('WAVE4_GAME_MEDIA_ASSET_LENGTH_MISMATCH');
    return route;
  }

  for (const [key, entry] of Object.entries(manifest.units)) {
    if (!allowed.has(key) || !isObject(entry) || !subjectKinds.has(entry.kind)
      || typeof entry.game !== 'string' || !entry.game.trim()
      || !['exact_unit', 'game_variant'].includes(entry.match)) throw Error('WAVE4_GAME_MEDIA_UNIT_INVALID:' + key);
    const identityPath = entry.identity ? await asset(entry.identity, 'webp') : null;
    const portraitPath = entry.portrait ? await asset(entry.portrait, 'webp') : identityPath;
    if (portraitPath && (!identityPath || assets.get(identityPath).animated)) throw Error('WAVE4_GAME_MEDIA_STILL_REQUIRED:' + key);
    if (entry.portraitDerivation !== undefined && (!portraitPath || !portraitDerivations.has(entry.portraitDerivation))) {
      throw Error('WAVE4_GAME_MEDIA_PORTRAIT_DERIVATION_INVALID:' + key);
    }
    if (entry.selectedAudioSource !== undefined && (typeof entry.selectedAudioSource !== 'string'
      || !entry.selectedAudioSource.trim() || entry.selectedAudioSource.length > 120)) {
      throw Error('WAVE4_GAME_MEDIA_SELECTED_SOURCE_INVALID:' + key);
    }
    const voice = {};
    for (const event of voiceEvents) {
      const refs = entry.voice?.[event] ?? [];
      if (!Array.isArray(refs) || refs.length > 6) throw Error('WAVE4_GAME_MEDIA_VOICE_EVENT_INVALID:' + key);
      voice[event] = await Promise.all(refs.map(ref => asset(ref, ref?.format === 'm4a' ? 'm4a' : 'ogg')));
    }
    let effect = null;
    if (entry.effect !== undefined) {
      if (!isObject(entry.effect) || !effectKinds.has(entry.effect.kind)) {
        throw Error('WAVE4_GAME_MEDIA_EFFECT_INVALID:' + key);
      }
      const ref = entry.effect.asset;
      effect = { kind: entry.effect.kind, path: await asset(ref, ref?.format === 'm4a' ? 'm4a' : 'ogg') };
    }
    if (!portraitPath && !effect && !Object.values(voice).some(rows => rows.length)) continue;
    unitMedia.set(key, { kind: entry.kind, game: entry.game, match: entry.match, identityPath, portraitPath,
      portraitDerivation: entry.portraitDerivation ?? null, effect,
      selectedAudioSource: voice.selected.length ? entry.selectedAudioSource ?? null : null,
      visualKind: entry.visualKind === 'unit_sprite' ? 'unit_sprite' : 'portrait',
      animated: portraitPath ? assets.get(portraitPath).animated : false, voice });
  }
  return { unitMedia, assets };
}
