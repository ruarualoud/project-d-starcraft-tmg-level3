import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { decodeQueue, firstCopySuccessor } from '../../.github/wave3-oss-mailbox.mjs';
import { firstCopySuccessorKey, intakeKey } from '../../.github/wave3-private-intake.mjs';

const [, , publicKeyPath, sourceArchiveSha256] = process.argv;
const recipientPem = readFileSync(publicKeyPath, 'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');
function part(number) {
  const batch = number === 31 ? '187-index' : '187-v' + String(number).padStart(2, '0');
  const digest = sha('synthetic-' + batch);
  return {requestId: 'test-' + batch, object: { batch, objectKey: 'starcraft/v1/wave3/objects/' + digest,
    sha256: digest, bytes: 100, crc64Ecma: '120', purpose: 'first-copy-187-v1', volumeCount: 31,
    volumeNumber: number, backupKind: number === 31 ? 'index' : 'volume', sourceArchiveSha256, sourceArchiveBytes: 3113307709 }};
}
function decode(items) {
  return decodeQueue(gzipSync(JSON.stringify({schema:'wave3.oss-mailbox.v1', recipientPem, items})).toString('base64'));
}
assert.equal(decode([part(0), part(1), part(2), part(31)]).items.length, 4);
assert.equal(decode([part(31)]).items.length, 1);
for (const change of [{purpose:'other'}, {sourceArchiveSha256:sha('other')}, {volumeCount:30},
  {sourceArchiveBytes:1}, {volumeNumber:31}, {backupKind:'index'}, {batch:'187-v99'}, {objectKey:'other'}]) {
  const item = part(0);
  Object.assign(item.object, change);
  assert.throws(() => decode([item]));
}
assert.throws(() => decode([part(31), part(0)]));
assert.throws(() => decode([part(1), {...part(1), requestId:'second'}]));
const normal = part(5);
delete normal.object.purpose;
assert.throws(() => decode([part(0), normal]));
const previous = decode([part(16), part(17), part(18)]);
const next = decode([part(19), part(20), part(21)]);
assert.equal(firstCopySuccessor(previous, next), next);
assert.throws(() => firstCopySuccessor(previous, decode([part(20)])));
assert.throws(() => firstCopySuccessor(previous, decode([part(19), part(21)])));
assert.throws(() => firstCopySuccessor(previous, decode([part(19), part(20), part(21), part(22)])));
assert.throws(() => firstCopySuccessor(decode([part(30)]), decode([part(31)])));
assert.notEqual(firstCopySuccessorKey(sha('queue')), intakeKey(sha('queue')));
console.log('First-copy queue: source, part, index and archive-mode boundaries verified');
