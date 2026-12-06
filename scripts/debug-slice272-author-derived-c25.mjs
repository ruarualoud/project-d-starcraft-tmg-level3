// Reproduce D's compact-command rejection of fields already handled by the
// ordinary author -> Native draft projection. No Provider / Native / run writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {projectRosterWorkflowDraftArgumentsV1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.argv[2],original=await fs.readFile(root+'/workflow.json','utf8'),state=JSON.parse(original);
const work=state.work.find(w=>w.status==='needs_repair');
const read=async ref=>JSON.parse(await fs.readFile(root+'/artifacts/'+ref+'.json','utf8'));
const call=work.operationState.calls.at(-1),request=await read(call.requestRef),reply=await read(call.replyRef);
const raw=JSON.stringify(reply),checks=[],failures=[];
async function check(name,fn){try{await fn();checks.push(name);}catch(e){failures.push({name,error:e.message});}}
await check('real compact mutation matches ordinary author projection; source and strategic edits stay exact',()=>{
  const mapped=projectRosterAuthorCommandV1({request,output:reply.output});
  assert.deepEqual(mapped.errors,[]);
  const ordinary=projectRosterWorkflowDraftArgumentsV1(reply.output.decision.mutation);
  assert.deepEqual(mapped.output.decisions[0].mutation,ordinary.mutation);
  assert.deepEqual(mapped.output.decisions[0].strategicChanges,reply.output.decision.strategicChanges);
  const records=mapped.projection.filter(p=>p.rule==='author_command_host_derived_field_v1');
  assert.equal(records.length,2);
  assert.deepEqual(records.map(p=>p.original),ordinary.ignored.map(p=>p.value));
  assert.ok(records.every(p=>p.nativeAuditStillRequired===true));
  assert.equal(JSON.stringify(reply),raw);
});
await check('unknown writable field still rejects; no mutation scope broadening',()=>{
  const bad=structuredClone(reply.output);bad.decision.mutation.plan.lossResourceBudget.newVictoryBonus=10;
  const mapped=projectRosterAuthorCommandV1({request,output:bad});
  assert.equal(mapped.errors[0].code,'author_command_schema');
  assert.ok(mapped.errors[0].issues.some(i=>i.path.endsWith('.newVictoryBonus')));
});
await check('only the exact current derived-field failure qualifies for paid-reply revalidation',()=>{
  const plan=projectRosterWorkflowSavedSchemaRevalidationV1({state,work,request,reply});
  assert.equal(plan?.repairKind,'author_command_host_derived_fields');
  assert.equal(plan.providerReplayed,false);assert.equal(plan.finalApprovalGranted,false);
  const changed=structuredClone(work);changed.operationState.correction.errors=[{code:'unrelated'}];
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state,work:changed,request,reply}),null);
  const stale=structuredClone(state);stale.scope.army='changed';
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:stale,work,request,reply}),null);
});
assert.equal(await fs.readFile(root+'/workflow.json','utf8'),original);
const out=await fs.mkdtemp(path.resolve('build/slice272-author-derived-c25-'));
const report={passed:!failures.length,checks,failures,providerCalls:0,nativeCalls:0,productionWrites:0,
  sources:{request:call.requestRef,reply:call.replyRef},
  boundary:'Same real mutation projection and recovery eligibility only; candidate legality/strategy still requires Native and role review.'};
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
if(failures.length)process.exitCode=1;
