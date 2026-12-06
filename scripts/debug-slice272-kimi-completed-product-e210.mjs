// Actual saved K3 failure -> public Product reconciliation -> same-role request
// -> cold recovery. Provider is never entered; no Native/action/Plan mutation.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {readKimiCodeSavedCompletedFailureV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
const root=process.cwd(),out=process.argv[2],base=root+'/build/slice272-resource-author-c28-9CK6an';
const id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',target='final-review:r24:component_choices:check:0';
const source=base+'/workspace/decision-workflows/'+id,workspace=out+'/product/workspace',dest=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const beforeBytes=await fs.readFile(source+'/workflow.json'),before=JSON.parse(beforeBytes),old=before.work.find(w=>w.id===target);
const request=await read(source+'/artifacts/'+old.operationState.pending.requestRef+'.json');
const prefix=base+'/kimi-call-JAHiLb/session/turn-01',originalHash=hash(beforeBytes);
const resume=process.argv.includes('--remaining');
const report=resume?await read(out+'/product.json'):{status:'running',checks:[],realProviderCalls:0,nativeCalls:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
report.status='running';
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
async function linkDir(a,b){await fs.mkdir(b,{recursive:true});const names=await fs.readdir(a);for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(a+'/'+n,b+'/'+n)));}
let product,run,captured,stop=true;
try{
 const input={prefix,request,dispatch:old.failure.providerDispatch};
 const event=resume?await read(out+'/saved-failure-event.json'):await readKimiCodeSavedCompletedFailureV1(input);assert(event);
 if(!resume){
 await fs.writeFile(out+'/saved-failure-event.json',JSON.stringify(event),{mode:0o600});
 assert.deepEqual(event.usage,{inputUnits:71591,outputUnits:797,totalUnits:72388});
 for(const change of [{costStatus:'unknown'},{contextHash:'foreign'},{providerTerminal:{...input.dispatch.providerTerminal,failed:true}}])
  assert.equal(await readKimiCodeSavedCompletedFailureV1({...input,dispatch:{...input.dispatch,...change}}),null);
 await mark('Exact saved completed reply and known usage recovered; unknown charge/foreign request/failed turn rejected');
 await linkDir(source+'/artifacts',dest+'/artifacts');await fs.writeFile(dest+'/workflow.json',beforeBytes);
 await linkDir(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 }
 const env=await read(base+'/product-environment.json'),meta=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});
 await fs.writeFile(workspace+'/decision-product-journeys/'+id+'/journey.json',JSON.stringify(meta));
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes});
  run=await product.openDecisionWorkflow({runId:id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,
   shouldStopReadQuery:()=>stop,onRequest:async value=>{captured=value;stop=true;
    await fs.writeFile(out+'/next-correction-request.json',JSON.stringify(value),{mode:0o600});},
   onReply:()=>{report.realProviderCalls++;throw Error('No Provider allowed');},
   onTool:()=>{report.nativeCalls++;throw Error('Unexpected Native execution');}});
 };
 await open();await run.reconcileProviderFailure({workId:target,event});
 const reconciled=await run.inspect(),w=reconciled.work.find(w=>w.id===target);
 if(!resume){
 await fs.writeFile(out+'/reconciled-checkpoint.json',JSON.stringify({work:w,draftRef:reconciled.draftRef}));
 assert.equal(w.status,'needs_model_choice');assert.equal(w.operationState.pending,null);
 assert.equal(w.operationState.calls.length,old.operationState.calls.length+1);
 assert.equal(w.operationState.consecutiveCorrections,(old.operationState.consecutiveCorrections??0)+1);
 assert.deepEqual(w.failureHistory.at(-1).failure,old.failure);
 assert.equal(reconciled.draftRef,before.draftRef);
 const reply=await run.readArtifact(w.operationState.correction.originalReplyRef);
 assert.equal(reply.output,null);assert.equal(reply.providerFailure.rawText,event.failedOutputRecord.rawText);
 assert.deepEqual(reply.receipt.usage,event.usage);
 await mark('Product consumes original failure once, keeps original failure and counters, enters role correction without replay or Plan edit');
 }else{
  const checkpoint=await read(out+'/reconciled-checkpoint.json');
  assert.deepEqual(w.operationState,checkpoint.work.operationState);
  assert.deepEqual(w.failureHistory,checkpoint.work.failureHistory);
  assert(w.resultRef);
  const controlResult=await run.readArtifact(w.resultRef);
  assert.equal(controlResult.kind,'interpretation');assert.equal(controlResult.continuation,true);
  assert.equal(controlResult.value.status,'needs_local_correction');
  await fs.writeFile(out+'/restored-continuation-checkpoint.json',JSON.stringify({work:w,result:controlResult}));
  await mark('Shared reconciliation restores missing continuation result without re-consuming or changing counters');
 }
 stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
 assert(captured,'Actual next role request required');
 assert.equal(captured.roundKind,request.roundKind);
 assert.equal(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,target);
 const diagnosticPaths=[];
 function walk(value,p='$'){if(!value||typeof value!=='object')return;
  for(const [k,v] of Object.entries(value)){if(k==='failedProviderText'&&v===event.failedOutputRecord.rawText)diagnosticPaths.push(p+'.'+k);
   if(v&&typeof v==='object')walk(v,p+'.'+k);}}
 walk(captured);assert(diagnosticPaths.length,'Full failed public response must reach the actual correction request');
 const after=await run.inspect(),afterWork=after.work.find(w=>w.id===target);
 await fs.writeFile(out+'/next-request-checkpoint.json',JSON.stringify({work:afterWork,draftRef:after.draftRef,diagnosticPaths}));
 assert.equal(afterWork.operationState.pending,null);
 assert.deepEqual(afterWork.operationState.calls,w.operationState.calls);
 assert.equal(after.draftRef,before.draftRef);
 await mark('Actual successor is the same component-review role with preserved failed public text; stopped before Provider');
 await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.find(w=>w.id===target),afterWork);
 assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
 await mark('Cold recovery preserves consumed reply, known usage, correction and draft; original C/K3 byte-identical');
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
finally{stop=true;await product?.closeDecisionWorkflows();await save();console.log(JSON.stringify({out,...report}));}
