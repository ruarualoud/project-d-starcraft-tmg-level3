import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {encodeExactGeometryVectorsV3 as encode,decodeExactGeometryVectorsV3 as decode,projectExactGeometryVectorsV3 as project,restoreExactGeometryVectorsV3 as restore} from '../packages/online-agent-session/exact-geometry-vectors-v3.mjs';
import {planGeometryVectorPromptRetryV1 as plan} from '../packages/online-agent-session/geometry-vector-prompt-recovery-v1.mjs';
import {compactQueryReceiptForPrompt} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const dir=new URL('../build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch/',import.meta.url);
const fixture=JSON.parse(await fs.readFile(new URL('geometry-vector-projection-fixture.public.json',dir),'utf8'));
const choice=JSON.parse(await fs.readFile(new URL('geometry-prompt-retry-fixture.public.json',dir),'utf8'));
const beforeByHash=new Map(fixture.receipts.map(r=>[r.queryReceiptHash,r]));
const stats=[];
for(const receipt of fixture.receipts){const packed=project(receipt);assert.deepEqual(restore(packed),receipt);assert.deepEqual(project(packed),packed);
 const table=receipt.result.terrain||receipt.result.nodes.terrain,vector=encode(table);assert.equal(vector.recordCount,1804);assert.deepEqual(decode(vector),table);
 const invalid=structuredClone(vector);invalid.groups[0].rowCount++;assert.throws(()=>decode(invalid));
 for(const kind of ['prefix_strings','integer_delta_runs','dictionary']){const bad=structuredClone(vector);const v=bad.groups.flatMap(g=>g.columnVectors).find(v=>v.encoding===kind);if(!v)continue;
 if(kind==='prefix_strings')v.suffixes[0][0]=1000000;else if(kind==='integer_delta_runs')v.deltaRuns[0][0]=Number.MAX_SAFE_INTEGER+1;else v.indices[0]=v.values.length;
 assert.throws(()=>decode(bad));}
 stats.push({query:receipt.queryKind,records:table.recordCount,before:Buffer.byteLength(JSON.stringify(receipt)),after:Buffer.byteLength(JSON.stringify(packed))});
}
const options={retryApproved:true,retryOnlyAttemptKey:choice.attemptKeys.at(-1),authority:choice.authority,projectReceipt:compactQueryReceiptForPrompt,projectReceiptWithoutVectors:r=>beforeByHash.get(r.queryReceiptHash)};
const untouched=JSON.stringify(choice);const admitted=plan(choice,options);assert.ok(admitted);assert.equal(JSON.stringify(choice),untouched);assert.equal(admitted.validationCountersPreserved,true);
assert.equal(plan(choice,{...options,retryApproved:false}),null);assert.equal(plan(choice,{...options,retryOnlyAttemptKey:'wrong'}),null);
for(const mutate of [c=>c.authority.stateRevision++,c=>c.geometryVectorPromptRetry={},c=>c.stage='action',c=>c.attempts[c.attemptKeys.at(-1)].providerHttpStatus=401,c=>c.attempts[c.attemptKeys.at(-1)].providerHttpStatus=429,c=>c.attempts[c.attemptKeys.at(-2)].status='provider_call_may_have_started',c=>c.mapQueryPromptRetry.authorization='missing',c=>c.shadeParameterExhaustionReplan.authority.stateHash='stale']){const changed=structuredClone(choice);mutate(changed);assert.equal(plan(changed,options),null);}
assert.equal(plan(choice,{...options,projectReceipt:r=>r}),null);
console.log(JSON.stringify({stage:'geometry_vector_prompt_recovery_passed',actualFrozenReceipts:stats,originalArtifactBytes:fixture.originalArtifactBytes,projectedArtifactBytes:fixture.projectedArtifactBytes,rejections:11,nativeRecordsAndOrderExact:true,providerCalls:0}));
