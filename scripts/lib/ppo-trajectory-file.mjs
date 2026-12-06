import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { pipeline } from 'node:stream/promises';
import { createBrotliCompress, createBrotliDecompress, createGzip, createGunzip, constants as zlib } from 'node:zlib';
import { createViewerStateInterner, freezeOwnedTrajectoryData } from '../../packages/training-data/player-view-trajectory-storage-v1.mjs';

export function ppoSourceTrajectoryPath(item) {
  const name = item.sourceTrajectoryFile ?? 'trajectory.json';
  if (!['trajectory.json', 'trajectory.json.gz', 'trajectory.json.br'].includes(name)) throw new Error('unknown source trajectory file');
  return path.join(item.directory, name);
}

// The JSON bytes are identical for compressed and plain output.
function* trajectoryJson(trajectory) {
  const { steps, ...metadata } = trajectory;
  if (!Array.isArray(steps)) throw new TypeError('trajectory.steps must be an array');
  const header = JSON.stringify(metadata).slice(0, -1);
  yield header + (header === '{' ? '' : ',') + '"steps":[\n';
  for (let index = 0; index < steps.length; index++) {
    const step = JSON.stringify(steps[index]);
    if (step === undefined) throw new TypeError('trajectory step is not JSON');
    yield (index ? ',\n' : '') + step;
  }
  yield '\n]}\n';
}

export async function writePpoTrajectory(file, trajectory) {
  const temporary = file + '.pending-' + randomUUID();
  const fileHash = file.endsWith('.br') ? createHash('sha256') : null;
  const handle = await fs.open(temporary, 'wx', 0o600);
  const writeChunks = async chunks => {
    for await (const chunk of chunks) {
      await handle.writeFile(chunk);
      fileHash?.update(chunk);
    }
  };
  try {
    try {
      const records = trajectoryJson(trajectory);
      if (fileHash) {
        // A 16 MiB window also sees the repeated roster and terrain in the preceding step.
        const codec = createBrotliCompress({ params: { [zlib.BROTLI_PARAM_QUALITY]: 2, [zlib.BROTLI_PARAM_LGWIN]: 24 } });
        await pipeline(records, codec, writeChunks);
      } else if (file.endsWith('.gz')) await pipeline(records, createGzip({ level: zlib.Z_BEST_SPEED }), writeChunks);
      else await writeChunks(records);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temporary, file);
    return fileHash?.digest('hex');
  } catch (error) {
    await fs.rm(temporary, { force: true });
    throw error;
  }
}

// Frame top-level JSON members and individual entries of the steps array.
// JSON.parse still checks every member/step including all nested delimiters.
// Works with both legacy one-line files and new multiline output.
export async function readPpoTrajectory(file, { highWaterMark = 256 * 1024, expectedFileSha256, shareFrozenHistory = false } = {}) {
  const parse = chunks => parseTrajectory(chunks, shareFrozenHistory);
  const input = createReadStream(file, { highWaterMark });
  if (file.endsWith('.br')) {
    const decoder = createBrotliDecompress().setEncoding('utf8');
    if (expectedFileSha256 === undefined) return pipeline(input, decoder, parse);
    const hash = createHash('sha256');
    let complete = false;
    async function* hashBytes(chunks) {
      for await (const chunk of chunks) {
        hash.update(chunk);
        yield chunk;
      }
      complete = true;
    }
    const trajectory = await pipeline(input, hashBytes, decoder, parse);
    if (!complete || hash.digest('hex') !== expectedFileSha256) {
      throw new Error('source trajectory file SHA-256 mismatch');
    }
    return trajectory;
  }
  if (file.endsWith('.gz')) return pipeline(input, createGunzip().setEncoding('utf8'), parse);
  return parse(input.setEncoding('utf8'));
}

export function readPpoSourceTrajectory(item, { shareFrozenHistory = false } = {}) {
  const file = ppoSourceTrajectoryPath(item);
  if (file.endsWith('.br') && !/^[0-9a-f]{64}$/.test(item.sourceTrajectoryFileSha256 ?? '')) {
    throw new Error('missing source trajectory file SHA-256');
  }
  return readPpoTrajectory(file, { expectedFileSha256: item.sourceTrajectoryFileSha256, shareFrozenHistory });
}

