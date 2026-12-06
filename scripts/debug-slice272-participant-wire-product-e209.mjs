import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {normalizeRosterParticipantSelectionV1} from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=x=>createHash('sha256').update(x).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(bytes),state=JSON.parse(bytes),original=state.work.find(w=>w.id===c.target),last=original.operationState.calls.at(-1);
const paid=await read(source+'/artifacts/'+last.replyRef+'.json'),compiled=await read(out+'/compiled-1.json');
let report=await read(out+'/product.json').catch(()=>({status:'running',checks:[],injectedCalls:0,realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,run,secure,journey,stop=true,captured;
try{
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.writeFile(isolated+'/workflow.json',bytes);
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(workspace+'/decision-product-journeys/'+c.id,{recursive:true});
  await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e209-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e209'}),close:async()=>{},send:async()=>{
  assert.equal(report.injectedCalls,0,'Only one unchanged-method confirmation is permitted.');
  const schema=captured.responseFormat.schema.properties.command;
  assert((schema.anyOf??[schema]).some(s=>s.properties.kind.enum.includes('submit_retained_work_orders')),'Unexpected model stage; no invented corrective response.');
  const output={publicReason:'OFFLINE confirm the original unchanged method after actual source delivery.',unresolvedQuestions:paid.output.unresolvedQuestions,command:{kind:'submit_retained_work_orders'}};
  await fs.writeFile(out+'/product/confirmation-request.json',JSON.stringify(captured));
  await fs.writeFile(out+'/product/confirmation-reply.json',JSON.stringify(output));report.injectedCalls++;await save();
  return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
 }})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:async r=>{captured=r;await fs.writeFile(out+'/product/last-request.json',JSON.stringify(r));},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');}});
 };
 const advance=async()=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}return run.inspect();};
 await open();
 if(!report.checks.includes('outer-product-revalidates-original-method')){
  journey=await createRosterDecisionProductJourneyV1({directory:workspace+'/decision-product-journeys',liveAvailable:()=>true,openWorkflow:async()=>({...run,revalidateRoleReply:async args=>{assert.equal(args.workId,c.target);const result=await run.revalidateRoleReply(args);await journey.pause(c.id);return result;}})});
  await journey.start(c.id);await journey.close();journey=null;
  const queued=(await run.inspect()).work.find(w=>w.id===c.target);await fs.writeFile(out+'/product/queued.json',JSON.stringify(queued));
  assert.equal(queued.operationState.revalidateReplyRef,last.replyRef);assert.deepEqual(queued.operationState.calls,original.operationState.calls);
  assert.equal(queued.operationState.consecutiveCorrections,original.operationState.consecutiveCorrections);
  assert.deepEqual(queued.decisionEnvelopeRecoveryHistory.at(-1).correction,original.operationState.correction);
  await mark('outer-product-revalidates-original-method');
 }
 if(!report.checks.includes('original-method-to-exact-successor-tool')){
  let after=await run.inspect(),work=after.work.find(w=>w.id===c.target),result=work.resultRef?await run.readArtifact(work.resultRef):null;
  if(work.status!=='evidence_ready'){
   if(result?.value?.status!=='evidence_reads_pending_recheck'){
    after=await advance();work=after.work.find(w=>w.id===c.target);result=work.resultRef?await run.readArtifact(work.resultRef):null;
    await fs.writeFile(out+'/product/first-consumption.json',JSON.stringify({work,result}));
   }
   if(result?.value?.status==='evidence_reads_pending_recheck'){
    after=await advance();work=after.work.find(w=>w.id===c.target);result=work.resultRef?await run.readArtifact(work.resultRef):null;
   }
  }
  await fs.writeFile(out+'/product/consumption.json',JSON.stringify({work,result}));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
  assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders));
  const successors=after.work.filter(w=>w.id.startsWith(c.target+':order'));
  const tool=successors.find(w=>w.role==='roster_workflow_tool'&&w.inputs.request.value.operation==='bounded_joint_temporal');assert(tool);
  await fs.writeFile(out+'/product/next-tool.json',JSON.stringify(tool));
  const expected=compiled.output.workOrders[0],expectedArgs=JSON.parse(expected.steps[0].argumentsJson),request=tool.inputs.request.value;
  for(const [key,value]of Object.entries(expectedArgs))assert.deepEqual(request.args[key],value,key);
  assert.deepEqual(request.experimentScope,expected.experimentScope);
  assert.deepEqual(request.experimentScope.participantConfigurations.map(normalizeRosterParticipantSelectionV1),paid.output.command.workOrders[0].experimentScope.participantConfigurations.map(normalizeRosterParticipantSelectionV1));
  assert.deepEqual(work.operationState.calls.slice(0,original.operationState.calls.length),original.operationState.calls);
  assert.equal(after.draftRef,state.draftRef);report.successorIds=successors.map(w=>w.id);
  await mark('original-method-to-exact-successor-tool');
 }
 if(!report.checks.includes('cold-recovery-and-original-preserved')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const id of [c.target,...report.successorIds])assert.deepEqual(cold.work.find(w=>w.id===id),before.work.find(w=>w.id===id));
  assert.equal(cold.draftRef,state.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);await mark('cold-recovery-and-original-preserved');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();}
console.log(JSON.stringify(report));
