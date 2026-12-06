// Reproduce B's completed numeric correction stranded behind invalidated
// factual owners. Use its real saved graph, but an in-memory product store.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowFrontierReturnsV1} from '../packages/roster-strategist/roster-workflow-frontier-return-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),copy=structuredClone;
let durable=copy(original);const memory=new Map();
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(durable),get,put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;},save:async value=>{durable=copy(value);}};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
const remainingOnly=process.argv.includes('--remaining-only');
try{
  const author=[...original.work].reverse().find(w=>w.calculationScopeRecoveryOf&&w.status==='evidence_ready');
  assert(author,'The actual corrected author must have returned');
  const jobs=await createRosterWorkflowFrontierReturnsV1({state:original,readArtifact:get});
  const job=jobs.find(w=>w.completedStrategicDecisionId===author.id);
  assert(job,'Completed local numeric correction must return to its fact owner, not leave NO_READY_WORK');
  if(!remainingOnly){
  assert.equal(job.experimentGoalId,author.investigationFrontierOf);
  assert.equal(job.inputs.scopedStrategyReturn.value.factsApproved,false);
  assert.equal(job.inputs.scopedStrategyReturn.value.parentReviewStillRequired,true);
  const invalid=new Set(original.evidence.filter(e=>e.calculationInvalidation).map(e=>e.id));
  for(const input of Object.values(job.inputs))if(input.source==='evidence'&&invalid.has(input.id))
    assert.equal(input.scopeUsage,'historical_reference','Obsolete numerical evidence must not be restored as a fact');
  const facts=Object.entries(job.inputs).filter(([key])=>/^returnedQuestionFact\d+$/.test(key)).map(([,v])=>v);
  assert.equal(facts.length,2,'Both corrected actual Native results must reach the fact owner');
  assert(facts.every(input=>!invalid.has(input.id)));
  }
  const core=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No model or Native execution')});
  await core.dispatch({type:'enqueue',work:[job]});
  const after=await core.inspect();
  if(!remainingOnly){
  assert.equal(after.work.find(w=>w.id===job.id).status,'ready','The same product validator must accept the returned job');
  assert.equal(after.draftRef,original.draftRef);
  assert.deepEqual(after.work.find(w=>w.id===author.id).operationState,author.operationState);
  report.checks.push('actual local return and product enqueue; two current facts; no obsolete fact/Plan approval');
  }
  // inspect() adds presentation fields. Compare the durable checkpoint, not
  // its read view; enqueue is setup here, not a repeat of the passed assertions.
  for(const row of original.evidence.filter(e=>e.calculationInvalidation))
    assert.deepEqual(durable.evidence.find(e=>e.id===row.id),row);
  report.checks.push('persisted obsolete evidence unchanged');
  const wrong=copy(original);wrong.work.find(w=>w.id===author.investigationOwnerId).bindings.plan='different-plan';
  assert(!(await createRosterWorkflowFrontierReturnsV1({state:wrong,readArtifact:get})).some(w=>w.completedStrategicDecisionId===author.id));
  report.checks.push('different Plan scope does not qualify as historical control');
  const pending=copy(original),reply=copy(await get(author.resultRef));
  reply.value.decisions[0].dataQuestions[0].classification='necessary_fact';
  const changedRef=await store.put(reply);pending.work.find(w=>w.id===author.id).resultRef=changedRef;
  assert(!(await createRosterWorkflowFrontierReturnsV1({state:pending,readArtifact:get})).some(w=>w.completedStrategicDecisionId===author.id));
  report.checks.push('an unresolved assigned question is not a completed local return');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-calculation-control-return-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
