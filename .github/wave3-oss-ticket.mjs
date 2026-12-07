import {
  constants, createCipheriv, createHash, createHmac, createPublicKey, publicEncrypt, randomBytes, randomUUID,
} from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const region = 'cn-hangzhou';
const lengths = { '232.1': 66887680, '233.5': 85360640 };
const solFingerprint = 'f2ac52dd54f00bef1a28f4f3c5653d3a15eba54c9d908935f70df0bd6760070d';
const workflowRef = 'ruarualoud/project-d-starcraft-tmg-level3/.github/workflows/wave3-oss-ticket-handoff.yml@refs/heads/codex/wave3-oss-signer';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();
const encode = value => encodeURIComponent(value).replace(/[!'()*]/gu, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
const requestOptions = () => ({ redirect: 'error', signal: AbortSignal.timeout(20000) });

export function validatePilot(profile, batch, uploadUri) {
  const account = /^acs:ram::(\d{12,24}):oidc-provider\/wave3-github-oidc$/u.exec(profile.providerArn ?? '')?.[1];
  if (!account || profile.roleArn !== `acs:ram::${account}:role/wave3-oss-signer-pilot` ||
      !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/u.test(profile.bucket ?? '') || profile.region !== `oss-${region}`) {
    throw new Error('Pilot profile does not match the configured RAM role and region');
  }
  const object = profile.objects?.find(item => item.batch === batch);
  if (!Object.hasOwn(lengths, batch) || !object || object.bytes !== lengths[batch] ||
      !/^[0-9a-f]{64}$/u.test(object.sha256 ?? '') || object.objectKey !== `starcraft/v1/objects/${object.sha256}`) {
    throw new Error('Requested object does not match a pilot batch');
  }
  const url = new URL(uploadUri);
  if (url.origin !== 'https://www.googleapis.com' || url.pathname !== '/upload/drive/v3/files' ||
      url.searchParams.get('uploadType') !== 'resumable' || !url.searchParams.get('upload_id') ||
      url.username || url.password || url.hash) throw new Error('Drive write session is unavailable');
  const key = createPublicKey(profile.recipientPem);
  if (sha256(key.export({ type: 'spki', format: 'der' })) !== solFingerprint) throw new Error('Sol recipient key differs from the pinned key');
  return { object, key, url };
}

export async function getOidcToken(env, fetchRequest, expectedWorkflow = workflowRef, allowedEvents = ['push'], expectedSubject = 'repo:ruarualoud@38646339/project-d-starcraft-tmg-level3@1349320053:ref:refs/heads/codex/wave3-oss-signer') {
  const url = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set('audience', 'sts.aliyuncs.com');
  const response = await fetchRequest(url, {
    ...requestOptions(), headers: { Authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` },
  });
  if (!response.ok) throw new Error('GitHub identity request failed');
  const { value: token } = await response.json();
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
  if (claims.iss !== 'https://token.actions.githubusercontent.com' || claims.aud !== 'sts.aliyuncs.com' ||
      claims.sub !== expectedSubject ||
      claims.sha !== env.GITHUB_SHA || claims.workflow_ref !== expectedWorkflow || !allowedEvents.includes(claims.event_name)) {
    throw new Error('GitHub identity differs from the signer commit');
  }
  return token;
}

export async function assumeScopedRole(profile, token, fetchRequest, { action, resource, session, durationSeconds = 900 }) {
  const policy = {
    Version: '1', Statement: [{ Effect: 'Allow', Action: action, Resource: [resource] }],
  };
  const response = await fetchRequest(`https://sts.${region}.aliyuncs.com/`, {
    ...requestOptions(), method: 'POST', body: new URLSearchParams({
      Action: 'AssumeRoleWithOIDC', Version: '2015-04-01', Format: 'JSON',
      Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/u, 'Z'), SignatureNonce: randomUUID(),
      OIDCProviderArn: profile.providerArn, RoleArn: profile.roleArn, OIDCToken: token,
      DurationSeconds: String(durationSeconds), RoleSessionName: session, Policy: JSON.stringify(policy),
    }),
  });
  const result = await response.json();
  if (!response.ok) {
    const code = /^[A-Za-z0-9_.-]{1,100}$/u.test(result.Code ?? '') ? result.Code : 'Unknown';
    throw new Error(`STS request failed (${response.status}, ${code})`);
  }
  const credentials = result.Credentials;
  if (!credentials?.AccessKeyId || !credentials.AccessKeySecret || !credentials.SecurityToken ||
      !Number.isFinite(Date.parse(credentials.Expiration))) throw new Error('STS response incomplete');
  return credentials;
}

export function assumeObjectRole(profile, object, token, fetchRequest, durationSeconds = 900) {
  return assumeScopedRole(profile, token, fetchRequest, {
    action: ['oss:GetObject', 'oss:PutObject'], resource: `acs:oss:*:*:${profile.bucket}/${object.objectKey}`,
    session: `wave3-batch-${object.batch.replace('.', '-')}`, durationSeconds,
  });
}

export function signOssUrl(bucket, objectKey, credentials, method, signedHeaders = {}, now = new Date(), duration = 840) {
  if (!['HEAD', 'PUT'].includes(method)) throw new Error('Unsupported OSS method');
  const algorithm = 'OSS4-HMAC-SHA256';
  const scopeEnd = 'aliyun_v4_request';
  const dateTime = now.toISOString().replace(/[-:]|\.\d{3}/gu, '');
  const date = dateTime.slice(0, 8);
  const scope = `${date}/${region}/oss/${scopeEnd}`;
  const signingKey = hmac(hmac(hmac(hmac(`aliyun_v4${credentials.AccessKeySecret}`, date), region), 'oss'), scopeEnd);
  const expiration = Math.min(duration, Math.floor((Date.parse(credentials.Expiration) - now.getTime()) / 1000) - 15);
  if (!Number.isFinite(expiration) || expiration < 60) throw new Error('STS expiry too close to issue a ticket');
  const params = {
    'x-oss-signature-version': algorithm, 'x-oss-credential': `${credentials.AccessKeyId}/${scope}`,
    'x-oss-date': dateTime, 'x-oss-expires': String(expiration), 'x-oss-security-token': credentials.SecurityToken,
  };
  const query = Object.keys(params).sort().map(key => `${key}=${encode(params[key])}`).join('&');
  const headers = Object.keys(signedHeaders).sort().map(name => `${name}:${signedHeaders[name]}\n`).join('');
  const canonical = [method, `/${bucket}/${objectKey}`, query, headers, '', 'UNSIGNED-PAYLOAD'].join('\n');
  const signature = hmac(signingKey, [algorithm, dateTime, scope, sha256(canonical)].join('\n')).toString('hex');
  signingKey.fill(0);
  return `https://${bucket}.oss-${region}.aliyuncs.com/${objectKey}?${query}&x-oss-signature=${signature}`;
}

export function makeScopedTicket(bucket, object, credentials, now = new Date()) {
  if (!(Date.parse(credentials.Expiration) - now.getTime() >= 255_000)) {
    throw new Error('STS expiry too close to issue an archive ticket');
  }
  return { key: object.objectKey, size: object.bytes, head: signOssUrl(bucket, object.objectKey, credentials, 'HEAD', {}, now),
    put: signOssUrl(bucket, object.objectKey, credentials, 'PUT', {
      'content-type': 'application/octet-stream', 'x-oss-forbid-overwrite': 'true',
    }, now) };
}

export function sealTicket(object, ticket, publicKey, control) {
  const inner = { objects: [object], tickets: { [object.sha256]: ticket } };
  if (control) inner.control = control;
  return sealMailboxPayload(inner, publicKey);
}

export function sealMailboxPayload(inner, publicKey) {
  const dataKey = randomBytes(32);
  const iv = randomBytes(12);
  try {
    const packed = gzipSync(JSON.stringify(inner));
    const cipher = createCipheriv('aes-256-gcm', dataKey, iv);
    const sealed = Buffer.concat([cipher.update(packed), cipher.final(), cipher.getAuthTag()]);
    const wrapped = publicEncrypt({ key: publicKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, dataKey);
    return Buffer.from(JSON.stringify({ compression: 'gzip', wrapped_key: wrapped.toString('base64'),
      nonce: iv.toString('base64'), ciphertext: sealed.toString('base64') }));
  } finally {
    dataKey.fill(0);
  }
}

export async function runPilot(batch, env, fetchRequest = fetch) {
  const profile = JSON.parse(env.WAVE3_PILOT_PROFILE ?? '');
  const { object, key, url } = validatePilot(profile, batch, env[`WAVE3_PILOT_UPLOAD_${batch.replace('.', '')}`]);
  const uploadState = await fetchRequest(url, {
    ...requestOptions(), redirect: 'manual', method: 'PUT', headers: { 'Content-Length': '0', 'Content-Range': 'bytes */*' },
  });
  if (uploadState.status !== 308 || uploadState.headers.has('Range') || uploadState.headers.has('Location')) {
    throw new Error(`Private Drive delivery failed (${uploadState.status})`);
  }
  const token = await getOidcToken(env, fetchRequest);
  const credentials = await assumeObjectRole(profile, object, token, fetchRequest);
  const ticket = makeScopedTicket(profile.bucket, object, credentials);
  const envelope = sealTicket(object, ticket, key);
  const result = await fetchRequest(url, {
    ...requestOptions(), method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: envelope,
  });
  if (!result.ok) throw new Error(`Private Drive delivery failed (${result.status})`);
  return { batch, bytes: envelope.length, sha256: sha256(envelope) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { batch } = JSON.parse(readFileSync(new URL('./wave3-oss-request.json', import.meta.url), 'utf8'));
    if (!Object.hasOwn(lengths, batch)) throw new Error('Unsupported batch');
    const receipt = await runPilot(batch, process.env);
    console.log(`Batch ${receipt.batch} sealed and delivered. Envelope bytes ${receipt.bytes}, SHA-256 ${receipt.sha256}.`);
  } catch (error) {
    const approvedDiagnostic = /^(STS request failed \(\d{3}, [A-Za-z0-9_.-]{1,100}\)|Private Drive delivery failed \(\d{3}\))$/u.test(error.message);
    console.error(approvedDiagnostic ? error.message : 'Wave3 signing failed before confirming private delivery.');
    process.exitCode = 1;
  }
}
