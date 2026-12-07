import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { runMailbox } from '../../.github/wave3-oss-mailbox.mjs';

if (!process.argv[2]) throw new Error('Pass the pinned consumer public PEM as the only argument');
const recipientPem = readFileSync(process.argv[2], 'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');
const items = ['first', 'last'].map(batch => ({
  requestId: batch,
  object: {
    batch, sha256: sha(batch), objectKey: 'starcraft/v1/wave3/objects/' + sha(batch),
    bytes: 10, crc64Ecma: '123', sourceVolumeId: 'fixture', sourceIndexId: 'fixture',
    sourceIndexSha256: sha('index'), sourcePath: 'fixture', canonicalMembers: 1, verifiedSignatures: 1,
  },
}));
const queue = gzipSync(JSON.stringify({ recipientPem, schema: 'wave3.oss-mailbox.v1', items })).toString('base64');
const expectedRun = sha(JSON.stringify(items.map(({ requestId, object }) => [requestId, object.sha256])));
const now = Date.parse('2026-12-07T08:45:00Z');
const meta = 'x-oss-meta-wave3-';
const fakeSha = 'a'.repeat(40);
const env = {
  WAVE3_OSS_BUCKET: 'unit-test', GITHUB_SHA: fakeSha, GITHUB_EVENT_NAME: 'push',
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'fixture', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://fixture.invalid/id',
};
const claims = {
  sha: fakeSha, event_name: 'push', iss: 'https://token.actions.githubusercontent.com', aud: 'sts.aliyuncs.com',
  sub: 'repo:ruarualoud@38646339/project-d-starcraft-tmg-level3@1349320053:ref:refs/heads/codex/wave3-oss-signer',
  workflow_ref: 'ruarualoud/project-d-starcraft-tmg-level3/.github/workflows/wave3-oss-mailbox.yml@refs/heads/codex/wave3-oss-signer',
};
const fixtureToken = 'x.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.x';

async function renew(state, request, remaining, run = expectedRun) {
  let writes = 0;
  let grants = 0;
  async function mockFetch(target, options) {
    const url = new URL(target);
    if (url.hostname === 'fixture.invalid') return Response.json({ value: fixtureToken });
    if (url.hostname.startsWith('sts.')) {
      grants++;
      const resource = JSON.parse(options.body.get('Policy')).Statement[0].Resource;
      assert.deepEqual([resource].flat(), ['acs:oss:*:*:unit-test/starcraft/v1/wave3/control/archive-ticket']);
      assert.equal(options.body.get('DurationSeconds'), '3600');
      return Response.json({ Credentials: {
        AccessKeyId: 'fixture', AccessKeySecret: 'fixture', SecurityToken: 'fixture',
        Expiration: new Date(now + 3600000).toISOString(),
      } });
    }
    assert.equal(url.pathname, '/starcraft/v1/wave3/control/archive-ticket');
    if (options.method === 'HEAD') return new Response(null, { headers: {
      'content-length': '0', [meta+'channel']: 'v1', [meta+'queue']: queue,
      [meta+'state']: state, [meta+'request']: request, [meta+'attempt']: 'abcd',
      [meta+'deadline']: String(now / 1000 + 432), [meta+'poll-expiry-version']: '2',
      [meta+'poll-until']: String(now / 1000 + remaining),
    } });
    assert.equal(options.method, 'PUT');
    assert.equal(options.body.length, 0);
    assert.equal(options.headers[meta + 'state'], 'ack');
    assert.equal(options.headers[meta + 'request'], 'last');
    assert.equal(options.headers[meta + 'poll-expiry-version'], '2');
    writes++;
    return new Response(null);
  }
  const noWait = () => assert.fail('An idle refresh must never wait on an archive');
  const result = await runMailbox(env, mockFetch, noWait, () => now, run, true);
  return { result, writes, grants };
}

for (const [state, request] of [['ready', 'first'], ['issued', 'last'], ['ack', 'first']]) {
  await assert.rejects(renew(state, request, 20), /requires the final acknowledgement/);
}
await assert.rejects(renew('ack', 'last', 20, sha('different queue')), /differs from the dispatched run/);
assert.deepEqual(await renew('ack', 'last', 1900), { result: { acknowledged: 2 }, writes: 0, grants: 1 });
assert.deepEqual(await renew('ack', 'last', 20), { result: { acknowledged: 2, renewed: true }, writes: 1, grants: 1 });
console.log('Six idle push renewal cases passed offline');
