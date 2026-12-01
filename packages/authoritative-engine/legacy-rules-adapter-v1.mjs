import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

// Use the archived Wave3 rules input in standalone checkouts.
const packed = new URL('../../content/release-inputs/wave3-human-v1/f0862e4a8d33-starcraft-tmg-rules-v0.mjs.gz', import.meta.url);
const source = gunzipSync(await readFile(packed));
const expectedHash = 'f0862e4a8d3322be56155ca2d7c44ade8fef2531acd17d964f1e464857179453';
if (createHash('sha256').update(source).digest('hex') !== expectedHash) {
  throw Error('PACKED_LEGACY_RULES_HASH_MISMATCH');
}

export const { applyStarcraftTmgAction, enumerateStarcraftTmgLegalActions, normalizeStarcraftTmgState } =
  await import('data:text/javascript;base64,' + source.toString('base64'));
