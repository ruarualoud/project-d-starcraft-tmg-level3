import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {bindDeploymentContact} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/referee-deployment-facts-v4.mjs';
const result=[];
for (const arm of ['Gate','Far']) {
  const pre=JSON.parse(await fs.readFile(arm+'-luna/preflight/checked.json'));
  const spatial=JSON.parse(gunzipSync(await fs.readFile('state/'+arm+'-complete-input.gz'))).input.spatialObservation;
  const obs=pre.observation;
  assert.deepEqual(bindDeploymentContact(obs,spatial,'player2'),pre.certifiedContact);
  for(const [name,patch] of Object.entries({
     swapped:{actor:obs.target,target:obs.actor},wrongModel:{targetModel:spatial.units.find(u=>u.unitId===obs.actor).modelIds[0]},
     unknownActor:{actor:'missing-unit'}})) {
    assert.throws(()=>bindDeploymentContact({...obs,...patch},spatial,'player2'),/PARTICIPANT_INVALID/);
    result.push({arm,case:name,rejected:true});
  }
}
await fs.writeFile('direction-controls.public.json',JSON.stringify(result,null,2)+'\n');
