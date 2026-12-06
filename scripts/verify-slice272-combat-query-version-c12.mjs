// Concrete regression: B's pre-effective-HP probability can be reused after
// fixing Native HP because receipt reuse did not version combat calculations.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {findCompletedRosterQueryObservationV1,isReusableRosterQueryReceiptV1} from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
import * as laboratory from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const resultRef='76eca150cf714c73f62efc91e79b0ee41c2a2411c7abc36b7e61abac0c36556e';
const result=JSON.parse(await fs.readFile(dir+'/artifacts/'+resultRef+'.json','utf8'));
const work=state.work.find(w=>w.resultRef===resultRef);assert(work);
const receipt=result.value.receipt;
const descriptor={version:receipt.laboratoryVersion,sourceStateHash:receipt.sourceStateHash,
  rulesRuntimeHash:receipt.rulesRuntimeHash,builderBundleHash:receipt.builderBundleHash};
let body=structuredClone(result);
const store={load:async()=>({...state,work:[work]}),get:async ref=>{assert.equal(ref,resultRef);return structuredClone(body);}};
const input={operation:'probability',store,descriptor,args:result.value.request,contextRef:result.value.contextRef,scope:state.scope};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,sourceResultRef:resultRef};
try{
  assert.equal(await findCompletedRosterQueryObservationV1(input),null,'Old incorrect combat observation must not satisfy a repaired calculation');
  assert(laboratory.PREGAME_COMBAT_QUERY_IMPLEMENTATION_VERSION);
  body.value.receipt.queryImplementationVersion=laboratory.PREGAME_COMBAT_QUERY_IMPLEMENTATION_VERSION;
  assert.equal((await findCompletedRosterQueryObservationV1(input)).originalResultRef,resultRef,'Injected current-version receipt exercises reuse, not a new Native result');
  body.value.receipt.queryImplementationVersion='different-calculation';
  assert.equal(await findCompletedRosterQueryObservationV1(input),null);
  assert.equal(isReusableRosterQueryReceiptV1('threat_exchange',{resultStatus:'ok'}),false);
  assert.equal(isReusableRosterQueryReceiptV1('threat_exchange',{resultStatus:'ok',queryImplementationVersion:laboratory.PREGAME_COMBAT_QUERY_IMPLEMENTATION_VERSION}),true);
  assert.equal(isReusableRosterQueryReceiptV1('spatial',{resultStatus:'ok'}),true,'Unchanged geometry cache remains usable');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-combat-query-version-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