export async function readVerifiedPpoSourceTrajectory(item, verifySource) {
  const trajectory = freezeOwnedTrajectoryData(await readPpoSourceTrajectory(item, { shareFrozenHistory: true }));
  const proof = verifySource(trajectory);
  return { trajectory, verify: candidate => candidate === trajectory ? proof : verifySource(candidate) };
}

async function parseTrajectory(chunks, shareFrozenHistory) {
  const fields = new Map();
  const intern = createViewerStateInterner();
  let mode = 'opening', depth = 0, quoted = false, escape = false;
  let afterComma = false, pieces = [];
  const tokens = /["{}[\],]/g, stringTokens = /["\\]/g;
  const hasData = /[^ \t\r\n]/u;
  function take(fragment) {
    pieces.push(fragment);
    const value = pieces.join('');
    pieces = [];
    return value;
  }
  function metadata(source) {
    const entries = Object.entries(JSON.parse('{' + source + '}'));
    if (entries.length !== 1) throw new SyntaxError('expected one trajectory member');
    const [key, value] = entries[0];
    if (key === 'steps' || fields.has(key)) throw new SyntaxError('invalid or duplicate trajectory member');
    fields.set(key, value);
  }
  function step(source) {
    const record = JSON.parse(source);
    if (record?.actorInput?.viewerState) {
      const input = record.actorInput;
      input.viewerState = intern(input.viewerState, record.toPlay);
      // Share only a byte-identical log from this seat. A distinct prefix must
      // reach source verification exactly as it appeared in the file.
      const log = input.viewerState.log;
      if (shareFrozenHistory && Array.isArray(log) && Array.isArray(input.publicHistoryPrefix)
          && isDeepStrictEqual(input.publicHistoryPrefix, log)
          && JSON.stringify(input.publicHistoryPrefix) === JSON.stringify(log)) {
        input.publicHistoryPrefix = log;
      }
    }
    fields.get('steps').push(record);
  }
  for await (const chunk of chunks) {
    let start = 0, cursor = 0;
    while (cursor < chunk.length) {
      if (escape) { cursor++; escape = false; continue; }
      const scanner = quoted ? stringTokens : tokens;
      scanner.lastIndex = cursor;
      const match = scanner.exec(chunk);
      if (!match) break;
      const pos = match.index, token = match[0];
      cursor = pos + 1;
      if (quoted) {
        if (token === '\\') escape = true;
        else quoted = false;
        continue;
      }
      if (token === '"') { quoted = true; continue; }
      if (mode === 'opening') {
        if (token !== '{' || hasData.test(take(chunk.slice(start, pos)))) throw new SyntaxError('expected trajectory object');
        mode = 'member'; start = cursor; continue;
      }
      if (mode === 'end') throw new SyntaxError('data after trajectory');
      if (depth) {
        if (token === '[' || token === '{') depth++;
        if (token === ']' || token === '}') depth--;
        continue;
      }
      if (mode === 'member' && token === '[') {
        const prefix = take(chunk.slice(start, pos));
        start = pos;
        const property = /^[ \t\r\n]*("(?:[^"\\]|\\.)*")[ \t\r\n]*:[ \t\r\n]*$/u.exec(prefix);
        if (property && JSON.parse(property[1]) === 'steps') {
          if (fields.has('steps')) throw new SyntaxError('duplicate trajectory steps');
          fields.set('steps', []); mode = 'steps'; afterComma = false; start = cursor;
          continue;
        }
        pieces.push(prefix);
      }
      if (token === '[' || token === '{') { depth++; continue; }
      const source = take(chunk.slice(start, pos));
      start = cursor;
      if (mode === 'steps') {
        if (token !== ']' && token !== ',') throw new SyntaxError('invalid steps delimiter');
        if (hasData.test(source)) step(source);
        else if (token === ',' || afterComma) throw new SyntaxError('empty trajectory step');
        if (token === ']') mode = 'afterSteps';
      } else {
        if (token !== '}' && token !== ',') throw new SyntaxError('invalid trajectory delimiter');
        if (mode === 'afterSteps') {
          if (hasData.test(source)) throw new SyntaxError('expected delimiter after trajectory steps');
        } else metadata(source);
        mode = token === '}' ? 'end' : 'member';
      }
      afterComma = token === ',';
    }
    if (start < chunk.length) pieces.push(chunk.slice(start));
  }
  if (mode !== 'end' || quoted || depth || hasData.test(pieces.join('')) || !fields.has('steps')) {
    throw new SyntaxError('incomplete or invalid trajectory');
  }
  return Object.fromEntries(fields);
}
