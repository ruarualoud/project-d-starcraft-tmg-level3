import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {resolveRosterWorkflowNativeSelectionV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0');
const out=await fs.mkdtemp(path.join(root,'build/slice272-native-query-encoding-c12-'));
const file=path.join(base,'artifacts/255fbd748e63fa178ac523e9650bf3dd55842c89df43b87482dea8217a03d537.json');
const bytes=await fs.readFile(file,'utf8'),body=JSON.parse(bytes);
const source={...body,workId:body.workId??'actual-saved-solve-deploy-formation'};
const args={selection:{kind:'formation',sourceEvidenceNumber:770,index:3}};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const selected=resolveRosterWorkflowNativeSelectionV1(args,source);
  const item=source.value.receipt.queryReceipt.result.formationOptions[3];
  assert.deepEqual(selected.action.parameters,item.canonicalParameters);assert.equal(selected.action.domainId,item.domainId);
  report.checks.push('actual paid selection index3 accepts the original typed query arguments, unchanged canonical action');
  const legacy=structuredClone(source);legacy.value.request.argumentsJson=JSON.stringify(legacy.value.request.arguments);delete legacy.value.request.arguments;
  assert.deepEqual(resolveRosterWorkflowNativeSelectionV1(args,legacy),selected);
  const equivalent=structuredClone(source);equivalent.value.request.argumentsJson=JSON.stringify(equivalent.value.request.arguments);
  assert.deepEqual(resolveRosterWorkflowNativeSelectionV1(args,equivalent),selected);
  const conflict=structuredClone(source);conflict.value.request.argumentsJson=JSON.stringify({domainId:'different'});
  assert.throws(()=>resolveRosterWorkflowNativeSelectionV1(args,conflict),e=>e.code==='ROSTER_WORKFLOW_NATIVE_OPTION_QUERY_CONFLICT');
  for(const mutate of [s=>{delete s.value.request.arguments;},s=>{s.value.request.arguments=[];},
    s=>{s.value.request.arguments.domainId='different';},s=>{s.value.receipt.queryReceipt.result.formationOptions[3].rulesAuthority=false;}]){
    const bad=structuredClone(source);mutate(bad);assert.throws(()=>resolveRosterWorkflowNativeSelectionV1(args,bad));
  }
  assert.equal(await fs.readFile(file,'utf8'),bytes);
  report.checks.push('legacy/equivalent encodings preserve identity; conflicting/missing/invalid queries and noncanonical options reject');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
