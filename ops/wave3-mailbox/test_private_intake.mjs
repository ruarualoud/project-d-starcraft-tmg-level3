import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { admittedQueue, intakeKey, intakePost } from '../../.github/wave3-private-intake.mjs';
import { runMailbox } from '../../.github/wave3-oss-mailbox.mjs';

const pem = readFileSync(process.argv[2], 'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const fixedTime = Date.parse('2026-12-07T08:45:00Z');
const credentials = {AccessKeyId:'fake', AccessKeySecret:'synthetic', SecurityToken:'test-only',
  Expiration:new Date(fixedTime+3600000).toISOString()};
const header = 'x-oss-meta-wave3-';
function fixture(batch) {
  const digest = sha(batch);
  const object = {batch, sha256:digest, objectKey:'starcraft/v1/wave3/objects/'+digest, bytes:2, crc64Ecma:'1',
    sourceVolumeId:'synthetic',sourceIndexId:'synthetic',sourcePath:'fixture',sourceIndexSha256:sha('idx'),canonicalMembers:1,verifiedSignatures:1};
  const packed = gzipSync(JSON.stringify({schema:'wave3.oss-mailbox.v1', recipientPem:pem, items:[{requestId:batch,object}]}));
  return {packed, batch, encoded:packed.toString('base64'), id:sha(JSON.stringify([[batch,digest]]))};
}
const previous = fixture('before');
const next = fixture('after');
const job = {run:next.id, previous:previous.id, commitment:sha(next.packed)};
const env = {WAVE3_OSS_BUCKET:'unit-test',GITHUB_SHA:'a'.repeat(40),GITHUB_EVENT_NAME:'push',
  ACTIONS_ID_TOKEN_REQUEST_URL:'https://fixture.invalid/id', ACTIONS_ID_TOKEN_REQUEST_TOKEN:'test'};
const claims = {sha:env.GITHUB_SHA,event_name:'push',iss:'https://token.actions.githubusercontent.com',aud:'sts.aliyuncs.com',
  sub:'repo:ruarualoud@38646339/project-d-starcraft-tmg-level3@1349320053:ref:refs/heads/codex/wave3-oss-signer',
  workflow_ref:'ruarualoud/project-d-starcraft-tmg-level3/.github/workflows/wave3-oss-mailbox.yml@refs/heads/codex/wave3-oss-signer'};
const jwt = 'x.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.x';

async function run({state='ack', registered=false, changed=false, tampered=false}={}) {
  const start = registered ? next : previous;
  let headers = {'content-length':'0',[header+'channel']:'v1',[header+'state']:state,[header+'queue']:start.encoded,
    [header+'request']:start.batch,[header+'attempt']:'test',[header+'deadline']:'123',[header+'poll-expiry-version']:'2',
    [header+'poll-until']:String(fixedTime/1000+3100)};
  const writes = [];
  let offered = false;
  let time = fixedTime;
  async function fetchFixture(target, options) {
    const url = new URL(target);
    if (url.hostname==='fixture.invalid') return Response.json({value:jwt});
    if (url.hostname.startsWith('sts.')) return Response.json({Credentials:credentials});
    if (url.pathname==='/'+intakeKey(job.commitment)) {
      assert.equal(options.method,'HEAD');
      return offered ? new Response(null,{headers:{'content-length':'1',[header+'queue']:tampered ? previous.encoded : next.encoded}}) : new Response(null,{status:404});
    }
    assert.equal(url.pathname,'/starcraft/v1/wave3/control/archive-ticket');
    if (options.method==='HEAD') return new Response(null,{headers});
    assert.equal(options.method,'PUT');
    assert.equal(options.body.length,0);
    headers = {...options.headers,'content-length':'0'};
    const state = headers[header+'state'];
    writes.push(state);
    if (state==='ack' && headers[header+'queue']===previous.encoded) {
      offered = true;
      if(changed) headers[header+'attempt']='different';
    }
    if (state==='issued') headers[header+'state']='ack';
    return new Response(null);
  }
  const result = await runMailbox(env,fetchFixture,async ms=>{ time+=ms; },()=>time,job.run,false,job);
  return {writes,result};
}
assert.deepEqual((await run()).writes, ['ack','ready','issued','ack']);
assert.deepEqual((await run({registered:true})).writes, []);
await assert.rejects(run({state:'issued'}), /final acknowledgement/);
await assert.rejects(run({changed:true}), /Predecessor changed/);
await assert.rejects(run({tampered:true}), /does not match/);
assert.throws(()=>admittedQueue(new Headers({'content-length':'2',[header+'queue']:next.encoded}),job.commitment));

const offer = intakePost('unit-test',job.commitment,credentials,new Date(fixedTime));
const py = spawnSync('python3',['-B','-c',`
import base64,json,sys
from datetime import datetime,timezone
from submit_private_intake import upload_fields
offer,enc,epoch=json.load(sys.stdin)
now=datetime.fromtimestamp(epoch/1000,tz=timezone.utc)
data=base64.b64decode(enc)
url,fields=upload_fields(offer,data,'unit-test',now)
assert fields['x-oss-meta-wave3-queue']==enc and fields['x-oss-signature']==offer['signature']
for change in [dict(postUrl='https://elsewhere.invalid/'),dict(commitment='0'*64)]:
    try: upload_fields(dict(offer,**change),data,'unit-test',now)
    except ValueError: pass
    else: raise AssertionError('invalid offer accepted')
`],{cwd:new URL('.',import.meta.url),input:JSON.stringify([offer,next.encoded,fixedTime]),encoding:'utf8'});
assert.equal(py.status,0,py.stderr);
console.log('Private intake, predecessor guards, replay and producer checks passed offline');
