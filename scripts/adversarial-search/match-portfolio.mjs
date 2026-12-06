import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {makeMatchHost} from './match-host.mjs';

// Two P1 policies differ only when a legal move and a legal pass coexist.
// Both P2 policies and the chance scenario are identical to the factory searches.
const [plan,previous]=process.argv.slice(2);
assert.ok(['baseline','challenge'].includes(plan));
const base=fileURLToPath(new URL('../../build/adversarial-full-match-v1/',import.meta.url));
if(previous)assert.equal(path.basename(previous),previous);
const expected=previous ? JSON.parse(fs.readFileSync(path.join(base,previous,'policy.json'))) : null;
if(expected)assert.equal(expected.plan,plan);
const dir=expected?path.join(base,previous):fs.mkdtempSync(path.join(base,'hold-'+plan+'-'));
const rows=[];
const host=makeMatchHost({plan,observe:row=>rows.push(row)});
const root=host.openings()[0].state;
let state=root;
while(host.terminal(state)===null){
  assert.ok(rows.length<128,'Policy did not reach a Native terminal within 128 decisions');
  const side=host.owner(state), actions=host.menu(state).actions.sort((a,b)=>a.localeCompare(b));
  let id=actions[0];
  if(side==='player1' && id?.startsWith('02-move-'))id=actions.find(a=>a.startsWith('04-pass-'))??id;
  const [outcome]=host.chance(state,id).outcomes;
  state=host.apply(state,id,outcome.id).state;
  if(expected)assert.deepEqual(rows.at(-1),expected.rows[rows.length-1]);
}
const result=rows.at(-1).result;
const record={hostVersion:host.version,root:root.ref,plan,p1:'hold',chance:'first-raw-outcome',result,rows,trainingTruth:false,eligibleForTraining:false};
if(expected){
  assert.deepEqual(expected,record);
  fs.writeFileSync(path.join(dir,'replay.json'),JSON.stringify({status:'replayed',hostVersion:host.version,root:root.ref,steps:rows.length,result}));
}else fs.writeFileSync(path.join(dir,'policy.json'),JSON.stringify(record));
console.log(dir,rows.length,JSON.stringify(result));

