import assert from 'node:assert/strict';
import {read,first,loadFrame,c} from '../fixture.mjs';
import {normalizeTest,projectStarcraftTmgSubmittedPlanningV1 as project} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const {input,qr}=loadFrame(first);
const raw=read(new URL('../model-contrast-gpt54/turn-2.response.json',import.meta.url)).output.providerTurn.toolCalls[0].arguments;
function evaluate(x){return normalizeTest(project(x,input,{terminal:true}),input,qr);}
if(process.argv.includes('--before')){assert.equal(evaluate(raw).reserveComparison.nowRef,raw.actionSelection.ref);console.log('Both historical errors accepted');process.exit(0);}
const fixed=structuredClone(raw);
const tank=fixed.reserveComparison.otherPlacements.find(r=>r.ref==='cb791a6257f4');
tank.evaluation='Tank from red-entry-2 ends 0.678 inches farther from marker 3 than the Raptor. Its weapons may make that deployment more valuable.';
fixed.reserveComparison.waitInstead='After passing, the Raptor can enter at the next ordinary round-2 movement window if the opponent commits. This gives up immediate flank pressure.';
const result=evaluate(fixed);assert.equal(result.reserveComparison.nowRef,raw.actionSelection.ref);
const pair=result.reserveComparison.placementFacts.find(r=>r.ref===tank.ref);assert.equal(pair.gapDeltaFromNowMilliInches,678);
const check=(x,fields)=>assert.throws(()=>evaluate(x),err=>fields.every(f=>err.reserveRepairFields?.includes(f)));
check(raw,['waitInstead','otherPlacements']);
for(const key of ['waitInstead','otherPlacements']){
 let x=structuredClone(fixed);x.reserveComparison[key]=raw.reserveComparison[key];check(x,[key]);
}
for(const valid of ['Pass forfeits the opportunity to deploy again this round. Round 2 is conditional.', 'If we deploy now instead, another unit may still enter later this round. Passing gives up that opportunity.', 'We can watch their deployment this round and enter in round 2 if the lane stays open.']){
 let x=structuredClone(fixed);x.reserveComparison.waitInstead=valid;assert.equal(evaluate(x).reserveComparison.nowRef,raw.actionSelection.ref);
}
console.log('Original reply rejected on both fields; isolated failures, 0.678 inch correction and legal waiting branches verified.');
