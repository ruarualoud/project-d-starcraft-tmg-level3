import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterLossDeclarationRecheckV1} from '../packages/roster-strategist/roster-loss-budget-basis-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const file=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/workflow.json';
const bytes=await fs.readFile(file),state=JSON.parse(bytes);
const text=await fs.readFile(root+'scripts/run-slice272-cd-contract-recovery-e48.mjs','utf8');
const start=text.indexOf("}else if(line==='loss-recheck'){");
assert.ok(start>=0);const body=text.slice(start+"}else if(line==='loss-recheck'){".length,text.indexOf("}else if(line==='component-author'",start));
let queued;
await new (Object.getPrototypeOf(async function(){}).constructor)('run','createRosterLossDeclarationRecheckV1','log',body)(
 {inspect:async()=>structuredClone(state),enqueue:async jobs=>{queued=jobs;}},createRosterLossDeclarationRecheckV1,()=>{});
assert.equal(queued.length,1);assert.equal(queued[0].id,'final-review:r24:combat_and_losses:round2');
assert.equal(queued[0].role,'roster_workflow_final_review');assert.equal(queued[0].inputs.previousReview.id,'final-review:r24:combat_and_losses');
assert.equal(queued[0].inputs.review.value.lossClaimBasisVersion,1);assert.deepEqual(await fs.readFile(file),bytes);
console.log(JSON.stringify({status:'passed',productionWrites:0,providerCalls:0,nativeCalls:0,workId:queued[0].id}));
