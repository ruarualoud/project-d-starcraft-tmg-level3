// Actual paid v5 redesign choice with one redundant legacy empty field.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const request=await read('98fd1e9755827e22a5750fa58c7843518378efa0975d264f27834a8f73422388');
const reply=await read('9da8dbf14f848a7c4d7c4a51545477040bb87432f9296819ea524b0c904340cf'),before=JSON.stringify(reply);
const out=await fs.mkdtemp(path.join(root,'build/slice272-operation-noop-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const result=projectRosterStrategyRepairOutputV1({request,output:reply.output});
  assert.deepEqual(result.errors,[],'a redundant empty legacy field rejects an otherwise explicit redesign operation');
  assert.ok(result.projection.some(p=>p.rule==='comparison_legacy_noop_projection_v1'&&p.from==='/strategicChanges'));
  const decision=result.output.decisions[0];
  assert.deepEqual(decision.comparisonDesignRequest,reply.output.operation.request);
  assert.equal(decision.mutation,null);assert.deepEqual(decision.strategicChanges,[]);
  assert.equal(decision.publicReason,reply.output.publicReason);
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract:request.promptNodes.find(n=>n.kind==='comparison_redesign_contract'),decision}),[]);
  for(const change of [{strategicChanges:['nonempty proposed edit']},{mutation:{plan:'unexpected edit'}},
    {unknownField:[]},{comparisonDesignRequest:null}])
    assert.ok(projectRosterStrategyRepairOutputV1({request,output:{...reply.output,...change}}).errors.length);
  const work=state.work.findLast(w=>w.status==='needs_repair'&&w.role==='roster_workflow_strategy_decision');
  const grant=projectRosterWorkflowSavedSchemaRevalidationV1({work,request,reply});
  assert.equal(grant?.repairKind,'comparison_legacy_noop_projection');assert.equal(grant.providerReplayed,false);
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({work:{...work,operationState:{...work.operationState,pending:{requestRef:'inflight'}}},request,reply}),null);
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({work,request,reply:{...reply,output:{...reply.output,strategicChanges:['nonempty']}}}),null);
  assert.equal(JSON.stringify(reply),before);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual paid choice projects losslessly; only known empty downstream no-ops may be redundant',
    'nonempty, unknown or conflicting fields stay errors; raw reply/Plan/questions unchanged',
    'normal saved-reply revalidation only, no extra Provider/native call or factual approval');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
