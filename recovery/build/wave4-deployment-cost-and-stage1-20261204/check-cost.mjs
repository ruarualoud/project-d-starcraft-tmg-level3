import assert from 'node:assert/strict';
import fs from 'node:fs';
import {first,loadFrame,c} from './fixture.mjs';
import {normalizeTest,projectStarcraftTmgSubmittedPlanningV1 as project} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const {input,qr}=loadFrame(first);
const args=n=>JSON.parse(fs.readFileSync('live/turn-'+n+'.response.json')).output.providerTurn.toolCalls[0].arguments;
const raw=args(2), edit=args(3);
raw.reserveComparison.otherPlacements.push(...edit.value);
const submit=x=>normalizeTest(project(x,input,{terminal:true}),input,qr);
if(process.argv.includes('--before')){
 const result=submit(raw);assert(result.recommendedCandidateId);console.log('Historical wrong cost and wrong focal entry accepted',raw.reserveComparison.nowRef);process.exit(0);
}
const bad=raw.reserveComparison.otherPlacements.find(p=>p.ref==='23b48a6ae3fa');
const reason=error=>error.reserveRepairField==='otherPlacements' && /Supply/u.test(error.message);
assert.throws(()=>submit(raw),reason);
const change=e=>{bad.evaluation=e;return submit(raw);};
assert.throws(()=>change('This Roach spends less Supply than the selected deployment.'),reason);
assert.throws(()=>change('This row has the same Supply cost as Siege Tank.'),reason);
assert.throws(()=>change('Compared with the focal red-entry-2 Stukov, the Roach also costs 1 Supply.'),reason);
for(const text of ['The Roach costs the same Supply as the selected Stukov.','Roach spends less Supply than Siege Tank.','The Siege Tank spends more Supply than this Roach.','This Roach is not cheaper than Stukov.','At the same cost, a different route could threaten another objective.']){
 const result=change(text);assert(result.recommendedCandidateId);
 const facts=result.reserveComparison.placementFacts.find(p=>p.ref===bad.ref);
 assert.deepEqual([facts.supply,facts.supplyDeltaFromNow,facts.entry],[1,0,'red-entry-2']);
}
console.log('Checked recorded reply, equal costs, named third unit, reverse subject, alternate entry and retained selection.');
