// Exact D r23 defect. Isolated saved-reply Product Run, no paid/Native calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-command-ownership-e12-'));
const get=ref=>fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const requestRef='091748fffd1515d05c887303bd2a0fb6d3f4bfab70fea5b637ad9b131b9441be';
const replyRef='14b048957ccb7756fba2eebd8652a16f85fbe288ff32e1b7dbede6e907e3a139';
const [request,reply,bytes]=await Promise.all([get(requestRef),get(replyRef),fs.readFile(path.join(source,'workflow.json'))]);
const original=JSON.parse(bytes),copy=structuredClone;
const report={status:'running',requestRef,replyRef,checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  scope:'真实保存回复的隔离工程重验；不是新生成或策略验收'};
try{
  const actual=projectRosterAuthorCommandV1({request,output:reply.output});
  report.actualErrors=actual.errors;
  assert.deepEqual(actual.errors.map(e=>({code:e.code,issues:e.issues})),[{code:'author_command_schema',issues:[{
    path:'$.decision.nextInvestigation.candidateQuery',code:'required_field_missing',required:true}]}],
    'one-hop field placement must not obscure the genuinely missing query selector');
  report.checks.push('原11条形状错误收敛到1条真实缺失；未补字段');
  const injected=copy(reply.output);
  injected.decision.nextInvestigation.candidateQuery=null; // Explicit test injection, NEVER written to D.
  const mapped=projectRosterAuthorCommandV1({request,output:injected});
  assert.deepEqual(mapped.errors,[]);
  assert.equal(mapped.projection.filter(p=>p.rule==='schema_owned_parent_field_relocation_v1').length,5);
  for(const key of ['workflowBlocker','comparisonDesignRequest','comparisonClosureRequest','strategicChanges','mutation'])
    assert.deepEqual(mapped.output.decisions[0][key],reply.output.decision.nextInvestigation[key]);
  for(const key of ['questionNumbers','proofContract','expectedNewObservation','stopWhen'])
    assert.deepEqual(mapped.output.decisions[0].nextInvestigation[key],reply.output.decision.nextInvestigation[key]);
  const conflict=copy(injected);conflict.decision.mutation={conflict:'must not overwrite'};
  assert(projectRosterAuthorCommandV1({request,output:conflict}).errors.length);
  const missing=copy(injected);delete missing.decision.nextInvestigation.proofContract;
  assert(projectRosterAuthorCommandV1({request,output:missing}).errors.length);
  assert.deepEqual(await get(replyRef),reply);
  report.checks.push('显式测试补参数后其余值不变；冲突/缺证明仍拒绝；原付费回复保留');

  // Focus scheduling on the failed author only; source catalogue and actual
  // draft remain intact. This is NOT restoration of D's native experiment tree.
  let state={...copy(original),work:[copy(original.work.find(w=>w.id==='product:after-teach:r23:subject-v1'))],events:[]};
  const artifacts=new Map();
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory)?.inputs.tools.value.laboratory;
  assert(descriptor,'saved real laboratory descriptor required');
  let stop=false;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e12-saved-reply-only',shouldStopReadQuery:()=>stop,
    laboratory:{labDescriptor:()=>copy(descriptor)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native audit');}},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No paid or injected Provider needed');}},
    createDraftContext(){assert.fail('No draft mutation');}});
  let run=await make();
  await run.revalidateRoleReply({workId:state.work[0].id,reason:'E12 isolated exact paid reply field-ownership validation; no production recovery'});
  await run.advance({concurrency:1});
  const failed=state.work.find(w=>w.id==='product:after-teach:r23:subject-v1');
  assert.equal(failed.status,'needs_repair');
  assert.deepEqual(failed.operationState.correction.errors,actual.errors);
  assert.equal(failed.operationState.calls.length,original.work.at(-1).operationState.calls.length);
  assert.equal(failed.operationState.correction.originalReplyRef,replyRef);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,23);
  assert.equal(state.acceptanceGranted,false);
  assert(!state.work.some(w=>w.role==='roster_workflow_experiment_planner'));
  report.checks.push('同产品Run保存回复重验→真实缺参停点；不派调查、不改表/Plan、不清旧失败');
  stop=true;run=await make();
  const cold=await run.inspect();
  assert.equal(cold.work.find(w=>w.id===failed.id).operationState.correction.originalReplyRef,replyRef);
  assert.equal(cold.draftRef,original.draftRef);
  report.checks.push('冷重建仍持有同一失败/原稿；无Provider/Native重放');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),bytes,'original production state must stay byte-identical');
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
