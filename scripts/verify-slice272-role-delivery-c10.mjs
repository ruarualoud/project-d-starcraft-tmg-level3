// C10 concrete defect: shared request assembly left 201 read children with
// duplicated source metadata; local review repair never got the scoped context
// projection used by authors. Real old request/reply are immutable fixtures.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {finalizeRosterRoleRequestV1} from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {focusRosterWorkflowCorrectionRequestV1} from '../packages/roster-strategist/roster-workflow-correction-context-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {projectRosterReadRequestProgressV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-product-generation-v645-lqMWaS/workspace/decision-workflows/decision-fb3dd470-df44-4789-9fa7-d30ff4678c6c');
const requestRef='b41737ded5eb1c21831af57f9cf0fd7114be5562288d140a82c42b9fc122da34';
const replyRef='42afa293e77bedc1eee8cbdfd4239473fb98dfa149b51187749e469daa02a2af';
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c10-role-delivery-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,sourceRequest:requestRef,sourceReply:replyRef};
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'context')});
const requestBytes=await fs.readFile(path.join(source,'artifacts',requestRef+'.json'));
assert.equal(createHash('sha256').update(requestBytes).digest('hex'),requestRef);
const original=JSON.parse(requestBytes),assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const directory=copy(original.roleCommunication.evidenceNumbers),handles={entries:copy(original.roleCommunication.reviewHandles)};
const finalize=request=>finalizeRosterRoleRequestV1(request,{assignment,handles,directory});
const at=(value,pointer)=>pointer.split('/').slice(1).reduce((v,k)=>v[k.replaceAll('~1','/').replaceAll('~0','~')],value);
const providerChars=q=>JSON.stringify({promptNodes:q.promptNodes,userMessage:q.userMessage,responseFormat:q.responseFormat}).length;
try{
  const finalized=finalize(original),beforeReads=original.promptNodes.find(n=>n.kind==='exact_read_results'),afterReads=finalized.promptNodes.find(n=>n.kind==='exact_read_results');
  assert.equal(afterReads.encoding,'shared_metadata_v1','All new roles must use the existing lossless source grouping, not duplicate 201 source identities');
  assert.deepEqual(rosterExactReadRowsV1(afterReads),rosterExactReadRowsV1(beforeReads));
  assert.deepEqual(finalized.roleCommunication,original.roleCommunication);
  assert.deepEqual(finalized.responseFormat,original.responseFormat);
  assert.equal(hash(original),hash(JSON.parse(requestBytes)));
  report.checks.push('actual 202 original read rows round-trip losslessly through shared new-request assembly; source identities and output contract stay exact');

  // Normal readers, teachers, authors and reviewers share this transport seam;
  // these explicitly labelled role variants do not claim paid role behavior.
  for(const role of ['roster_workflow_strategy_decision','roster_workflow_experiment_planner','roster_workflow_fact_summary','roster_workflow_local_teach','roster_workflow_final_review']){
    const q=copy(original);q.roundKind=role;
    const emitted=finalizeRosterRoleRequestV1(q,{assignment:{...assignment,role},handles,directory});
    assert.deepEqual(rosterExactReadRowsV1(emitted.promptNodes.find(n=>n.kind==='exact_read_results')),beforeReads.results);
    const repeat=finalizeRosterRoleRequestV1(emitted,{assignment:{...assignment,role},handles,directory});
    assert.deepEqual(repeat,emitted,'A second projection cannot erase grouped results or alter request identity');
  }
  const anomalies=copy(original),rows=anomalies.promptNodes.find(n=>n.kind==='exact_read_results').results;
  rows.push({status:'missing',evidenceId:'injected-missing',evidenceNumber:999998,pointer:'/unavailable',kind:'tool_receipt',validity:'current',reason:'Explicit missing source injection'});
  rows.push({status:'read',evidenceId:'injected-unknown',evidenceNumber:999999,pointer:'/expectation',kind:'tool_receipt',validity:'historical',value:null,
    conditions:['Not a measured zero'],futureExtension:{meaning:'Preserve unknown fields'}});
  const encoded=finalize(anomalies);
  assert.deepEqual(rosterExactReadRowsV1(encoded.promptNodes.find(n=>n.kind==='exact_read_results')),rows);
  report.checks.push('five role variants use one idempotent encoding; missing/null/historical/extension fields remain distinct, not zero or approved');

  // A real product evidence reader owns the exact deferred context. Only
  // context is published; no native fact or successful receipt is fabricated.
  const core=await createRosterDecisionWorkflowV1({store,execute(){assert.fail('No model or Native execution');}});
  await core.dispatch({type:'initialize',scope:assignment.scope});
  const published=[];
  async function publishContext(value,meta={}){
    const id='c10-context:'+hash(value);
    await core.dispatch({type:'publish_evidence',id,title:meta.title??'Exact saved role input',kind:'interpretation',bindings:assignment.scope,
      conditions:['Context snapshot only; no fact approval'],value});
    const s=await core.inspect(),entry=s.evidence.find(e=>e.id===id);
    const record={...entry,evidenceNumber:directory.length+published.length+1};published.push(record);return record;
  }
  const focused=await focusRosterWorkflowCorrectionRequestV1({request:original,publishContext,directory});
  const context=focused.request.promptNodes.find(n=>n.kind==='review_correction_context');
  assert(context,'Local reviewer correction must have its own context owner, not a full workflow task');
  assert(context.deferred.length>0);
  const newInputs=focused.request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  assert.equal(newInputs.sourceDirectory.source,'deferred_context');
  for(const key of ['question','claim','review','reviewSubject','reviewProofContext','measurementConfigurations'])
    assert.deepEqual(newInputs[key],assignment.inputs[key],key+' must remain inline');
  for(const node of original.promptNodes.filter(n=>['local_contract_feedback','exact_read_results','review_semantic_repair'].includes(n.kind)))
    assert.deepEqual(focused.request.promptNodes.find(n=>n.kind===node.kind),node,'Do not drop current errors, original checks or observed facts');
  const saved=await store.get(focused.source.artifactRef);assert.deepEqual(saved,original);
  for(const deferred of context.deferred){
    const read=await core.dispatch({type:'read_evidence',consumer:'c10-offline-probe',evidenceId:focused.source.id,pointer:deferred.pointer});
    assert.equal(read.status,'read');assert.deepEqual(read.value,at(original,deferred.pointer));
  }
  const missing=await core.dispatch({type:'read_evidence',consumer:'c10-offline-probe',evidenceId:focused.source.id,pointer:'/not_present'});
  assert.equal(missing.status,'path_missing');
  const count=published.length;
  const again=await focusRosterWorkflowCorrectionRequestV1({request:focused.request,publishContext,directory});
  assert.deepEqual(again.request,focused.request);assert.equal(published.length,count,'Do not recursively archive correction context');
  report.checks.push('review scope preserves current question/claim/configuration/proof/errors; every deferred original is retrieved exactly through the product reader, bad paths stay missing');

  const normal=copy(original);normal.promptNodes=normal.promptNodes.filter(n=>n.kind!=='local_contract_feedback');
  const untouched=await focusRosterWorkflowCorrectionRequestV1({request:normal,publishContext(){assert.fail('No correction background for a normal review');},directory});
  assert.deepEqual(untouched.request,normal);
  const compact=finalize(focused.request),oldReply=JSON.parse(await fs.readFile(path.join(source,'artifacts',replyRef+'.json'),'utf8'));
  const oldProjection=projectRosterStrategyRepairOutputV1({request:original,output:oldReply.output});
  const newProjection=projectRosterStrategyRepairOutputV1({request:compact,output:oldReply.output});
  assert.deepEqual(oldProjection,newProjection,'Same explicit patch must preserve exactly the same repaired review and sources');
  assert.deepEqual(newProjection.errors,[]);
  const sample={evidenceNumber:1233,pointer:'/receipt/queryId'};
  assert.deepEqual(projectRosterReadRequestProgressV1({request:compact,reads:[sample],directory}),
    {...projectRosterReadRequestProgressV1({request:original,reads:[sample],directory}),deliveryContextHash:compact.contextHash});
  assert.equal((await core.inspect()).acceptanceGranted,false);
  report.checks.push('normal review is not turned into correction; identical real paid patch maps identically and delivered-read detection remains exact');
  report.sizes={providerCharactersBefore:providerChars(original),providerCharactersGrouped:providerChars(finalized),providerCharactersScopedAndGrouped:providerChars(compact),
    originalReadRows:beforeReads.results.length,groups:afterReads.groups.length};
  await fs.writeFile(path.join(output,'prompt-after.json'),JSON.stringify({promptNodes:compact.promptNodes,userMessage:compact.userMessage,responseFormat:compact.responseFormat},null,2)+'\n');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
