// Concrete product failure: official saved /summary object was rejected even
// though it is a computed Builder field and object observations are supported.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c11-builder-roots-'));
const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
const audit=prepared.joint.verdict;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
async function verify(pointer,value,{body=audit,validity='current',read=true}={}){
  const entry={number:1,id:'saved-exact-builder-audit',artifactRef:'explicit-fixture-source',kind:'tool_receipt',validity};
  return verifyRosterNativeFactsV1({conclusion:{status:'answered',evidenceNumbers:[1],nativeFacts:[{
    evidenceNumber:1,pointer,expectedValueJson:JSON.stringify(value),purpose:'C11 saved audit object observation'}]},required:true,
    lookup:n=>n===1?entry:null,lookupById:id=>id===entry.id?entry:null,
    readArtifact:async ref=>{assert.equal(ref,entry.artifactRef);return structuredClone(body);},isRead:()=>read});
}
try{
  for(const pointer of ['/summary','/audit']){
    const value=audit[pointer.slice(1)],r=await verify(pointer,value);
    assert.deepEqual(r.errors,[],pointer+' computed root must be selectable without copying each leaf');
    assert.deepEqual(r.facts[0].observedValue,value);assert.equal(r.facts[0].questionCoverageApproved,false);
    report.checks.push(pointer+' exact saved object accepted without new calculation or semantic approval');
  }
  for(const pointer of ['', '/portId','/rulesAuthority','/summaryExtra']){
    const value=pointer===''?audit:audit[pointer.slice(1)]??'not-present';
    assert.equal((await verify(pointer,value)).errors[0].code,'native_fact_receipt_path_invalid');
  }
  report.checks.push('whole envelope, metadata and lookalike root names remain excluded');
  const wrong=structuredClone(audit.summary);wrong.mineralSpent++;
  assert.equal((await verify('/summary',wrong)).errors[0].code,'native_fact_value_mismatch');
  const unknown=structuredClone(audit);unknown.summary.resultStatus='unknown';
  assert.equal((await verify('/summary',unknown.summary,{body:unknown})).errors[0].code,'native_fact_json_observation_unavailable');
  assert.equal((await verify('/summary',audit.summary,{validity:'stale'})).errors[0].code,'native_fact_source_not_current');
  assert.equal((await verify('/summary',audit.summary,{read:false})).errors[0].code,'evidence_not_read');
  const forged={...structuredClone(audit),clientSuppliedLegalityAccepted:true};
  assert.equal((await verify('/summary',forged.summary,{body:forged})).errors[0].code,'native_fact_receipt_path_invalid');
  report.checks.push('newly admitted roots retain exact equality, unknown, current-source, read and official-port guards');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
