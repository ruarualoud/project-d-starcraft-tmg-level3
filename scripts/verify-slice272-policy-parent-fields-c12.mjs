// Actual164 nested existing parent fields inside comparisonDesignRequest /
// decisionPolicy. Reuse the paid reply through the real schema recovery seam.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const work=state.work.find(w=>w.id.endsWith(':purpose:v20:decision-policy:decision'));
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const call=work.operationState.calls.at(-1),request=await read(call.requestRef),reply=await read(call.replyRef);
const out=await fs.mkdtemp(root+'/build/slice272-policy-parent-fields-c12-');
const report={replyRef:call.replyRef,providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply,request});
  assert.ok(recovery,'Actual164 must have deterministic schema-owned recovery without another model request');
  assert.equal(recovery.originalReplyRef,call.replyRef);assert.equal(recovery.providerReplayed,false);
  assert.equal(recovery.finalApprovalGranted,false);
  assert.equal(recovery.fieldOwnershipProjection.length,5);
  assert.ok(recovery.fieldOwnershipProjection.every(p=>p.valuePreserved&&p.semanticApprovalGranted===false));
  const occupied=structuredClone(reply);occupied.output.decisions[0].mutation={contradictory:'not overwritten'};
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply:occupied,request}),null);
  const unique=structuredClone(reply);unique.output.decisions[0].comparisonDesignRequest.decisionPolicy.unknownInstruction='do not erase';
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply:unique,request}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.recovery=recovery;
  report.limits='Structure only; policy value, facts and citations still require normal validation/review.';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
