// Explicit public JSON artifacts only. No automatic scan of private configs/logs.
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readJson, boundedOutput } from './lib/development-context.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blocked = /private|credential|secret|authorization|cookie|keychain|(^|[/.])\.env/i;
function describe(value) {
  if (Array.isArray(value)) return { type: 'array', length: value.length };
  if (value && typeof value === 'object') return { type: 'object', keys: Object.keys(value).slice(0,40), totalKeys: Object.keys(value).length };
  if (typeof value === 'string') return { type: 'string', characters: value.length };
  return { type: typeof value, value };
}
export async function inspectDevelopmentArtifact(file, { pointer = '', offset = 0, limit = 8, fields = [], metadataOnly = false } = {}) {
  const absolute = await fs.realpath(path.resolve(root, file));
  if (!absolute.startsWith(root + path.sep) || blocked.test(file) || !absolute.endsWith('.json')) throw Error('PUBLIC_WORKTREE_JSON_ONLY');
  if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > 30) throw Error('INVALID_PAGE');
  if (pointer && !pointer.startsWith('/')) throw Error('JSON_POINTER_REQUIRED');
  const source = await readJson(absolute, 16 * 1024 * 1024);
  let selected = source;
  for (const part of pointer ? pointer.slice(1).split('/').map(p=>p.replaceAll('~1','/').replaceAll('~0','~')) : []) {
    if (blocked.test(part) || !selected || !Object.hasOwn(selected,part)) throw Error('POINTER_NOT_FOUND_OR_PRIVATE');
    selected = selected[part];
  }
  const project = value => Object.fromEntries(fields.map(key => {
    if (blocked.test(key) || !value || !Object.hasOwn(value,key)) throw Error('FIELD_NOT_FOUND_OR_PRIVATE');
    return [key, value[key]];
  }));
  const result = { file, pointer, summary: describe(selected) };
  if (!metadataOnly && fields.length) {
    result.data = Array.isArray(selected) ? selected.slice(offset, offset + limit).map(project) : project(selected);
    if (Array.isArray(selected)) result.nextOffset = offset + limit < selected.length ? offset + limit : null;
  }
  boundedOutput(result,8192);
  return result;
}
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  console.log(boundedOutput(await inspectDevelopmentArtifact(process.argv[2],{
    pointer:process.argv[3] ?? '', fields:(process.argv[4] ?? '').split(',').filter(Boolean),
    offset:Number(process.argv[5] ?? 0), limit:Number(process.argv[6] ?? 8),
  }),8192));
}
