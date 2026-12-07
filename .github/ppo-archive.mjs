import { createPublicKey, createCipheriv, createHash, diffieHellman, generateKeyPairSync, hkdfSync, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { assumeScopedRole, getOidcToken, signOssUrl } from './wave3-oss-ticket.mjs';
import { signPrivateIntake } from './wave3-private-intake.mjs';
import { readSigningPolicy } from './wave3-oss-mailbox.mjs';

const account = '1292101266403072';
const root = 'starcraft/v1/ppo/';
const configKey = root + 'control/config';
const leaseKey = root + 'control/lease';
const inboxKey = root + 'control/inbox';
const policyName = 'ppo-archive-v1';
const policyArn = 'acs:ram:*:' + account + ':policy/' + policyName;
const repo = 'ruarualoud/project-d-starcraft-tmg-level3';
const ref = 'refs/heads/codex/ppo-oss-signer';
const identity = {
  providerArn: 'acs:ram::' + account + ':oidc-provider/wave3-github-oidc',
  roleArn: 'acs:ram::' + account + ':role/ppo-oss-archive-signer',
};
const workflow = repo + '/.github/workflows/ppo-archive.yml@' + ref;
const subject = 'repo:ruarualoud@38646339/project-d-starcraft-tmg-level3@1349320053:ref:' + ref;
const pack = value => gzipSync(Buffer.from(JSON.stringify(value))).toString('base64url');
const unpack = value => JSON.parse(gunzipSync(Buffer.from(value, 'base64url'), { maxOutputLength: 16384 }));
const check = (state, detail) => { if (!state) throw new Error(detail); };

export function bucketFromPolicy(version) {
  check(version?.VersionId === 'v1' && version.IsDefaultVersion === true, 'policy-version');
  const document = JSON.parse(decodeURIComponent(version.PolicyDocument));
  const expected = new Map([[configKey,'oss:GetObject'], [leaseKey,'oss:GetObject,oss:PutObject'],
    [inboxKey,'oss:GetObject,oss:PutObject'], [root+'objects/*','oss:GetObject,oss:PutObject']]);
  let bucket;
  let discovery = false;
  for (const statement of document.Statement) {
    check(statement.Effect === 'Allow' && Object.keys(statement).length === 3, 'policy-effect');
    const actions = [statement.Action].flat().sort().join(',');
    for (const resource of [statement.Resource].flat()) {
      if (resource === policyArn && actions === 'ram:GetPolicyVersion') { discovery = true; continue; }
      const parts = /^acs:oss:\*:\*:([a-z0-9][a-z0-9-]{1,61}[a-z0-9])\/(.+)$/u.exec(resource);
      check(parts && expected.get(parts[2]) === actions && (!bucket || bucket === parts[1]), 'policy-scope');
      bucket = parts[1];
      expected.delete(parts[2]);
    }
  }
  check(discovery && !expected.size && bucket, 'policy-incomplete');
  return bucket;
}

export function items(raw) {
  check(Array.isArray(raw) && raw.length > 0 && raw.length <= 2, 'queue-length');
  const rows = raw.map(({ batch, sha256, bytes, crc64Ecma }) => {
    check(typeof batch === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/u.test(batch) &&
      typeof sha256 === 'string' && /^[a-f0-9]{64}$/u.test(sha256) && Number.isSafeInteger(bytes) && bytes > 0 &&
      typeof crc64Ecma === 'string' && /^(0|[1-9][0-9]{0,19})$/u.test(crc64Ecma) &&
      BigInt(crc64Ecma) < (1n << 64n), 'object-identity');
    return { batch, sha256, bytes, crc64Ecma };
  });
  check(new Set(rows.map(r => r.sha256)).size === rows.length && new Set(rows.map(r => r.batch)).size === rows.length, 'duplicate-item');
  return rows;
}

export function seal(x, payload) {
  check(typeof x === 'string' && /^[A-Za-z0-9_-]{43}$/u.test(x), 'recipient-key');
  const peer = createPublicKey({format:'jwk',key:{kty:'OKP',crv:'X25519',x}});
  const { privateKey, publicKey } = generateKeyPairSync('x25519');
  const shared = diffieHellman({privateKey,publicKey:peer});
  const key = Buffer.from(hkdfSync('sha256',shared,Buffer.alloc(0),Buffer.from('PPO archive work order v1'),32));
  const nonce = randomBytes(12);
  try {
    const cipher = createCipheriv('aes-256-gcm',key,nonce);
    const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify(payload))),cipher.final(),cipher.getAuthTag()]);
    return { v:1,compression:'gzip',epk:publicKey.export({format:'jwk'}).x,nonce:nonce.toString('base64url'),ciphertext:body.toString('base64url') };
  } finally { key.fill(0); shared.fill(0); }
}

