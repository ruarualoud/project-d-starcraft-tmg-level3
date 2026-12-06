import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {makeMatchHost} from './match-host.mjs';
import {fileURLToPath} from 'node:url';

const [run]=process.argv.slice(2);
assert.ok(run && path.basename(run)===run);
const dir=fileURLToPath(new URL('../../build/adversarial-full-match-v1/'+run+'/',import.meta.url));
const receipt=JSON.parse(fs.readFileSync(path.join(dir,'result.json')));
assert.ok(!receipt.parent,'Replay starts at the factory');
const rows=fs.readFileSync(path.join(dir,'edges.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
let observed;
const host=makeMatchHost({plan:receipt.plan,observe:row=>{observed=row;}});
assert.equal(host.version,receipt.version);
let [opening]=host.openings(),state=opening.state,steps=0,endingReached=false;
for(const row of rows){
  assert.equal(state.ref,row.from,'Expected an uninterrupted first variation');
  assert.equal(host.terminal(state),null);
  assert.equal(host.owner(state),row.owner);
  const menu=host.menu(state);
  // Verify the fixed policy takes the first legal proposal and first disclosed raw vector.
  assert.equal(menu.actions.sort((a,b)=>a.localeCompare(b))[0],row.id);
  const k=host.chance(state,row.id);
  assert.equal(k.outcomes[0].id,row.outcome);
  const next=host.apply(state,row.id,row.outcome);
  assert.deepEqual(observed,row);
  state=next.state;steps++;
  if(state.ref===receipt.endingRef) endingReached=true;
  if(row.result) break;
}
assert.ok(observed?.result && host.terminal(state)===observed.result.value);
assert.ok(endingReached);
const audit={status:'replayed',newProcess:true,hostVersion:host.version,root:opening.state.ref,
  steps,final:state.ref,endingRef:receipt.endingRef,result:observed.result,
  chanceProtocol:'first admitted raw outcome for each action, conditional deterministic scenario',
  policy:'first proposal in declared priority order at each reached state',
  trainingTruth:false,eligibleForTraining:false};
fs.writeFileSync(path.join(dir,'replay.json'),JSON.stringify(audit,null,2));
console.log(JSON.stringify(audit));

