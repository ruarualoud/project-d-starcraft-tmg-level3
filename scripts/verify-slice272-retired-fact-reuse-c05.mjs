// Specific follow-up: the workflow marks Plan-bound work superseded on a Plan
// revision. That status alone must not erase an unchanged Native observation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {findCompletedRosterQueryObservationV1} from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const saved=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c05-query-reuse-iIKrqJ/result.json'),'utf8'));
const descriptor=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c04-native-product-64HI22/01-source.json'),'utf8')).descriptor;
const first=saved.first,scope={source:descriptor.sourceStateHash,army:'same-army',map:'same-map',rules:descriptor.rulesRuntimeHash,plan:'revised-plan'};
const work={id:'saved-fact',role:'roster_workflow_tool',status:'superseded',resultRef:'retained-original',
  bindings:{...scope,plan:'old-plan'},inputs:{request:{value:{operation:'bounded_arrival_control'}}}};
const state={scope,work:[work]};
const store={load:async()=>structuredClone(state),get:async ref=>{assert.equal(ref,'retained-original');return structuredClone(first);}};
const input={store,descriptor,scope,operation:'bounded_arrival_control',contextRef:null,args:first.value.request};
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c05-retired-fact-'));
const report={status:'running',providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const reused=await findCompletedRosterQueryObservationV1(input);
  assert.ok(reused,'Plan-retired work must retain its same-physical-state observation');
  assert.deepEqual(reused.receipt,first.value.receipt);
  assert.equal(reused.originalWorkId,'saved-fact');
  assert.equal(await findCompletedRosterQueryObservationV1({...input,scope:{...scope,army:'changed-army'}}),null);
  state.work[0].status='needs_repair';
  assert.equal(await findCompletedRosterQueryObservationV1(input),null,'failed work is not rehabilitated');
  report.status='passed';report.reused=reused;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,error:report.error}));
