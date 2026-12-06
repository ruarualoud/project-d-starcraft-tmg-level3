// Actual195 explicitly cited924 inside its selected command, but the parent
// citation list omitted it. This test does not approve its strategic rationale.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const request=JSON.parse(await fs.readFile(base+'/request-195.json','utf8')).request;
const reply=JSON.parse(await fs.readFile(base+'/reply-195.json','utf8'));
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before);
const work=state.work.find(w=>w.id===request.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId);
const out=await fs.mkdtemp(root+'/build/slice272-control-reference-union-c12-');
const report={status:'running',providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  const raw=JSON.stringify(reply),mapped=projectRosterStrategyRepairOutputV1({request,output:reply.output});
  assert.deepEqual(mapped.errors,[]);
  const decision=mapped.output.decisions[0];
  const errors=rosterComparisonRedesignErrorsV1({contract:request.promptNodes.find(n=>n.kind==='comparison_redesign_contract'),decision});
  report.actual195Errors=errors.map(e=>e.code);
  assert.deepEqual(errors,[],'selected command citations must not require another model retyping of the same number');
  assert.deepEqual(decision.evidenceNumbers,[...reply.output.evidenceNumbers,924]);
  assert.deepEqual(decision.comparisonDesignRequest,reply.output.operation.request);
  assert.equal(JSON.stringify(reply),raw);
  assert.ok(mapped.projection.some(p=>p.rule==='explicit_control_source_union_v1'));
  report.checks.push('actual195 retains all fields and explicitly selected924, without a model call');
  const changed=structuredClone(reply.output);changed.operation.request.evidenceNumbers=[14,16,22,1029,1030];
  const noAddition=projectRosterStrategyRepairOutputV1({request,output:changed});
  assert.deepEqual(noAddition.output.decisions[0].evidenceNumbers,changed.evidenceNumbers);
  assert.ok(!noAddition.projection.some(p=>p.rule==='explicit_control_source_union_v1'));
  report.checks.push('no unselected historical source is added; no read or validity permission is granted');
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply,request});
  assert.equal(recovery?.repairKind,'explicit_control_citation_union');
  assert.equal(recovery.providerReplayed,false);assert.equal(recovery.finalApprovalGranted,false);
  const bad=structuredClone(reply);bad.output.operation.request.tradeoff.rulePremises[3].activationKind='reaction';
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply:bad,request}),null);
  report.checks.push('paid cold revalidation available only when corrected projection passes source assertions; wrong facts still rejected');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
