// Reproduce the missing structured time boundary using saved REAL product
// requests/results. Replays only the adapter boundary, never Native or a model.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluatePregameBoundedArrivalControlV1} from '../packages/roster-strategist/pregame-bounded-arrival-control-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const fixture=path.join(root,'build/slice272-convergence-c04-native-product-aqz1qF');
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c04-time-scope-'));
const read=name=>fs.readFile(path.join(fixture,name+'.json'),'utf8').then(JSON.parse);
const context=await read('05e-assault-menu');
const original=(await read('08-product-result')).value.receipt;
const args=(await read('07-product-request')).args;
const {stateRef,...query}=args;
query.base={kind:'branch',branchStateHash:stateRef.stateHash};query.queryId='c04-time-scope-replay';
let index=0;
const report={status:'running',fixture,providerCalls:0,nativeCalls:0,productionWrites:0,
  savedReceiptBoundaryReplay:true,trainingTruth:false};
try{
  const result=await evaluatePregameBoundedArrivalControlV1({query,context,querySpatial:async request=>{
    const saved=original.nativeEvidence[index++];
    assert.equal(request.queryKind,saved.queryKind);
    assert.equal(request.base.branchStateHash,saved.baseStateHash);
    return structuredClone(saved);
  }});
  assert.equal(result.outcome,'witness_found');
  assert.deepEqual(result.timeEvidence,{
    kind:'conditional_current_snapshot_action',parentStateHash:context.baseStateHash,
    round:1,phase:'assault',actionType:'run',
    priorArrivalHistoryProven:false,earliestArrivalProven:false,futureArrivalProven:false,
    phaseSelectionMayBeHypothetical:true,actionApplied:false,
    roundMeaning:'round_of_selected_snapshot_not_first_reachable_round',
  });
  assert.equal(result.candidates[0].conditionalArrivalRound,1);
  assert.equal(index,original.nativeEvidence.length);
  report.status='passed';report.result=result;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,error:report.error}));
