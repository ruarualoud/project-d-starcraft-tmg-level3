import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';

const [runtime, room, report] = process.argv.slice(2).map(s => resolve(s));
const actorFile = join(runtime, 'packages/ppo/actor-critic-v1.mjs');
const {replaySampledDecision, verifyPolicy, seatSamplingStreams} = await import(pathToFileURL(actorFile));
const policy = JSON.parse(await readFile(join(room, 'behavior-checkpoint.json')));
verifyPolicy(policy);
const streams = seatSamplingStreams(2101);
let count = 0;
const slices = [];
const samples = createHash('sha256');
for await (const line of createInterface({input: createReadStream(join(room,'samples.ndjson')), crlfDelay: Infinity})) {
  samples.update(line+'\n');
  const s=JSON.parse(line);
  assert.equal(s.stateRevision,count);
  assert.equal(s.policyId,policy.policyId);
  const rng=streams[s.toPlay];
  if (count<3 || count>=443) {
    const draw=replaySampledDecision(policy,s.observation,rng,s);
    assert.deepEqual(draw.probabilities,s.probabilities);
    slices.push({revision:count+1,seat:s.toPlay,menu:s.candidateOrder.length,rngAfter:draw.rngAfter});
  } else {
    rng.next();
    assert.equal(rng.state,s.rngAfter);
  }
  count++;
}
assert.equal(count,446);
const sampleSha256=samples.digest('hex');
assert.equal(sampleSha256,'06711f2342eb8ae32b1076d76a7c3d2cdc0f58d2037540a1c5c100a1facbee4c');
await writeFile(report, JSON.stringify({schema:'ppo_frozen_policy_slice_v1',policyId:policy.policyId,
  seed:2101, rngTransitions:count, sampleSha256, sampledSlices:slices,
  actorSourceSha256:createHash('sha256').update(await readFile(actorFile)).digest('hex'),
  independentlyRecomputedWorldStates:0, weightsUpdated:false},null,2)+'\n',{flag:'wx',mode:0o600});
