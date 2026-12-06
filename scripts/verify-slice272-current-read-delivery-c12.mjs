// Reproduce the saved C12 A request: exact bodies are present, while its last
// fetch receipt still labels them notDelivered. No Provider/Native/production.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {finalizeRosterRoleRequestV1} from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {projectRosterReadRequestProgressV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0/artifacts/91db6954358d3905d89d3657bf66561f5132cae6fa5445ef8fafb32367438648.json');
const out=await fs.mkdtemp(path.join(root,'build/slice272-current-read-delivery-c12-'));
const originalBytes=await fs.readFile(source,'utf8'),original=JSON.parse(originalBytes);
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const directory=original.roleCommunication.evidenceNumbers;
const finalize=q=>finalizeRosterRoleRequestV1(q,{assignment,directory,handles:{entries:[]}});
const reads=q=>q.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
const progress=q=>q.promptNodes.find(n=>n.kind==='immutable_read_progress');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const q=finalize(original),p=progress(q);
  assert.equal(p.scope,'current_request','Delivery status must describe THIS request, not the prior request');
  assert.deepEqual(p.notDelivered,[]);
  assert.deepEqual(p.alreadyDelivered.map(r=>r.evidenceNumber).sort((a,b)=>a-b),[4,5,63,117,131,132,135]);
  assert.equal(p.previousRequest.contextHash,progress(original).deliveryContextHash);
  assert.equal(p.previousRequest.replyRef,progress(original).originalReplyRef);
  assert.equal(p.acceptanceGranted,false);
  assert.deepEqual(reads(q),reads(original));
  assert.deepEqual(q.responseFormat,original.responseFormat);
  assert.deepEqual(finalize(q),q,'Projection must be idempotent');
  report.checks.push('real A exact bodies/source numbers unchanged; all seven delivered now, prior request explicitly separate');
  // Partial/missing/unknown injection at the same final assembly seam. A
  // missing body must NOT be turned into a read or a zero/true rules result.
  const partial=structuredClone(original);
  partial.promptNodes=partial.promptNodes.map(n=>n.kind!=='exact_read_results'?n:{kind:n.kind,results:reads(original).filter(r=>r.evidenceNumber!==117&&r.evidenceNumber!==63).concat([
    {evidenceNumber:117,evidenceId:directory.find(e=>e.number===117).id,pointer:'/only',status:'read',value:null},
    {evidenceNumber:63,evidenceId:directory.find(e=>e.number===63).id,pointer:'',status:'missing'}
  ])});
  const limited=finalize(partial),lp=progress(limited);
  assert.deepEqual(lp.notDelivered.map(r=>r.evidenceNumber).sort((a,b)=>a-b),[63,117]);
  assert.deepEqual(reads(limited),reads(partial));
  const repeated=[{evidenceNumber:5,pointer:''}];
  assert.equal(projectRosterReadRequestProgressV1({request:q,reads:repeated,directory}).noNewInformation,true);
  assert.equal(projectRosterReadRequestProgressV1({request:limited,reads:[{evidenceNumber:117,pointer:''}],directory}).noNewInformation,false);
  assert.equal(await fs.readFile(source,'utf8'),originalBytes);
  report.checks.push('partial parent/missing body remain unavailable; null preserved; repeated delivered read still stops; source unchanged');
  await fs.writeFile(path.join(out,'request-after.json'),JSON.stringify(q,null,2));
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
