import { createHash, createPublicKey, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import { assumeObjectRole, getOidcToken, makeScopedTicket, sealTicket, signOssUrl } from './wave3-oss-ticket.mjs';

const prefix = 'starcraft/v1/wave3/objects/';
const mailboxKey = 'starcraft/v1/wave3/control/archive-ticket';
const mailboxWorkflow = 'ruarualoud/project-d-starcraft-tmg-level3/.github/workflows/wave3-oss-mailbox.yml@refs/heads/codex/wave3-oss-signer';
const profile = {
  providerArn: 'acs:ram::1292101266403072:oidc-provider/wave3-github-oidc',
  roleArn: 'acs:ram::1292101266403072:role/wave3-oss-signer-pilot',
};
const solFingerprint = 'f2ac52dd54f00bef1a28f4f3c5653d3a15eba54c9d908935f70df0bd6760070d';
const header = name => 'x-oss-meta-wave3-' + name;
const sha256 = data => createHash('sha256').update(data).digest('hex');
const hex = /^[0-9a-f]{64}$/u;
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/u;

export function decodeQueue(encoded) {
  if (!encoded || encoded.length > 4600 || !/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)) {
    throw new Error('Mailbox queue is missing or too large');
  }
  const queue = JSON.parse(gunzipSync(Buffer.from(encoded, 'base64'), { maxOutputLength: 16000 }));
  const recipient = createPublicKey(queue.recipientPem);
  if (sha256(recipient.export({ type: 'spki', format: 'der' })) !== solFingerprint || queue.schema !== 'wave3.oss-mailbox.v1' ||
      !Array.isArray(queue.items) || queue.items.length < 1 || queue.items.length > 2 ||
      new Set(queue.items.map(x => x.requestId)).size !== queue.items.length) {
    throw new Error('Mailbox queue or recipient is outside the pilot');
  }
  for (const { requestId, object } of queue.items) {
    if (!identifier.test(requestId) || !identifier.test(object?.batch ?? '') || !hex.test(object.sha256 ?? '') ||
        object.objectKey !== prefix + object.sha256 || !Number.isSafeInteger(object.bytes) || object.bytes < 1 ||
        !/^[0-9]{1,20}$/u.test(object.crc64Ecma ?? '') || !object.sourceVolumeId || !object.sourceIndexId ||
        !hex.test(object.sourceIndexSha256 ?? '') || !object.sourcePath || !Number.isSafeInteger(object.canonicalMembers) ||
        object.canonicalMembers < 1 || !Number.isSafeInteger(object.verifiedSignatures) || object.verifiedSignatures < 1) {
      throw new Error('Mailbox item lacks exact archive and recovery evidence');
    }
  }
  return { items: queue.items, recipient };
}

export function readState(headers, queue) {
  if (headers.get('content-length') !== '0') throw new Error('Mailbox object is not empty');
  if (headers.get(header('channel')) !== 'v1') throw new Error('Unknown mailbox channel');
  const state = headers.get(header('state'));
  if (state === 'ready') return { state, index: 0 };
  const index = queue.items.findIndex(item => item.requestId === headers.get(header('request')));
  const attempt = headers.get(header('attempt'));
  if (index < 0 || !identifier.test(attempt ?? '') || !['ack', 'issued'].includes(state)) throw new Error('Unknown mailbox transition');
  const deadline = Number(headers.get(header('deadline')));
  if (!Number.isSafeInteger(deadline) || deadline < 1) throw new Error('Invalid mailbox ticket expiry');
  return { state, index, attempt, deadline };
}

function secureHeaders(queueEncoded, state, requestId, attempt, deadline) {
  return {
    'content-type': 'application/octet-stream', [header('channel')]: 'v1',
    [header('queue')]: queueEncoded, [header('state')]: state,
    [header('request')]: requestId, [header('attempt')]: attempt, [header('deadline')]: String(deadline),
  };
}

