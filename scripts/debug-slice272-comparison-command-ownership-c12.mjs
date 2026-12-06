// Concrete paid B reply: the selected redesign command bypassed schema ownership
// projection, then exhausted three correction turns on the same wire shape.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const request=await read('ae4dde6b52b40a5bd19902908a5aa13654bceda66ea8ae7e6f51adea69135a81');
const reply=await read('8ad369758fdf646f6765ce5225b86eb7ed49ef07ba66f55fd07e24dea1b2071b');
const raw=JSON.stringify(reply),work=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:question:decision');
const out=await fs.mkdtemp(path.join(root,'build/slice272-comparison-command-ownership-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const project=output=>projectRosterStrategyRepairOutputV1({request,output});
  const result=project(reply.output);
  assert.deepEqual(result.errors,[],'typed redesign bypasses existing ownership projection and repeats format correction');
  const expected=structuredClone(reply.output.operation.request);
  expected.evidenceNumbers=expected.decisionPolicy.evidenceNumbers;delete expected.decisionPolicy.evidenceNumbers;
  const decision=result.output.decisions[0];
  assert.deepEqual(decision.comparisonDesignRequest,expected);
  assert.equal(decision.publicReason,reply.output.publicReason);
  assert.equal(decision.mutation,null);assert.deepEqual(decision.strategicChanges,[]);
  assert.ok(result.projection.some(p=>p.rule==='schema_owned_parent_field_relocation_v1'
    &&p.from==='/operation/request/decisionPolicy/evidenceNumbers'&&p.to==='/operation/request/evidenceNumbers'
    &&p.semanticApprovalGranted===false));
  assert.ok(result.projection.some(p=>p.rule==='comparison_legacy_noop_projection_v1'&&p.from==='/operation/strategicChanges'));
  for(const change of [o=>{o.operation.request.evidenceNumbers=[999];},
    o=>{o.operation.strategicChanges=['meaningful edit'];},o=>{o.operation.unknownField=[];},
    o=>{o.operation.kind='unknown';},o=>{delete o.operation.kind;}]){
    const output=structuredClone(reply.output);change(output);assert.ok(project(output).errors.length);
  }
  const ambiguous=structuredClone(request);
  const alternatives=ambiguous.responseFormat.schema.properties.operation.anyOf[0].anyOf;
  alternatives.push(structuredClone(alternatives.find(s=>s.properties.kind.enum.includes('redesign'))));
  assert.throws(()=>projectRosterStrategyRepairOutputV1({request:ambiguous,output:reply.output}),
    /uniquely kind-tagged object variants/,'an ambiguous schema is rejected before any command can execute');
  const grant=projectRosterWorkflowSavedSchemaRevalidationV1({work,request,reply});
  assert.ok(grant);assert.equal(grant.providerReplayed,false);assert.equal(grant.nativeReplayed,false);
  assert.equal(grant.finalApprovalGranted,false);
  const relocationOnly=structuredClone(reply);delete relocationOnly.output.operation.strategicChanges;
  assert.ok(projectRosterWorkflowSavedSchemaRevalidationV1({work,request,reply:relocationOnly}));
  assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({work:{...work,operationState:{...work.operationState,pending:{requestRef:'inflight'}}},request,reply}),null);
  assert.equal(JSON.stringify(reply),raw);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual saved paid redesign projects without changing choice, policy, citations or reasons',
    'only uniquely model-selected branch is traversed; conflicts, nonempty edits, unknown fields and ambiguous branches remain invalid',
    'one-hop ownership and exact redundant no-op are traceable; no semantic approval or fabricated source',
    'existing saved-reply recovery works without replaying Provider/native operations; pending requests cannot recover; production unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
