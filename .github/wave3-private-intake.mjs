import { createHash, createHmac } from 'node:crypto';

const hash = value => createHash('sha256').update(value).digest('hex');
const hmac = (key, value) => createHmac('sha256', key).update(value).digest();
const hex = /^[0-9a-f]{64}$/u;
const queueHeader = 'x-oss-meta-wave3-queue';
const firstCopySuccessorKind = 'wave3.first-copy-187-successor.v1';

// A separate immutable one-byte object carries the private manifest in metadata.
// Only its content commitment and predecessor are present in Git.
export function intakeKey(commitment) {
  if (!hex.test(commitment)) throw new Error('Invalid intake commitment');
  return 'starcraft/v1/wave3/objects/' + hash('wave3.private-intake.v1/' + commitment);
}

export function validateAdmission(job) {
  if (!hex.test(job.run) || !hex.test(job.previous) || job.run === job.previous || !hex.test(job.commitment)) {
    throw new Error('Invalid approved intake transition');
  }
}

export function intakePost(bucket, commitment, credentials, now) {
  return { kind:'wave3.private-intake.v1', commitment, ...signIntakePost(bucket, intakeKey(commitment), credentials, now) };
}

export function firstCopySuccessorKey(previous) {
  if (!hex.test(previous)) throw new Error('Invalid first-copy predecessor');
  return 'starcraft/v1/wave3/objects/' + hash(firstCopySuccessorKind + '/' + previous);
}

export function firstCopySuccessorPost(bucket, previous, firstVolume, credentials, now) {
  return { kind:firstCopySuccessorKind, previous, firstVolume,
    ...signIntakePost(bucket, firstCopySuccessorKey(previous), credentials, now) };
}

function signIntakePost(bucket, objectKey, credentials, now) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/gu, '');
  const day = stamp.slice(0, 8);
  const end = Math.min(now.getTime() + 12 * 60_000, Date.parse(credentials.Expiration) - 15_000);
  if (!Number.isFinite(end) || end < now.getTime() + 60_000) throw new Error('Intake grant is too short');
  const scope = day + '/cn-hangzhou/oss/aliyun_v4_request';
  const fields = { bucket, key: objectKey, 'x-oss-date': stamp,
    'x-oss-signature-version': 'OSS4-HMAC-SHA256', 'x-oss-credential': credentials.AccessKeyId + '/' + scope,
    'x-oss-security-token': credentials.SecurityToken, 'x-oss-forbid-overwrite': 'true',
    success_action_status: '204' };
  const policy = Buffer.from(JSON.stringify({expiration: new Date(end).toISOString(), conditions: [
    ...Object.entries(fields).map(([k,v]) => ({[k]:v})), ['content-length-range', 1, 1],
    ['starts-with', '$' + queueHeader, 'H4sI'],
  ]})).toString('base64');
  const key = hmac(hmac(hmac(hmac('aliyun_v4' + credentials.AccessKeySecret, day), 'cn-hangzhou'), 'oss'), 'aliyun_v4_request');
  try {
    return { postUrl: 'https://' + bucket + '.oss-cn-hangzhou.aliyuncs.com/',
      policy, signature: hmac(key, policy).toString('hex') };
  } finally { key.fill(0); }
}

export function admittedQueue(headers, commitment) {
  const encoded = headers.get(queueHeader);
  if (headers.get('content-length') !== '1' || !encoded || encoded.length > 4600 ||
      !/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded) ||
      (commitment !== undefined && hash(Buffer.from(encoded,'base64')) !== commitment)) {
    throw new Error('Private intake does not match its commitment');
  }
  return encoded;
}