export async function runMailbox(env, fetchRequest = fetch, delay = sleep, now = Date.now, expectedRun) {
  const bucket = env.WAVE3_OSS_BUCKET ?? '';
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/u.test(bucket)) throw new Error('Private OSS bucket variable unavailable');
  const ticketProfile = { ...profile, bucket };
  const controlObject = { batch: 'mailbox', objectKey: mailboxKey };
  const events = ['push', 'workflow_dispatch'];
  const token = await getOidcToken(env, fetchRequest, mailboxWorkflow, events);
  const mailboxCredentials = await assumeObjectRole(ticketProfile, controlObject, token, fetchRequest, 1800);
  const end = now() + 13 * 60_000;

  async function read() {
    const url = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'HEAD', {}, new Date(now()));
    const response = await fetchRequest(url, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`Mailbox HEAD failed (${response.status})`);
    return response.headers;
  }

  const initial = await read();
  const encoded = initial.get(header('queue'));
  const queue = decodeQueue(encoded);
  const queueIdentity = queue.items.map(({ requestId, object }) => [requestId, object.sha256]);
  if (expectedRun && sha256(JSON.stringify(queueIdentity)) !== expectedRun) throw new Error('Mailbox queue differs from the dispatched run');
  let current = readState(initial, queue);
  while (now() < end) {
    const index = current.state === 'ack' ? current.index + 1 : current.index;
    if (index === queue.items.length) return { acknowledged: queue.items.length };
    const { requestId, object } = queue.items[index];
    const currentSeconds = Math.floor(now() / 1000);
    if (current.state !== 'issued' || current.deadline <= currentSeconds) {
      const freshToken = await getOidcToken(env, fetchRequest, mailboxWorkflow, events);
      const credentials = await assumeObjectRole(ticketProfile, object, freshToken, fetchRequest);
      const tick = new Date(now());
      const ticket = makeScopedTicket(bucket, object, credentials, tick);
      const expirySeconds = Number(new URL(ticket.put).searchParams.get('x-oss-expires'));
      if (!Number.isSafeInteger(expirySeconds) || expirySeconds < 240) throw new Error('Archive grant expires too soon');
      const deadline = Math.floor(tick.getTime() / 1000) + expirySeconds - 15;
      const attempt = randomUUID();
      const ackHeaders = secureHeaders(encoded, 'ack', requestId, attempt, deadline);
      const ack = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'PUT', ackHeaders, tick, 1200);
      const poll = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'HEAD', {}, tick, 1500);
      const envelope = sealTicket(object, ticket, queue.recipient, { requestId, attempt, ack, poll, deadline });
      const metadata = {
        ...secureHeaders(encoded, 'issued', requestId, attempt, deadline),
        [header('ticket')]: envelope.toString('base64'), [header('ticket-sha256')]: sha256(envelope),
      };
      const metadataBytes = Object.entries(metadata).reduce((size, [name, value]) => size + Buffer.byteLength(name + value), 0);
      if (metadataBytes > 7800) throw new Error('Sealed mailbox metadata exceeds the safe limit');
      const url = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'PUT', metadata, tick);
      const published = await fetchRequest(url, { method: 'PUT', headers: metadata, body: Buffer.alloc(0),
        redirect: 'error', signal: AbortSignal.timeout(12000) });
      if (!published.ok) throw new Error(`Mailbox PUT failed (${published.status})`);
      current = { state: 'issued', index, attempt, deadline };
      console.log(`Sealed mailbox ticket issued for batch ${object.batch}.`);
    }
    await delay(8500);
    const observed = await read();
    if (observed.get(header('queue')) !== encoded) throw new Error('Mailbox queue changed during active run');
    const next = readState(observed, queue);
    if (next.index !== current.index || next.attempt !== current.attempt || next.state === 'ready') {
      throw new Error('Mailbox changed outside the current attempt');
    }
    current = next;
  }
  throw new Error('Mailbox ticket still awaits a verified ACK');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { run } = JSON.parse(readFileSync(new URL('./wave3-oss-mailbox-job.json', import.meta.url), 'utf8'));
    if (!hex.test(run ?? '')) throw new Error('Opaque dispatch queue identity missing');
    const result = await runMailbox(process.env, fetch, sleep, Date.now, run);
    console.log(`Verified ${result.acknowledged} mailbox acknowledgement(s).`);
  } catch (error) {
    const safe = /^(Mailbox (HEAD|PUT) failed \(\d{3}\)|STS request failed \(\d{3}, [A-Za-z0-9_.-]{1,100}\)|Mailbox ticket still awaits a verified ACK|Mailbox changed outside the current attempt|Private OSS bucket variable unavailable)$/u;
    console.error(safe.test(error.message) ? error.message : 'Wave3 private mailbox signer failed before confirming the next step.');
    process.exitCode = 1;
  }
}
