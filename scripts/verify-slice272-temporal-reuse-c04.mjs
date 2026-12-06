// TG06 integration regression: repeating an immutable temporal observation
// must reuse it, and the proof offer must not promise global earliest arrival.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {isReusableRosterQueryReceiptV1,createRosterQueryObservationFlightsV1} from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
import {rosterInvestigationCapabilityContractV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {SINGLE_UNIT_TEMPORAL_VERSION} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const out=await fs.mkdtemp(path.join(import.meta.dirname,'../build/slice272-c04-temporal-reuse-'));
try{
  const proofOnly=process.argv.includes('--proof-only');
  if(!proofOnly){
  const receipt={schema:'pregame_single_unit_temporal_receipt_v1',version:SINGLE_UNIT_TEMPORAL_VERSION,resultStatus:'ok',outcome:'witness_found',failures:[]};
  assert.equal(isReusableRosterQueryReceiptV1('bounded_unit_temporal',receipt),true,'TG06 observation currently re-executes instead of reusing');
  assert.equal(isReusableRosterQueryReceiptV1('bounded_unit_temporal',{...receipt,version:'0'}),false);
  const miss={...receipt,resultStatus:'unknown',outcome:'bounded_search_no_witness'};
  assert.equal(isReusableRosterQueryReceiptV1('bounded_unit_temporal',miss),true);
  assert.equal(isReusableRosterQueryReceiptV1('bounded_unit_temporal',{...miss,failures:[{reason:'native_control_unknown'}]}),false);
  const input={operation:'bounded_unit_temporal',descriptor:{version:'1',sourceStateHash:'s',rulesRuntimeHash:'r',builderBundleHash:'b'},
    args:{queryId:'1',throughRound:2},scope:{plan:'p'},contextRef:null};
  const flights=createRosterQueryObservationFlightsV1(),owner=flights.join(input);
  assert.equal(owner.owner,true);
  const same=flights.join({...input,args:{...input.args,queryId:'2'},scope:{plan:'other'}});
  assert.equal(same.owner,false);owner.complete({receipt});assert.deepEqual((await same.wait).receipt,receipt);
  const changed=flights.join({...input,args:{...input.args,throughRound:3}});assert.equal(changed.owner,true);changed.complete(null);
  }
  const reuseOnly=process.argv.includes('--reuse-only');
  if(!reuseOnly){
    const capability=rosterInvestigationCapabilityContractV1({schema:'roster_workflow_tools_v1',operations:[{operation:'bounded_unit_temporal'}]});
    assert.ok(capability.offers.some(o=>o.observation==='arrival_round'&&o.proofRequirement==='conditional_witness'&&o.roundKinds.includes('bounded_rounds')));
    assert.equal(capability.offers.some(o=>o.observation==='earliest_arrival'||o.proofRequirement==='proven_bound'),false);
  }
  const report={status:'passed',checks:proofOnly?1:reuseOnly?5:6,priorFiveReuseChecksRun:!proofOnly,proofOfferChecked:!reuseOnly,providerCalls:0,nativeCalls:0};
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report));
  console.log(JSON.stringify({out,...report}));
}catch(error){await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:'failed',message:error.message}));
  console.error(JSON.stringify({out,status:'failed',message:error.message}));process.exitCode=1;}
