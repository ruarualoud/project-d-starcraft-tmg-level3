// Concrete duplicate from C04: two Native formation IDs describe exactly the
// same action. Replay retained replies at the boundary; no Native/model calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluatePregameBoundedArrivalControlV1} from '../packages/roster-strategist/pregame-bounded-arrival-control-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const fixture=path.join(root,'build/slice272-convergence-c04-native-product-64HI22');
const read=name=>fs.readFile(path.join(fixture,name+'.json'),'utf8').then(JSON.parse);
const original=(await read('08-product-result')).value.receipt;
const context=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c04-native-product-AEkAPT/05-first-actor-menu.json'),'utf8'));
const {stateRef,...args}=(await read('07-product-request')).args;
const query={...args,queryId:'c05-duplicate',base:{kind:'branch',branchStateHash:stateRef.stateHash}};
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c05-dedup-'));
const report={status:'running',providerCalls:0,nativeCalls:0,productionWrites:0,savedReceiptBoundaryReplay:true};
try{
  let calls=0;
  const result=await evaluatePregameBoundedArrivalControlV1({query,context,querySpatial:async request=>{
    calls++;
    return structuredClone(original.nativeEvidence[request.queryKind==='space.solve_formation'?0:1]);
  }});
  assert.equal(calls,2,'one formation + one control, not two controls of the same exact action');
  assert.equal(result.candidates.length,2,'keep both original formation choice IDs');
  assert.deepEqual(result.candidates.map(c=>c.controlEvidenceIndex),[1,1]);
  assert.deepEqual(result.candidates.map(c=>c.controlObservationReused),[false,true]);
  assert.equal(result.distinctActionCount,1);
  assert.equal(result.outcome,'search_incomplete');
  assert.equal(result.provesNoRoute,false);
  assert.deepEqual(result.candidates.map(c=>c.nativeMarkerResult),original.candidates.map(c=>c.nativeMarkerResult));
  report.status='passed';report.result=result;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,error:report.error}));
