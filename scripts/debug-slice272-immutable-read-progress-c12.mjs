// Concrete B r2 map-review turn 13: two missing pointers, two already-read
// bodies and two identical catalogue responses were all delivered already.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterReadRequestProgressV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const artifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const work=state.work.find(w=>w.id==='final-review:r2:map_and_arrival');
const call=work.operationState.calls.find(c=>c.turn===13);
const request=await artifact(call.requestRef),reply=await artifact(call.replyRef);
const directory=request.roleCommunication.evidenceNumbers;
const out=await fs.mkdtemp(path.join(root,'build/slice272-immutable-read-progress-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,sourceRequestRef:call.requestRef,sourceReplyRef:call.replyRef,checks:[]};
const project=(reads=reply.output.reads,catalogueQueries=reply.output.catalogueQueries,input=request)=>
  projectRosterReadRequestProgressV1({request:input,reads,catalogueQueries,directory});
try{
  const result=project();
  assert.equal(result.noNewInformation,true,'repeated path_missing and repeated empty catalogue pages must not reopen preparation');
  assert.equal(result.alreadyDelivered.length,2,'missing pointers do not gain body-read rights');
  assert.equal(result.alreadyAnsweredMissing.length,2);
  assert.equal(result.notDelivered.length,0);
  assert.equal(result.alreadyDeliveredCatalogueQueries.length,2);
  assert.equal(result.notDeliveredCatalogueQueries.length,0);
  assert.equal(result.acceptanceGranted,false);
  const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
  for(const read of result.alreadyAnsweredMissing)assert.ok(rows.some(r=>r.evidenceNumber===read.evidenceNumber&&r.pointer===read.pointer&&r.status==='path_missing'));
  assert.equal(project([{evidenceNumber:42,pointer:'/rule/not_yet_requested'}],[]).noNewInformation,false);
  assert.equal(project([],reply.output.catalogueQueries).noNewInformation,true,'catalogue-only repeats also close');
  assert.equal(project([],[{...reply.output.catalogueQueries[0],offset:20}]).noNewInformation,false,'new pages remain available');
  assert.equal(project([],[{...reply.output.catalogueQueries[0],kind:'tool_receipt'}]).noNewInformation,false,'different kinds remain available');
  assert.equal(project([],[{...reply.output.catalogueQueries[0],query:'new query'}]).noNewInformation,false);
  assert.equal(project([],[]).noNewInformation,false,'finish is not a read loop');
  const withheld=structuredClone(request);
  withheld.promptNodes=withheld.promptNodes.filter(n=>n.kind!=='exact_read_results');
  assert.equal(project(reply.output.reads,[],withheld).noNewInformation,false,'fetched/old data is not proof of delivery in this request');
  const transient=structuredClone(withheld);
  transient.promptNodes.push({kind:'exact_read_results',results:[{evidenceId:directory.find(e=>e.number===42).id,evidenceNumber:42,pointer:'/transient',status:'unavailable'}]});
  assert.equal(project([{evidenceNumber:42,pointer:'/transient'}],[],transient).noNewInformation,false,'transient failure is not immutable absence');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual turn 13 closes preparation without granting missing bodies read status',
    'new pointers/pages/kinds/queries and unshown/transient responses stay eligible',
    'same current request only; no model/Native call, stored-reply rewrite or Plan approval');
  report.progress=result;report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
