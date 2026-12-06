import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
import {verifyPolicy} from './actor-critic-v1.mjs';import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
const V2='starcraft_seat_knowledge_features_v2',V5='starcraft_seat_knowledge_features_v5',V6='starcraft_seat_knowledge_features_v6',sha=b=>createHash('sha256').update(b).digest('hex'),weights=p=>Buffer.from(JSON.stringify({actor:p.actor,critic:p.critic}));
export async function loadBehaviorSegmentsV6(directory,policy){
  const folder=path.join(directory,'segment-v6'),m=JSON.parse(await fs.readFile(path.join(folder,'manifest.json')));
  const coreFields=['schema','room','previousRevision','startRevision','previousFixedCommit','previousFileSha256','oldEncoderVersion','encoderVersion','candidateVersion','oldPolicyId','basePolicyId','priorSegmentId','priorManifestSha256','freezeHash','weights','historySamplePrefixBytes','historySamplePrefixSha256','originalRuntimePackageSha256','projectionSourceSha256'];
  assert.equal(hash(Object.fromEntries(coreFields.map(k=>[k,m[k]]))),m.segmentId,'V6_SEGMENT_CORE_IDENTITY');
  assert.equal(m.room,path.basename(directory));assert.equal(m.previousRevision,270);assert.equal(m.startRevision,271);assert.equal(m.oldEncoderVersion,V5);assert.equal(m.encoderVersion,V6);
  assert.equal(m.previousFixedCommit,'35ee0ec4c0cd99cdb06823ccc40700910a634393');assert.equal(m.previousFileSha256,'4920b9460673dff8048e5ac87affacc00e97e01462c6146ffabd7ab5dba47c62');
  for(const [name,h] of Object.entries(m.artifacts)){assert.match(name,/^segment\/[A-Za-z0-9_.-]+$/);assert.equal(sha(await fs.readFile(path.join(folder,path.basename(name)))),h,'V6_SEGMENT_ARTIFACT_HASH');}
  const p2=JSON.parse(await fs.readFile(path.join(folder,'behavior-v2.json'))),p5=JSON.parse(await fs.readFile(path.join(folder,'behavior-v5.json'))),p6=JSON.parse(await fs.readFile(path.join(folder,'behavior-v6.json')));
  for(const p of [p2,p5,p6,policy]){verifyPolicy(p);assert.deepEqual(p.freeze,p2.freeze);assert.deepEqual(weights(p),weights(p2));}
  assert.equal(p2.encoderVersion,V2);assert.equal(p5.encoderVersion,V5);assert.equal(p6.encoderVersion,V6);assert.equal(policy.policyId,p6.policyId);assert.equal(policy.policyId,m.newPolicyId);assert.equal(policy.behaviorSegment.segmentId,m.segmentId);assert.equal(sha(weights(policy)),m.weights.storageSha256);assert.equal(hash(policy.freeze),m.freezeHash);
  assert.equal(p2.policyId,m.basePolicyId);assert.equal(p5.policyId,m.oldPolicyId);assert.equal(policy.behaviorSegment.oldPolicyId,p5.policyId);
  const priorRaw=await fs.readFile(path.join(folder,'previous-v5-manifest.json')),prior=JSON.parse(priorRaw);assert.equal(sha(priorRaw),m.priorManifestSha256);assert.equal(prior.segmentId,m.priorSegmentId);assert.equal(prior.newPolicyId,p5.policyId);assert.equal(p5.behaviorSegment.segmentId,prior.segmentId);
  const critical=['packages/ppo/player-knowledge-v2.mjs','packages/ppo/knowledge-features-v2.mjs','packages/ppo/decision-port-v1.mjs','packages/ppo/friendly-unit-projection-v5.mjs','packages/ppo/friendly-damage-payment-v6.mjs','packages/ppo/behavior-segments-v6.mjs','packages/ppo/behavior-segment-v5.mjs','scripts/support/verify-behavior-segment-v5.mjs','scripts/support/starcraft-ppo-v31-host-v1.mjs'];assert.deepEqual(Object.keys(m.projectionSourceSha256).sort(),critical.sort());
  const runtimeRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');for(const name of critical)assert.equal(sha(await fs.readFile(path.join(runtimeRoot,name))),m.projectionSourceSha256[name],'V6_LIVE_SOURCE_HASH');
  const expected=[{startRevision:1,endRevision:257,encoderVersion:V2,policyId:p2.policyId},{startRevision:258,endRevision:270,encoderVersion:V5,policyId:p5.policyId},{startRevision:271,endRevision:null,encoderVersion:V6,policyId:p6.policyId}];
  assert.deepEqual(m.segments.map(({startRevision,endRevision,encoderVersion,policyId})=>({startRevision,endRevision,encoderVersion,policyId})),expected);
  const bytes=await fs.readFile(path.join(directory,'samples.ndjson')),prefix=bytes.subarray(0,m.historySamplePrefixBytes);assert.equal(sha(prefix),m.historySamplePrefixSha256,'V6_HISTORY_PREFIX_CHANGED');assert.equal(prefix.toString().split('\n').filter(Boolean).length,270);
  const policies=[p2,p5,p6];
  function index(pre){assert.ok(Number.isSafeInteger(pre)&&pre>=0);return pre<257?0:pre<270?1:2;}
  function policyForPreRevision(pre){return policies[index(pre)];}
  function policyForStep(step){
    const i=index(step.stateRevision),p=policies[i];assert.equal(step.policyId,p.policyId,'V6_RECORDED_POLICY');assert.equal(step.observation.encoderVersion,p.encoderVersion,'V6_RECORDED_ENCODER');
    if(i>0){assert.equal(step.encoderVersion,p.encoderVersion);assert.equal(step.behaviorSegmentId,m.segments[i].segmentId);}
    return p;
  }
  return {manifest:m,oldPolicy:p2,priorPolicy:p5,newPolicy:p6,policyForPreRevision,policyForStep,policiesByEncoder:{[V2]:p2,[V5]:p5,[V6]:p6}};
}
