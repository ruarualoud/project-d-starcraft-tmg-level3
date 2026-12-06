import fs from 'node:fs/promises';
import {loadBehaviorSegmentsV6} from './behavior-segments-v6.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyPolicy} from './actor-critic-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
export const OLD='starcraft_seat_knowledge_features_v2',CURRENT='starcraft_seat_knowledge_features_v5';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
export const weightStorageBytes=policy=>Buffer.from(JSON.stringify({actor:policy.actor,critic:policy.critic}));
export async function loadBehaviorSegment(directory,policy) {
  if(await fs.access(path.join(directory,'segment-v6/manifest.json')).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;}))return loadBehaviorSegmentsV6(directory,policy);
  const file=path.join(directory,'segment/manifest.json');
  const raw=await fs.readFile(file).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(!raw){assert.ok(!policy.behaviorSegment,'SEGMENT_MANIFEST_MISSING');return null;}
  const manifest=JSON.parse(raw);
  assert.equal(manifest.room,path.basename(directory));assert.equal(manifest.startRevision,258);assert.equal(manifest.previousRevision,257);
  assert.equal(manifest.oldEncoderVersion,OLD);assert.equal(manifest.encoderVersion,CURRENT);
  assert.equal(manifest.previousFixedCommit,'52b6170fd4b4fcc9dcd3c7fcaa6871d9ab61d2dc');
  assert.equal(policy.encoderVersion,CURRENT);assert.equal(policy.policyId,manifest.newPolicyId);
  assert.equal(policy.behaviorSegment.segmentId,manifest.segmentId);verifyPolicy(policy);
  for(const [name,expected] of Object.entries(manifest.artifacts)) {
    assert.match(name,/^segment\/[A-Za-z0-9_.-]+$/);assert.equal(sha(await fs.readFile(path.join(directory,name))),expected,'SEGMENT_ARTIFACT_HASH');
  }
  const oldPolicy=JSON.parse(await fs.readFile(path.join(directory,'segment/behavior-v2.json')));verifyPolicy(oldPolicy);
  assert.equal(oldPolicy.encoderVersion,OLD);assert.equal(oldPolicy.policyId,manifest.oldPolicyId);
  assert.deepEqual(oldPolicy.freeze,policy.freeze);assert.equal(manifest.freezeHash,hash(policy.freeze));
  assert.deepEqual(weightStorageBytes(oldPolicy),weightStorageBytes(policy));assert.equal(sha(weightStorageBytes(policy)),manifest.weights.storageSha256);
  const sampleBytes=await fs.readFile(path.join(directory,'samples.ndjson'));
  assert.equal(sha(sampleBytes.subarray(0,manifest.historySamplePrefixBytes)),manifest.historySamplePrefixSha256,'HISTORICAL_SAMPLE_PREFIX_CHANGED');
  assert.equal(sampleBytes.subarray(0,manifest.historySamplePrefixBytes).toString().split('\n').filter(Boolean).length,257);
  function policyForPreRevision(revision) {return revision<257?oldPolicy:policy;}
  function policyForStep(step) {
    const selected=policyForPreRevision(step.stateRevision);
    assert.equal(step.policyId,selected.policyId,'SEGMENT_RECORDED_POLICY_ID');
    assert.equal(step.observation.encoderVersion,selected.encoderVersion,'SEGMENT_RECORDED_ENCODER');
    if(step.stateRevision>=257){assert.equal(step.encoderVersion,CURRENT);assert.equal(step.behaviorSegmentId,manifest.segmentId);}
    return selected;
  }
  return {manifest,oldPolicy,newPolicy:policy,policyForPreRevision,policyForStep};
}
