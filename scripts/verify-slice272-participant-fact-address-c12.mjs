// Real B paid reply: producer-owned participant binding is outside /receipt,
// while the old claim schema incorrectly directed every laboratory fact there.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {verifyRosterNativeFactsV1,projectRosterParticipantBindingRevalidationV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),s=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.get(ref)??JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=s.work.find(w=>w.id.endsWith('frontier-return:e75f0fada16402b4'));
const reply=await get(work.operationState.correction.originalReplyRef);
const request=await get(work.operationState.calls.find(c=>c.replyRef===work.operationState.correction.originalReplyRef).requestRef);
const projected=projectRosterExperimentOperationCommandV1({request,output:reply.output});
assert.deepEqual(projected.errors,[]);const conclusion=projected.output.conclusion;assert(conclusion?.nativeFacts?.length);
const directory=s.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings).every(([k,v])=>s.scope[k]===v)?'current':'stale'}));
const options={lookup:n=>directory[n-1],lookupById:id=>directory.find(e=>e.id===id),readArtifact:get,isRead:()=>true,currentScope:s.scope};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const verified=await verifyRosterNativeFactsV1({...options,conclusion});
  assert.deepEqual(verified.errors,[],'The actual paid claim must resolve through the typed source contract');
  const bindings=verified.facts.filter(f=>f.observationKind==='participant_configuration_binding');
  assert.equal(bindings.length,2);
  assert(bindings.every(f=>f.combatResultProduced===false&&f.questionCoverageApproved===false&&f.sourceResolution.sourcePointer==='/participantConfigurationCheck/status'));
  report.checks.push('real full reply: exact two identity bindings, no combat or question approval');
  const recovery=await projectRosterParticipantBindingRevalidationV1({state:s,work,reply,request,readArtifact:get});
  assert.equal(recovery.originalReplyRef,work.operationState.correction.originalReplyRef);
  assert.equal(recovery.providerReplayed,false);assert.equal(recovery.nativeReplayed,false);
  report.checks.push('same typed paid command eligible for one product revalidation, no new model call');
  const source=directory[568],body=await get(source.artifactRef);
  const one=structuredClone(conclusion);one.nativeFacts=one.nativeFacts.filter(f=>f.evidenceNumber===569&&f.pointer.includes('participantConfigurationCheck'));
  one.nativeFacts[0].pointer='/participantConfigurationCheck/status';
  assert.deepEqual((await verifyRosterNativeFactsV1({...options,conclusion:one})).errors,[]);
  report.checks.push('canonical producer path is accepted');
  const ambiguous=structuredClone(body);ambiguous.receipt.participantConfigurationCheck={status:'mismatched'};memory.set(source.artifactRef,ambiguous);
  const old=structuredClone(one);old.nativeFacts[0].pointer='/receipt/participantConfigurationCheck/status';
  assert((await verifyRosterNativeFactsV1({...options,conclusion:old})).errors.length);
  memory.clear();const wrong=structuredClone(one);wrong.nativeFacts[0].expectedValueJson='"unmatched"';
  assert((await verifyRosterNativeFactsV1({...options,conclusion:wrong})).errors.some(e=>e.code==='native_fact_value_mismatch'));
  assert((await verifyRosterNativeFactsV1({...options,isRead:()=>false,conclusion:one})).errors.some(e=>e.code==='evidence_not_read'));
  report.checks.push('ambiguous placement, wrong asserted value and unread source rejected');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-participant-fact-address-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
