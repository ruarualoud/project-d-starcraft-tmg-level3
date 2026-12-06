// Reproduce the actual schema-valid idless coverage patch rejected by mapper.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import{projectRosterReviewRepairOutputV1}from'../packages/roster-strategist/roster-workflow-review-repair-v1.mjs';
import{validateStarcraftTmgProviderJsonSchemaValueV1 as validate}from'../packages/structured-generation/output-contract-registry-v1.mjs';
const root=new URL('../',import.meta.url).pathname,base=root+'build/slice272-joint-handoff-e109-4ago62',out=await fs.mkdtemp(root+'build/slice272-review-patch-identity-e109-');
const state=JSON.parse(await fs.readFile(base+'/checkpoint.json','utf8')),memory=new Map(JSON.parse(await fs.readFile(base+'/artifacts.json','utf8'))),work=state.work.find(w=>w.id==='e109-author:investigation:source-review:v2'),call=work.operationState.calls.at(-1),request=memory.get(call.requestRef),reply=memory.get(call.replyRef),r={checks:[],providerCalls:0,nativeCalls:0};
try{
 assert.equal(validate(request.responseFormat.schema,reply.output).ok,true);
 const saved=structuredClone(reply.output),result=projectRosterReviewRepairOutputV1({request,output:reply.output});
 assert.deepEqual(result.errors,[],'A schema-valid Host-identity coverage patch must map to its named retained check');
 assert.equal(result.output.checks[0].checkId,reply.output.checkPatches[0].checkId);
 for(const [key,value] of Object.entries(reply.output.checkPatches[0].replacement))assert.deepEqual(result.output.checks[0][key],value);
 assert.deepEqual(reply.output,saved);r.checks.push('saved schema-valid idless patch binds only its existing target; judgment fields and original reply unchanged');
 const malformed=structuredClone(reply.output);malformed.checkPatches[0].replacement.checkId='invented';assert.ok(projectRosterReviewRepairOutputV1({request,output:malformed}).errors.length);r.checks.push('model cannot inject a forbidden identity');r.status='passed';
}catch(e){r.status='failed';r.error=e.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(r,null,2));console.log(JSON.stringify({out,...r}));
