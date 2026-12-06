import {projectRosterQuestionSourceUnionV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex'),c=await read(out+'/case.json');
const source=c.base+'/workspace/decision-workflows/'+c.id,workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,jdir=workspace+'/decision-product-journeys';
const report={status:'running',checks:[],realProviderCalls:0,nativeQueries:0};let product,secure,run,journey,stopped=false,request;
const save=()=>fs.writeFile(out+(process.argv.includes('--cold-only')?'/product-cold.json':process.argv.includes('--assert-saved')?'/product-final.json':process.argv.includes('--continue')?'/product-continuation.json':'/product.json'),JSON.stringify(report,null,2));
try{const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
if(!process.argv.includes('--continue')&&!process.argv.includes('--assert-saved')&&!process.argv.includes('--cold-only')){await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
await fs.mkdir(jdir+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',jdir+'/'+c.id+'/journey.json');
}
const env=await read(c.base+'/product-environment.json'),meta=await read(jdir+'/'+c.id+'/journey.json');
secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e232-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e232'}),close:async()=>{},send:async()=>{throw Error('NO_PROVIDER_ALLOWED');}})});
const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stopped,onTool:async()=>{report.nativeQueries++;throw Error('NO_NATIVE_REPLAY');},onRequest:async r=>{request=r;await fs.writeFile(out+'/successor-request.json',JSON.stringify(r));stopped=true;journey?.pause(c.id).catch(()=>{});throw new RosterWorkflowDispatchPause('e232_actual_successor_boundary');}});};
if(process.argv.includes('--cold-only')){
 const prior=await read(isolated+'/workflow.json'),pw=prior.work.find(w=>w.id===c.workId);
 const saved=await read(out+'/successor-request.json');
 assert.equal(pw.operationState.pending,null);
 const recovery=pw.interruptionRecoveries.find(r=>r.requestRef===pw.interruptionRecoveries.at(-1).requestRef&&r.contextHash===saved.contextHash);
 assert(recovery,'prepared request recovery must preserve exact successor identity');
 assert.equal(recovery.kind,'read_role_prepared_request');assert.equal(recovery.providerReplayed,false);assert.equal(recovery.factsApproved,false);
 await open();const cold=await run.inspect(),cw=cold.work.find(w=>w.id===c.workId);
 for(const key of ['calls','reads','readAnnotationDrafts','correction'])assert.deepEqual(cw.operationState[key],pw.operationState[key]);
 assert.equal(cw.operationState.pending,null);assert.equal(cold.draftRef,original.draftRef);assert.equal(cold.acceptanceGranted,false);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));
 report.checks.push('cold Product preserves exact source reads, unapproved notes, completed calls and Plan; prepared pre-Provider request is safely recovered without a paid call');report.status='passed';
}else{
await open();if(process.argv.includes('--assert-saved')){request=await read(out+'/successor-request.json');}else if(process.argv.includes('--continue')){for(let n=0;n<3&&!request;n++)await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.workId});}else{journey=await createRosterDecisionProductJourneyV1({directory:jdir,liveAvailable:()=>true,openWorkflow:async()=>run});await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,200));await journey.close();journey=null;}
// The outer Product must queue recovery. Its first request can be unrelated;
// after preserving that boundary, continue only the exact failing work.
if(request?.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.workId!==c.workId){
  request=null;stopped=false;
  for(let turn=0;turn<3&&!request;turn++)await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.workId});
}
const state=await read(isolated+'/workflow.json');report.active=state.work.filter(w=>!['superseded','evidence_ready'].includes(w.status)).map(w=>({id:w.id,status:w.status,failure:w.failure,correction:w.operationState?.correction}));await save();
const recovered=state.work.find(w=>w.id===c.workId);await fs.writeFile(out+'/saved-product-state.json',JSON.stringify({workId:recovered.id,resultRef:recovered.resultRef,requestCaptured:Boolean(request)}));
if(!process.argv.includes('--assert-saved')){assert(request,'actual reviewer confirmation request required');assert.equal(request.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.workId,c.workId);
assert.equal(recovered.operationState.calls.length,original.work.find(w=>w.id===c.workId).operationState.calls.length);
assert.equal(recovered.operationState.correction,null);assert.equal(recovered.operationState.readAnnotationDrafts.at(-1).accepted,false);
}
const oldReply=await read(source+'/artifacts/'+c.replyRef+'.json'),expectedNotes=projectRosterQuestionSourceUnionV1(oldReply.output,'checks').output.checks;assert.deepEqual(recovered.operationState.readAnnotationDrafts.at(-1).findings,expectedNotes);
assert.deepEqual(recovered.operationState.readAnnotationDrafts.at(-1).annotations,[{field:'assessment',value:oldReply.output.assessment}]);
const notes=request.promptNodes.find(n=>n.kind==='unapproved_read_phase_notes');assert(notes);assert.equal(notes.draft.accepted,false);assert.deepEqual(notes.draft.findings,expectedNotes);
assert.deepEqual(notes.draft.annotations,[{field:'assessment',value:oldReply.output.assessment}]);
assert(request.promptNodes.some(n=>n.kind==='role_phase_contract'));
assert(request.userMessage.includes('只有finish时才逐条回答'));
const {rosterExactReadRowsV1}=await import('../packages/roster-strategist/roster-comparison-control-command-v1.mjs');const rows=rosterExactReadRowsV1(request.promptNodes.find(n=>n.kind==='exact_read_results'));report.deliveredReads=rows.map(r=>({number:r.evidenceNumber,pointer:r.pointer,keys:Object.keys(r)}));await save();
const input=await read(source+'/artifacts/'+c.inputRef+'.json');for(const sel of oldReply.output.reads){const entry=input.evidenceDirectory[sel.evidenceNumber-1];assert(recovered.operationState.reads.some(r=>r.evidenceId===entry.id&&r.pointer===sel.pointer));const artifact=await read(source+'/artifacts/'+entry.artifactRef+'.json');assert(JSON.stringify(request.promptNodes).includes(JSON.stringify(artifact.rule)),entry.id+' exact rule body not delivered');}
assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);report.recovered={workId:c.workId,resultRef:recovered.resultRef,successorRole:request.roundKind};report.checks.push('Product consumes original explicit read, retains unapproved draft and delivers rule bodies to same reviewer without Provider/Native');await save();
const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();const cw=cold.work.find(w=>w.id===c.workId),bw=before.work.find(w=>w.id===c.workId);
for(const key of ['calls','reads','readAnnotationDrafts','correction'])assert.deepEqual(cw.operationState[key],bw.operationState[key]);
if(bw.operationState.pending?.phase==='prepared'){
 assert.equal(cw.operationState.pending,null);
 assert(cw.interruptionRecoveries.some(r=>r.kind==='read_role_prepared_request'&&r.requestRef===bw.operationState.pending.requestRef&&r.providerReplayed===false));
}else assert.deepEqual(cw.operationState.pending,bw.operationState.pending);assert.equal(cold.draftRef,original.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));report.checks.push('cold Product retains reads/unapproved draft and unchanged original production');report.status='passed';
}
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stopped=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,failure:report.failure?.message}));}
