// Small control messages for the on-demand upload test. Checkpoint data stays on HF.
import {createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes} from 'node:crypto';
import {deflateRawSync, inflateRawSync} from 'node:zlib';

function channel(seed, scope, revision, direction) {
  if (!Buffer.isBuffer(seed) || seed.length !== 32) throw new Error('invalid run key');
  if (!/^[a-z0-9-]{5,80}$/.test(scope)) throw new Error('invalid scope');
  if (!Number.isInteger(revision) || revision < 31 || revision > 42) throw new Error('invalid revision');
  if (!['request', 'grant'].includes(direction)) throw new Error('invalid direction');
  const aad = Buffer.from(JSON.stringify(['old-replay-grant/1', scope, revision, direction]));
  const key = Buffer.from(hkdfSync('sha256', seed, Buffer.from(scope), aad, 32));
  const topic = 'sc-' + createHmac('sha256', seed).update('topic\0').update(aad).digest('hex').slice(0, 48);
  return {aad, key, topic};
}

export function topicFor(seed, scope, revision, direction) {
  return channel(seed, scope, revision, direction).topic;
}

export function seal(seed, scope, revision, direction, value) {
  const {aad, key} = channel(seed, scope, revision, direction);
  const body = Buffer.from(JSON.stringify(value));
  if (body.length > 16384) throw new Error('control message too long');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad);
  const encrypted = Buffer.concat([cipher.update(deflateRawSync(body)), cipher.final()]);
  const wire = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
  if (wire.length > 3900) throw new Error('control envelope too long');
  return wire;
}

export function unseal(seed, scope, revision, direction, wire) {
  if (typeof wire !== 'string' || !/^[A-Za-z0-9_-]{40,3900}$/.test(wire)) throw new Error('invalid envelope');
  const {aad, key} = channel(seed, scope, revision, direction);
  const raw = Buffer.from(wire, 'base64url');
  const cipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
  cipher.setAAD(aad);
  cipher.setAuthTag(raw.subarray(12, 28));
  const compressed = Buffer.concat([cipher.update(raw.subarray(28)), cipher.final()]);
  return JSON.parse(inflateRawSync(compressed, {maxOutputLength: 16384}));
}
