// Actual B correction restored new facts but dropped the local assignment,
// incorrectly making unrelated global Plan questions block this local retain.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {rosterStrategyProgressContractV1,rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();let durable=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(durable),get,put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;},save:async v=>{durable=copy(v);}};
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const prior=original.work.find(w=>w.calculationRecoveryOf),source=original.work.find(w=>w.id===prior.calculationRecoveryOf);
  const expected=source.inputs.investigationFrontier.value.unresolvedQuestions;
  const core=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No execution')});
  await core.dispatch({type:'reconcile_calculation_results'});const state=await core.inspect();
  const author=[...state.work].reverse().find(w=>w.calculationRecoveryOf&&w.status!=='superseded');
  const contract=rosterStrategyProgressContractV1(author);
  assert.deepEqual(contract.assignedQuestions,expected,'Local scope was lost during numeric source correction');
  const remaining=prior.operationState.correction.errors[0].questions;
  const decision={disposition:'retain',nextInvestigation:null,mutation:null,workflowBlocker:null,
    dataQuestions:[...expected.map(question=>({question,classification:'answered_fact'})),
      ...remaining.map(question=>({question,classification:'necessary_fact'}))]};
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract,decision}),[],'Unrelated global questions still block the local decision');
  assert.deepEqual(state.work.find(w=>w.id===prior.id).operationState,prior.operationState,'Original calls/correction counters reset');
  assert.equal(state.work.find(w=>w.id===prior.investigationFrontierOf).investigationHandoff.decisionId,author.id);
  assert.equal(state.draftRef,original.draftRef);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.assignedQuestions=expected;report.globalQuestionsRemainPending=remaining;
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-calculation-scope-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