const headersForPut = {'content-type':'application/octet-stream','x-oss-forbid-overwrite':'true'};
const request = (url, method, headers={},body) => fetch(url,{method,headers,body,redirect:'error',signal:AbortSignal.timeout(25000)});
const shortHash = queue => createHash('sha256').update(JSON.stringify(queue)).digest('hex');

export async function issue() {
  const token = await getOidcToken(process.env, fetch, workflow, ['push','workflow_dispatch'], subject);
  const version = await readSigningPolicy(identity,token,fetch,Date.now,policyName,policyArn,'ppo-policy');
  const bucket = bucketFromPolicy(version);
  const access = (key,write,session) => assumeScopedRole(identity,token,fetch,{
    action:write?['oss:GetObject','oss:PutObject']:['oss:GetObject'],resource:'acs:oss:*:*:'+bucket+'/'+key,
    session:'ppo-'+session,durationSeconds:3600,
  });
  const sign = (key,creds,method,headers={}) => signOssUrl(bucket,key,creds,method,headers,new Date(),3400);
  const [configCreds,leaseCreds,inboxCreds] = await Promise.all([access(configKey,false,'config'),access(leaseKey,true,'lease'),access(inboxKey,false,'inbox')]);
  const [configHead,currentHead,inboxHead] = await Promise.all([[configKey,configCreds],[leaseKey,leaseCreds],[inboxKey,inboxCreds]].map(([key,creds])=>request(sign(key,creds,'HEAD'),'HEAD')));
  check(configHead.status===200 && currentHead.status===200 && configHead.headers.get('content-length')==='0' && currentHead.headers.get('content-length')==='0','control-read-'+configHead.status+'-'+currentHead.status);
  check([200,404].includes(inboxHead.status),'inbox-read-'+inboxHead.status);
  const config=unpack(configHead.headers.get('x-oss-meta-ppo-config'));
  check(config.schema==='ppo.archive-config.v1','config-schema');
  const saved=currentHead.headers.get('x-oss-meta-ppo-current');
  const state=saved?unpack(saved):{generation:1,items:config.initial};
  check(Number.isSafeInteger(state.generation)&&state.generation>=1,'generation');
  state.items=items(state.items);
  async function inspect(queue) {
    return Promise.all(queue.map(async item=>{
      const key=root+'objects/'+item.sha256;
      const creds=await access(key,true,'object');
      const head=sign(key,creds,'HEAD');
      const response=await request(head,'HEAD');
      const exists=response.status===200;
      check(exists || response.status===404,'object-read-'+response.status);
      if(exists) check(response.headers.get('content-length')===String(item.bytes)&&response.headers.get('x-oss-hash-crc64ecma')===item.crc64Ecma,'object-integrity');
      return {exists,ticket:{...item,key,head,put:sign(key,creds,'PUT',headersForPut)}};
    }));
  }
  let observations=await inspect(state.items);
  if(inboxHead.status===200 && observations.every(o=>o.exists)) {
    const proposal=unpack(inboxHead.headers.get('x-oss-meta-ppo-queue'));
    if(proposal.generation===state.generation+1 && proposal.previous===shortHash(state.items)) {
      state.items=items(proposal.items);
      state.generation=proposal.generation;
      observations=await inspect(state.items);
    }
  }
  const poll=sign(leaseKey,leaseCreds,'HEAD');
  const completed=observations.every(o=>o.exists);
  const grant={format:'ppo.oss-grants.v1',generation:state.generation,poll,commitment:shortHash(state.items),
    tickets:completed?[]:observations.map(o=>o.ticket)};
  if(completed) {
    const inboxWriter=await access(inboxKey,true,'next-queue');
    grant.completed=state.items;
    grant.next=signPrivateIntake(bucket,inboxKey,'x-oss-meta-ppo-queue',false,inboxWriter,new Date());
  }
  const envelope=seal(config.recipientX,grant);
  const headers={'content-type':'application/octet-stream','x-oss-meta-ppo-channel':'v1',
    'x-oss-meta-ppo-current':pack(state),'x-oss-meta-ppo-envelope':Buffer.from(JSON.stringify(envelope)).toString('base64url')};
  check(Object.entries(headers).reduce((n,[k,v])=>n+k.length+v.length,0)<=7800,'lease-metadata-size');
  const publish=await request(sign(leaseKey,leaseCreds,'PUT',headers),'PUT',headers,new Uint8Array(0));
  check(publish.ok,'lease-publish-'+publish.status);
  const verified=await request(poll,'HEAD');
  check(verified.ok&&verified.headers.get('x-oss-meta-ppo-envelope')===headers['x-oss-meta-ppo-envelope'],'lease-readback');
  console.log('PPO grant verified; generation %d, objects %d, matched HEAD %d.',state.generation,observations.length,observations.filter(o=>o.exists).length);
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  issue().catch(error=>{ console.error(/^[a-zA-Z0-9 ()_.:,-]{1,100}$/u.test(error.message)?error.message:'PPO signing failed');process.exitCode=1; });
}
