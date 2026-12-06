// Actual stopped A pure-read command and B copied host citation annotations.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowInertEnvelopeV1,projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const base=(dir,id)=>path.join(root,'build',dir,'workspace/decision-workflows',id);
const a=base('slice272-product-generation-v645-t3ajbN','decision-462f5bda-8a48-4637-b720-e106a6d4edc0');
const b=base('slice272-product-generation-v645-UqljZ4','decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const get=(dir,ref)=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const ab=await fs.readFile(a+'/workflow.json','utf8'),bb=await fs.readFile(b+'/workflow.json','utf8');
const as=JSON.parse(ab),bs=JSON.parse(bb),aw=as.work.findLast(w=>w.status==='needs_repair'),bw=bs.work.findLast(w=>w.status==='needs_repair');
const ac=aw.operationState.calls.at(-1),bc=bw.operationState.calls.at(-1);
const ar=await get(a,ac.requestRef),ap=await get(a,ac.replyRef),br=await get(b,bc.requestRef),bp=await get(b,bc.replyRef);
const before=[JSON.stringify(ap),JSON.stringify(bp)],directory=bs.evidence.map((e,i)=>({...e,number:i+1}));
const out=await fs.mkdtemp(path.join(root,'build/slice272-wire-return-c12-')),report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const projected=projectRosterWorkflowInertEnvelopeV1(bp.output,br.responseFormat.schema,'proposals',directory);
  assert.equal(Object.hasOwn(projected.output.proposals[0],'evidenceRefs'),false,'exact duplicate Host citation annotation blocks design processing');
  assert.deepEqual(projected.output.proposals[0].comparisonPurpose,bp.output.proposals[0].comparisonPurpose);
  assert.deepEqual(projected.output.proposals[0].evidenceNumbers,bp.output.proposals[0].evidenceNumbers);
  assert.ok(projected.projection.some(p=>p.rule==='exact_derived_evidence_refs_annotation_v1'));
  const mismatch=copy(bp.output);mismatch.proposals[0].evidenceRefs[0].artifactRef='not-the-cited-source';
  assert.ok(projectRosterWorkflowInertEnvelopeV1(mismatch,br.responseFormat.schema,'proposals',directory).output.proposals[0].evidenceRefs);
  assert.ok(projectRosterWorkflowInertEnvelopeV1(bp.output,br.responseFormat.schema,'proposals',[]).output.proposals[0].evidenceRefs);
  const unknown=copy(bp.output);unknown.proposals[0].unknownMetadata=['do not silently delete'];
  assert.deepEqual(projectRosterWorkflowInertEnvelopeV1(unknown,br.responseFormat.schema,'proposals',directory).output.proposals[0].unknownMetadata,unknown.proposals[0].unknownMetadata);
  const bg=projectRosterWorkflowSavedSchemaRevalidationV1({work:bw,reply:bp,request:br,directory});
  assert.equal(bg?.repairKind,'exact_derived_evidence_refs_annotation');assert.equal(bg.providerReplayed,false);
  report.checks.push('B exact same-request cited source annotations may be derived, not model-owned; conflicting/unknown/missing-source annotations remain errors and strategy stays unchanged');
  const prepared=projectRosterStrategyRepairOutputV1({request:ar,output:ap.output});
  assert.deepEqual(prepared.errors,[]);assert.equal(prepared.output.action,'read');
  assert.deepEqual(prepared.output.reads,ap.output.reads);assert.deepEqual(prepared.output.workOrders,[]);
  assert.deepEqual(prepared.output.unresolvedQuestions,ap.output.unresolvedQuestions);
  assert.ok(prepared.projection.some(p=>p.rule==='work_order_read_only_payload_v1'));
  assert.ok(projectRosterStrategyRepairOutputV1({request:ar,output:{...ap.output,reads:[]}}).errors.length,'no query must stay an invalid empty patch');
  const noReads=copy(ar);noReads.responseFormat.schema.properties.action.enum=['patch','conclude'];
  assert.ok(projectRosterStrategyRepairOutputV1({request:noReads,output:ap.output}).errors.length,'do not reopen a closed read window');
  const ag=projectRosterWorkflowSavedSchemaRevalidationV1({work:aw,reply:ap,request:ar});
  assert.equal(ag?.repairKind,'work_order_read_only_payload');assert.equal(ag.providerReplayed,false);
  for(const [work,reply,request,dir] of [[aw,ap,ar,[]],[bw,bp,br,directory]])
    assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({work:{...work,operationState:{...work.operationState,pending:{requestRef:'inflight'}}},reply,request,directory:dir}),null);
  report.checks.push('A explicit pure source query routes without inventing edits/reads; empty command and closed window stay rejected; saved replies use one normal revalidation');
  assert.deepEqual([JSON.stringify(ap),JSON.stringify(bp)],before);
  assert.equal(await fs.readFile(a+'/workflow.json','utf8'),ab);assert.equal(await fs.readFile(b+'/workflow.json','utf8'),bb);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
