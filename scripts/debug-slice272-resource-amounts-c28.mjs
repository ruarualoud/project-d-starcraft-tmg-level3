import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterWorkflowReadinessV1,rosterWorkflowResourceChoiceContractV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=root+'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const out=await fs.mkdtemp(root+'build/slice272-resource-amounts-c28-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const state=JSON.parse(await fs.readFile(source+'/workflow.json','utf8'));
  const get=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
  const draft=await get(state.draftRef),verdict=await get(draft.builderVerdictRef);
  const raw=structuredClone(verdict),facts=assessRosterWorkflowReadinessV1({draft,verdict,state}).mechanicalFacts.resourceAllocation;
  const failed=JSON.parse(await fs.readFile(root+'build/slice272-resource-review-c26-Gvt0fO/workflow/artifacts/b81f7453739f041093fa17e180088396a99c081776b56b9ec97e4121f0ab79bd.json','utf8'));
  assert(failed.value.checks[0].publicReason.includes('150/2000'));
  assert.deepEqual(facts.vespene.amounts,{unit:'vespene_gas',limit:200,spent:150,unspent:50},
    'Real Native 2000/10 was misquoted as 2000; scalar display is missing');
  assert.deepEqual(facts.vespene.limit,{numerator:2000,denominator:10});
  assert.deepEqual(facts.vespene.unspent,{numerator:500,denominator:10});
  const legacy=structuredClone(facts);delete legacy.vespene.amounts;legacy.version=2;
  const contract=rosterWorkflowResourceChoiceContractV1({role:'roster_workflow_final_review',inputs:{
    review:{value:{domainId:'component_choices'}},mechanics:{value:{resourceAllocation:legacy}}}});
  assert.deepEqual(contract.resourceFacts.vespene.amounts,facts.vespene.amounts);
  assert.deepEqual(verdict,raw);
  report.status='passed';report.checks=['B actual Native fraction projects 200 / 150 / 50 without rounding or changing source',
    'Saved v2 assignments use identical scalar projection before a fresh request'];
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
