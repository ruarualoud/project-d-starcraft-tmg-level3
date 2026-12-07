import { createHash, createHmac, createPublicKey, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { assumeObjectRole, assumeScopedRole, getOidcToken, makeScopedTicket, sealMailboxPayload, sealTicket, signOssUrl } from './wave3-oss-ticket.mjs';
import { admittedQueue, firstCopySuccessorKey, firstCopySuccessorPost, intakeKey, intakePost, validateAdmission } from './wave3-private-intake.mjs';

const prefix = 'starcraft/v1/wave3/objects/';
const mailboxKey = 'starcraft/v1/wave3/control/archive-ticket';
const mailboxWorkflow = 'ruarualoud/project-d-starcraft-tmg-level3/.github/workflows/wave3-oss-mailbox.yml@refs/heads/codex/wave3-oss-signer';
const profile = {
  providerArn: 'acs:ram::1292101266403072:oidc-provider/wave3-github-oidc',
  roleArn: 'acs:ram::1292101266403072:role/wave3-oss-signer-pilot',
};
const channelPolicyName = 'wave3-archive-channel-v1';
const channelPolicyArn = `acs:ram:*:1292101266403072:policy/${channelPolicyName}`;
const bucketPattern = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/u;
const solFingerprint = 'f2ac52dd54f00bef1a28f4f3c5653d3a15eba54c9d908935f70df0bd6760070d';
const header = name => 'x-oss-meta-wave3-' + name;
const sha256 = data => createHash('sha256').update(data).digest('hex');
const hex = /^[0-9a-f]{64}$/u;
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/u;
const encode = value => encodeURIComponent(value).replace(/[!'()*]/gu, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
const asArray = value => Array.isArray(value) ? value : [value];

export function mailboxBucket(policyVersion) {
  if (policyVersion?.VersionId !== 'v1' || policyVersion.IsDefaultVersion !== true || typeof policyVersion.PolicyDocument !== 'string') {
    throw new Error('Unexpected RAM mailbox policy version');
  }
  const raw = policyVersion.PolicyDocument;
  const doc = JSON.parse(/^%7B/iu.test(raw) ? decodeURIComponent(raw) : raw);
  if (doc.Version !== '1' || !Array.isArray(doc.Statement)) throw new Error('RAM mailbox policy is malformed');
  const pairs = new Map();
  for (const statement of doc.Statement) {
    const actions = asArray(statement.Action);
    if (statement.Effect === 'Allow' && actions.length === 1 && actions[0] === 'ram:GetPolicyVersion' &&
        asArray(statement.Resource).length === 1 && asArray(statement.Resource)[0] === channelPolicyArn) continue;
    if (statement.Effect !== 'Allow' || actions.some(action => !['oss:GetObject', 'oss:PutObject'].includes(action))) {
      throw new Error('Unexpected actions in the mailbox policy');
    }
    for (const arn of asArray(statement.Resource)) {
      const match = /^acs:oss:[^:]*:[^:]*:([^/]+)\/(.+)$/u.exec(arn ?? '');
      if (!match || !bucketPattern.test(match[1]) || ![prefix + '*', mailboxKey].includes(match[2])) {
        throw new Error('Unexpected resources in the mailbox policy');
      }
      const resource = `${match[1]}/${match[2]}`;
      pairs.set(resource, new Set([...(pairs.get(resource) ?? []), ...actions]));
    }
  }
  if (pairs.size !== 2 || [...pairs.values()].some(actions => actions.size !== 2)) throw new Error('Incomplete mailbox policy');
  const [control, archives] = [...pairs.keys()].sort();
  const bucket = control.slice(0, control.indexOf('/'));
  if (control !== `${bucket}/${mailboxKey}` || archives !== `${bucket}/${prefix}*`) throw new Error('Mailbox policy covers multiple buckets');
  return bucket;
}

async function lookupBucket(token, fetchRequest, now) {
  const credentials = await assumeScopedRole(profile, token, fetchRequest, {
    action: ['ram:GetPolicyVersion'], resource: channelPolicyArn,
    session: 'wave3-mailbox-policy',
  });
  const params = {
    Action: 'GetPolicyVersion', Version: '2015-05-01', Format: 'JSON', PolicyType: 'Custom',
    PolicyName: channelPolicyName, VersionId: 'v1', AccessKeyId: credentials.AccessKeyId,
    SecurityToken: credentials.SecurityToken, SignatureMethod: 'HMAC-SHA1', SignatureVersion: '1.0',
    SignatureNonce: randomUUID(), Timestamp: new Date(now()).toISOString().replace(/\.\d{3}Z$/u, 'Z'),
  };
  const canonical = Object.keys(params).sort().map(key => `${encode(key)}=${encode(params[key])}`).join('&');
  const signing = `POST&%2F&${encode(canonical)}`;
  const signature = createHmac('sha1', credentials.AccessKeySecret + '&').update(signing).digest('base64');
  const result = await fetchRequest('https://ram.aliyuncs.com/', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `${canonical}&Signature=${encode(signature)}`,
  });
  if (!result.ok) throw new Error(`RAM policy lookup failed (${result.status})`);
  return mailboxBucket((await result.json()).PolicyVersion);
}

const firstCopyPurpose = 'first-copy-187-v1';
const originalCommitment = 'e1b47047e5852bfc9b33f861b956521a22cbf60317d22953ca9cd3e0c809bf4b';
// Commits to the purpose, backup kind, batch, ciphertext digest, size and CRC64.
const closedRoomCommitment = '9b1f1aa7961d8b128697a9513728932ecbfa6c15e6d2f5ab63b44b901cd9cba9';

function isApprovedBackupPart(object) {
  if (object.purpose !== firstCopyPurpose || object.volumeCount !== 31 || object.sourceArchiveBytes !== 3113307709 ||
      !hex.test(object.sourceArchiveSha256 ?? '') || !Number.isInteger(object.volumeNumber) ||
      sha256('wave3.first-copy.187/v1/' + object.sourceArchiveSha256) !== originalCommitment) return false;
  if (object.backupKind === 'index') return object.volumeNumber === 31 && object.batch === '187-index';
  return object.backupKind === 'volume' && object.volumeNumber >= 0 && object.volumeNumber < 31 &&
    object.batch === '187-v' + String(object.volumeNumber).padStart(2, '0');
}

export function decodeQueue(encoded) {
  if (!encoded || encoded.length > 4600 || !/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)) {
    throw new Error('Mailbox queue is missing or too large');
  }
  const queue = JSON.parse(gunzipSync(Buffer.from(encoded, 'base64'), { maxOutputLength: 16000 }));
  const recipient = createPublicKey(queue.recipientPem);
  if (sha256(recipient.export({ type: 'spki', format: 'der' })) !== solFingerprint || queue.schema !== 'wave3.oss-mailbox.v1' ||
      !Array.isArray(queue.items) || queue.items.length < 1 ||
      new Set(queue.items.map(x => x.requestId)).size !== queue.items.length) {
    throw new Error('Mailbox queue or recipient is outside the pilot');
  }
  const firstCopy = queue.items[0].object?.purpose === firstCopyPurpose;
  if (queue.items.length > (firstCopy ? 32 : 2) || (firstCopy &&
      (new Set(queue.items.map(i => i.object?.volumeNumber)).size !== queue.items.length ||
       new Set(queue.items.map(i => i.object?.sha256)).size !== queue.items.length))) {
    throw new Error('Invalid number or identity of mailbox parts');
  }
  for (const { requestId, object } of queue.items) {
    if (typeof requestId !== 'string' || !identifier.test(requestId) || !identifier.test(object?.batch ?? '') || !hex.test(object.sha256 ?? '') ||
        object.objectKey !== prefix + object.sha256 || !Number.isSafeInteger(object.bytes) || object.bytes < 1 ||
        typeof object.crc64Ecma !== 'string' || !/^[0-9]{1,20}$/u.test(object.crc64Ecma)) {
      throw new Error('Mailbox item lacks exact archive identity');
    }
    if (firstCopy) {
      if (!isApprovedBackupPart(object)) throw new Error('First-copy part differs from the approved source');
      if (object.backupKind === 'index' && queue.items.at(-1).requestId !== requestId) {
        throw new Error('Backup index must follow its volumes');
      }
    } else if (object.purpose === 'first-copy-room-v1') {
      const identity = [object.purpose, object.backupKind, object.batch, object.sha256, object.bytes, object.crc64Ecma];
      if (queue.items.length !== 1 || Object.keys(object).length !== 7 || sha256(JSON.stringify(identity)) !== closedRoomCommitment) {
        throw new Error('Closed-room backup differs from the approved ciphertext');
      }
    } else if (object.purpose !== undefined || !object.sourceVolumeId || !object.sourceIndexId ||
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

export function encodeMailboxEnvelope(common, envelope) {
  const metadata = { ...common, [header('ticket')]: envelope.toString('base64'), [header('ticket-sha256')]: sha256(envelope) };
  const size = () => Object.entries(metadata).reduce((total, [name, value]) => total + Buffer.byteLength(name + value), 0);
  if (size() > 7800) {
    metadata[header('ticket')] = gzipSync(envelope).toString('base64');
    metadata[header('ticket-encoding')] = 'gzip-base64';
  }
  if (size() > 7800) throw new Error('Sealed mailbox metadata exceeds the safe limit');
  return metadata;
}

export function buildIssuedTicket({ bucket, object, requestId, encodedQueue, recipient, mailboxCredentials,
  archiveCredentials, at, pollLifetime, attempt = randomUUID() }) {
  const ticket = makeScopedTicket(bucket, object, archiveCredentials, at);
  const expirySeconds = Number(new URL(ticket.put).searchParams.get('x-oss-expires'));
  if (!Number.isSafeInteger(expirySeconds) || expirySeconds < 240) throw new Error('Archive grant expires too soon');
  const deadline = Math.floor(at.getTime() / 1000) + expirySeconds - 15;
  const ackHeaders = secureHeaders(encodedQueue, 'ack', requestId, attempt, deadline);
  const ack = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'PUT', ackHeaders, at, 1200);
  const poll = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'HEAD', {}, at, pollLifetime);
  const envelope = sealTicket(object, ticket, recipient, { requestId, attempt, ack, poll, deadline });
  return { attempt, deadline, metadata: encodeMailboxEnvelope(secureHeaders(encodedQueue, 'issued', requestId, attempt, deadline), envelope) };
}

export function transitionAfterRead(headers, queue, current) {
  const next = readState(headers, queue);
  if (next.index !== current.index || next.attempt !== current.attempt || next.state === 'ready') {
    throw new Error('Mailbox changed outside the current attempt');
  }
  return next;
}

export function buildPollRenewal(bucket, credentials, recipient, at, duration) {
  const poll = signOssUrl(bucket, mailboxKey, credentials, 'HEAD', {}, at, duration);
  // The URL already reserves a margin before the underlying STS credentials expire.
  const validUntil = Math.floor(at.getTime() / 1000) + Number(new URL(poll).searchParams.get('x-oss-expires'));
  const envelope = sealMailboxPayload({ control: { kind: 'wave3.mailbox-head-renewal.v1', poll, validUntil } }, recipient);
  return {
    [header('poll-expiry-version')]: '2', [header('poll-until')]: String(validUntil),
    [header('poll-renewal')]: envelope.toString('base64'), [header('poll-renewal-sha256')]: sha256(envelope),
  };
}

const queueId = queue => sha256(JSON.stringify(queue.items.map(({requestId, object}) => [requestId, object.sha256])));

function firstCopyVolumes(queue) {
  const lead = queue.items[0].object.volumeNumber;
  if (queue.items.length > 3 || !queue.items.every(({object}, index) =>
    object.purpose === firstCopyPurpose && object.backupKind === 'volume' && object.volumeNumber === lead + index)) {
    throw new Error('First-copy continuation requires a contiguous volume group');
  }
  return queue.items.map(({object}) => object);
}

export function firstCopySuccessor(previous, candidate) {
  const last = firstCopyVolumes(previous).at(-1).volumeNumber;
  if (firstCopyVolumes(candidate)[0].volumeNumber !== last + 1 ||
      candidate.items.some(n => previous.items.some(p => p.requestId === n.requestId || p.object.sha256 === n.object.sha256))) {
    throw new Error('Unexpected first-copy successor');
  }
  return candidate;
}

function plannedReleases(anchor, approved) {
  if (!hex.test(anchor ?? '') || !Array.isArray(approved) || !approved.length) {
    throw new Error('An exact release predecessor and approved successors are required');
  }
  const after = new Map();
  const byRun = new Map();
  const seenCommitments = new Set();
  let previous = anchor;
  for (const {run, commitment} of approved) {
    const step = {previous, run, commitment};
    validateAdmission(step);
    if (run === anchor || byRun.has(run) || seenCommitments.has(commitment)) {
      throw new Error('Release plan repeats a queue');
    }
    after.set(previous, step);
    byRun.set(run, step);
    seenCommitments.add(commitment);
    previous = run;
  }
  return {after, byRun};
}

function validateHistoricalZipRelease(queue) {
  if (!queue.items.every(({object}) => object.purpose === undefined &&
    hex.test(object.sourceZipReleaseReceiptSha256 ?? ''))) {
    throw new Error('Automatic release requires independently verified historical ZIP receipts');
  }
}

export async function runMailbox(env, fetchRequest = fetch, delay = sleep, now = Date.now, expectedRun, renewOnly = false,
  admission, followFirstCopy = false, approvedReleaseSequence) {
  const events = ['push', 'workflow_dispatch'];
  const scheduled = env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  if (renewOnly && !hex.test(expectedRun ?? '')) throw new Error('An exact queue is required for lease renewal');
  if (admission) {
    validateAdmission(admission);
    if (scheduled || renewOnly || admission.run !== expectedRun) throw new Error('Invalid dispatch for private intake');
  }
  if (followFirstCopy && (scheduled || renewOnly || admission || !hex.test(expectedRun ?? ''))) {
    throw new Error('First-copy continuation needs an exact explicitly dispatched predecessor');
  }
  if (approvedReleaseSequence !== undefined && (renewOnly || admission || followFirstCopy)) {
    throw new Error('The approved release plan must use its own dispatch');
  }
  const releasePlan = approvedReleaseSequence === undefined ? null : plannedReleases(expectedRun, approvedReleaseSequence);
  const maintainLease = scheduled || renewOnly || Boolean(admission) || followFirstCopy || Boolean(releasePlan);
  const token = await getOidcToken(env, fetchRequest, mailboxWorkflow, events);
  const bucket = env.WAVE3_OSS_BUCKET || await lookupBucket(token, fetchRequest, now);
  if (!bucketPattern.test(bucket)) throw new Error('Private OSS bucket variable unavailable');
  const ticketProfile = { ...profile, bucket };
  const controlObject = { batch: 'mailbox', objectKey: mailboxKey };
  const mailboxCredentials = await assumeObjectRole(ticketProfile, controlObject, token, fetchRequest, maintainLease ? 3600 : 1800);
  const end = now() + 13 * 60_000;

  async function read(allowUnregistered = false) {
    const url = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'HEAD', {}, new Date(now()));
    const response = await fetchRequest(url, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (allowUnregistered && response.status === 404) return null;
    if (!response.ok) throw new Error(`Mailbox HEAD failed (${response.status})`);
    return response.headers;
  }

  async function write(metadata, at) {
    const url = signOssUrl(bucket, mailboxKey, mailboxCredentials, 'PUT', metadata, at);
    const result = await fetchRequest(url, { method: 'PUT', headers: metadata, body: Buffer.alloc(0),
      redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (!result.ok) throw new Error(`Mailbox PUT failed (${result.status})`);
  }

  async function continueFirstCopy(queue, encoded, current) {
    const volumes = firstCopyVolumes(queue);
    const firstVolume = volumes.at(-1).volumeNumber + 1;
    if (firstVolume > 30) return null;
    const successorToken = await getOidcToken(env, fetchRequest, mailboxWorkflow, events);
    await Promise.all(volumes.map(async object => {
      const credentials = await assumeScopedRole(ticketProfile, successorToken, fetchRequest, {
        action: 'oss:GetObject', resource: `acs:oss:*:*:${bucket}/${object.objectKey}`, session: 'wave3-first-copy-head',
      });
      const url = signOssUrl(bucket, object.objectKey, credentials, 'HEAD', {}, new Date(now()));
      const response = await fetchRequest(url, {method:'HEAD', redirect:'error', signal:AbortSignal.timeout(12000)});
      if (!response.ok || response.headers.get('content-length') !== String(object.bytes) ||
          response.headers.get('x-oss-hash-crc64ecma') !== object.crc64Ecma) {
        throw new Error('First-copy predecessor failed HEAD verification');
      }
    }));
    const previous = queueId(queue);
    const objectKey = firstCopySuccessorKey(previous);
    const credentials = await assumeObjectRole(ticketProfile, {batch:'intake', objectKey}, successorToken, fetchRequest);
    async function inspect() {
      const url = signOssUrl(bucket, objectKey, credentials, 'HEAD', {}, new Date(now()));
      const response = await fetchRequest(url, {method:'HEAD', redirect:'error', signal:AbortSignal.timeout(12000)});
      if (response.status === 404 || response.status === 403) return null;
      if (!response.ok) throw new Error(`Private intake HEAD failed (${response.status})`);
      return admittedQueue(response.headers);
    }
    let incoming = await inspect();
    if (!incoming) {
      const at = new Date(now());
      const intake = firstCopySuccessorPost(bucket, previous, firstVolume, credentials, at);
      const envelope = sealMailboxPayload({control:{intake}}, queue.recipient);
      // The last issued volume already gave the consumer a polling lease.
      const metadata = { ...secureHeaders(encoded, 'ack', queue.items[current.index].requestId, current.attempt, current.deadline),
        [header('intake')]:envelope.toString('base64'), [header('intake-sha256')]:sha256(envelope) };
      if (Object.entries(metadata).reduce((n,[k,v]) => n + Buffer.byteLength(k+v), 0) > 7800) {
        throw new Error('Private intake metadata exceeds the safe limit');
      }
      await write(metadata, at);
      console.log(`First-copy successor offer opened for volume ${firstVolume}.`);
      while (!incoming && now() < end - 30_000) {
        await delay(6000);
        incoming = await inspect();
      }
      if (!incoming) throw new Error('Private intake was not received');
    }
    const next = firstCopySuccessor(queue, decodeQueue(incoming));
    const verification = await read();
    const state = readState(verification, queue);
    if (verification.get(header('queue')) !== encoded || state.state !== 'ack' ||
        state.index !== current.index || state.attempt !== current.attempt) {
      throw new Error('Predecessor changed during private intake');
    }
    await write({'content-type':'application/octet-stream', [header('channel')]:'v1', [header('state')]:'ready',
      [header('queue')]:incoming}, new Date(now()));
    const observed = await read();
    if (observed.get(header('queue')) !== incoming) throw new Error('Private intake registration was not confirmed');
    console.log(`First-copy successor registered for volume ${firstVolume}.`);
    return {encoded:incoming, queue:next, observed};
  }

  async function registerApproved(initial, encoded, queue, admission, historicalOnly = false) {
    const old = readState(initial, queue);
    if (old.state !== 'ack' || old.index !== queue.items.length - 1) throw new Error('Private intake requires the final acknowledgement');
    const object = {batch: 'intake', objectKey: intakeKey(admission.commitment)};
    const currentToken = historicalOnly ? await getOidcToken(env, fetchRequest, mailboxWorkflow, events) : token;
    const credentials = await assumeObjectRole(ticketProfile, object, currentToken, fetchRequest);
    async function inspectIntake() {
      const url = signOssUrl(bucket, object.objectKey, credentials, 'HEAD', {}, new Date(now()));
      const response = await fetchRequest(url, {method:'HEAD', redirect:'error', signal:AbortSignal.timeout(12000)});
      if (response.status === 404 || response.status === 403) return null;
      if (!response.ok) throw new Error(`Private intake HEAD failed (${response.status})`);
      return admittedQueue(response.headers, admission.commitment);
    }
    let incoming = await inspectIntake();
    if (!incoming) {
      const at = new Date(now());
      const offer = intakePost(bucket, admission.commitment, credentials, at);
      const envelope = sealMailboxPayload({control:{intake:offer}}, queue.recipient);
      const headers = { ...secureHeaders(encoded, 'ack', queue.items[old.index].requestId, old.attempt, old.deadline),
        [header('intake')]:envelope.toString('base64'), [header('intake-sha256')]:sha256(envelope) };
      if (Object.entries(headers).reduce((n,[k,v]) => n + Buffer.byteLength(k+v), 0) > 7800) throw new Error('Private intake metadata exceeds the safe limit');
      await write(headers, at);
      console.log('The original worker can submit its private manifest.');
      const until = historicalOnly ? Math.min(now() + 10 * 60_000, end - 30_000) : now() + 10 * 60_000;
      while (!incoming && now() < until) { await delay(6000); incoming = await inspectIntake(); }
      if (!incoming) throw new Error('Private intake was not received');
    }
    const next = decodeQueue(incoming);
    if (queueId(next) !== admission.run || next.items.some(n => queue.items.some(p => p.requestId === n.requestId || p.object.sha256 === n.object.sha256))) {
      throw new Error('Unexpected successor in private intake');
    }
    if (historicalOnly) validateHistoricalZipRelease(next);
    const check = await read();
    const state = readState(check, queue);
    if (check.get(header('queue')) !== encoded || state.state !== 'ack' || state.index !== old.index || state.attempt !== old.attempt) {
      throw new Error('Predecessor changed during private intake');
    }
    await write({'content-type':'application/octet-stream', [header('channel')]:'v1', [header('state')]:'ready',
      [header('queue')]:incoming}, new Date(now()));
    const observed = await read();
    if (observed.get(header('queue')) !== incoming) throw new Error('Private intake registration was not confirmed');
    return {observed, encoded:incoming, queue:next};
  }

  let observed = await read(scheduled && !releasePlan);
  if (!observed || (scheduled && !releasePlan && observed.get('content-length') === '0' && !observed.get(header('queue')))) {
    return { acknowledged: 0, unregistered: true };
  }
  let encoded = observed.get(header('queue'));
  let queue = decodeQueue(encoded);
  if (admission && queueId(queue) === admission.previous) {
    ({observed, encoded, queue} = await registerApproved(observed, encoded, queue, admission));
  }
  if (releasePlan) {
    const activeId = queueId(queue);
    if (activeId !== expectedRun) {
      const activePlan = releasePlan.byRun.get(activeId);
      if (!activePlan || sha256(Buffer.from(encoded,'base64')) !== activePlan.commitment) {
        throw new Error('Mailbox queue differs from the approved release plan');
      }
      validateHistoricalZipRelease(queue);
    } else {
      const anchor = readState(observed, queue);
      if (anchor.state !== 'ack' || anchor.index !== queue.items.length - 1) {
        throw new Error('Private intake requires the final acknowledgement');
      }
    }
  } else if (expectedRun && queueId(queue) !== expectedRun) {
    throw new Error('Mailbox queue differs from the dispatched run');
  }
  if (admission && sha256(Buffer.from(encoded,'base64')) !== admission.commitment) throw new Error('Registered queue differs from private intake');
  if (followFirstCopy) firstCopyVolumes(queue);
  const pollLifetime = maintainLease ? 3300 : 1500;
  let current = readState(observed, queue);
  let acknowledged = 0;
  if (renewOnly && (current.state !== 'ack' || current.index !== queue.items.length - 1)) {
    throw new Error('Mailbox renewal requires the final acknowledgement');
  }
  while (now() < end) {
    const index = current.state === 'ack' ? current.index + 1 : current.index;
    if (index === queue.items.length) {
      const nextRelease = releasePlan?.after.get(queueId(queue));
      if (nextRelease) {
        const previousCount = queue.items.length;
        ({observed, encoded, queue} = await registerApproved(observed, encoded, queue, nextRelease, true));
        acknowledged += previousCount;
        current = readState(observed, queue);
        continue;
      }
      if (followFirstCopy) {
        const continuation = await continueFirstCopy(queue, encoded, current);
        if (continuation) {
          acknowledged += queue.items.length;
          ({encoded, queue, observed} = continuation);
          current = readState(observed, queue);
          continue;
        }
      }
      const ttl = Number(observed.get(header('poll-until'))) - Math.floor(now() / 1000);
      if (maintainLease && (observed.get(header('poll-expiry-version')) !== '2' || !(ttl > 30 * 60))) {
        const tick = new Date(now());
        await write({
          ...secureHeaders(encoded, 'ack', queue.items[current.index].requestId, current.attempt, current.deadline),
          ...buildPollRenewal(bucket, mailboxCredentials, queue.recipient, tick, pollLifetime),
        }, tick);
        return { acknowledged: acknowledged + queue.items.length, renewed: true };
      }
      return { acknowledged: acknowledged + queue.items.length };
    }
    const { requestId, object } = queue.items[index];
    const currentSeconds = Math.floor(now() / 1000);
    if (current.state !== 'issued' || current.deadline <= currentSeconds) {
      const freshToken = await getOidcToken(env, fetchRequest, mailboxWorkflow, events);
      const credentials = await assumeObjectRole(ticketProfile, object, freshToken, fetchRequest);
      const tick = new Date(now());
      const { attempt, deadline, metadata } = buildIssuedTicket({ bucket, object, requestId, encodedQueue: encoded,
        recipient: queue.recipient, mailboxCredentials, archiveCredentials: credentials, at: tick, pollLifetime });
      await write(metadata, tick);
      current = { state: 'issued', index, attempt, deadline };
      console.log(`Sealed mailbox ticket issued for batch ${object.batch}.`);
    }
    await delay(8500);
    observed = await read();
    if (observed.get(header('queue')) !== encoded) throw new Error('Mailbox queue changed during active run');
    current = transitionAfterRead(observed, queue, current);
  }
  throw new Error('Mailbox ticket still awaits a verified ACK');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const scheduled = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
    const configured = JSON.parse(readFileSync(new URL('./wave3-oss-mailbox-job.json', import.meta.url), 'utf8'));
    const job = scheduled && configured.operation !== 'release-approved-sequence' ? {} : configured;
    if (job.operation !== undefined && !['renew-final-ack','register-approved','follow-first-copy-187','release-approved-sequence']
      .includes(job.operation)) throw new Error('Unknown mailbox operation');
    const run = job.run;
    if (!scheduled && !hex.test(run ?? '')) throw new Error('Opaque dispatch queue identity missing');
    const result = await runMailbox(process.env, fetch, sleep, Date.now, run, job.operation === 'renew-final-ack',
      job.operation === 'register-approved' ? job : undefined, job.operation === 'follow-first-copy-187',
      job.operation === 'release-approved-sequence' ? (job.successors ?? null) : undefined);
    if (result.unregistered) console.log('No private mailbox queue is registered.');
    if (result.renewed) console.log('The idle mailbox polling lease was renewed privately.');
    console.log(`Verified ${result.acknowledged} mailbox acknowledgement(s).`);
  } catch (error) {
    const safe = /^(Mailbox (HEAD|PUT) failed \(\d{3}\)|Private intake HEAD failed \(\d{3}\)|Private intake metadata exceeds the safe limit|Private intake was not received|Private intake does not match its commitment|Registered queue differs from private intake|Private intake requires the final acknowledgement|Predecessor changed during private intake|Unexpected successor in private intake|RAM policy lookup failed \(\d{3}\)|STS request failed \(\d{3}, [A-Za-z0-9_.-]{1,100}\)|Mailbox ticket still awaits a verified ACK|Mailbox changed outside the current attempt|Private OSS bucket variable unavailable)$/u;
    const safeReleaseErrors = ['First-copy predecessor failed HEAD verification',
      'Mailbox queue differs from the approved release plan', 'Release plan repeats a queue',
      'Automatic release requires independently verified historical ZIP receipts'];
    const message = (safe.test(error.message) || safeReleaseErrors.includes(error.message))
      ? error.message : 'Wave3 private mailbox signer failed before confirming the next step.';
    console.error('::error title=Wave3 mailbox::' + message);
    process.exitCode = 1;
  }
}
