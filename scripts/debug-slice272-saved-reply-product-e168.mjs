// Same Product single-step and cold recovery for K3's paid turn39.
// No model/Native calls; source workflow and immutable artifacts are untouched.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const base=root+'build/slice272-provider-convergence-e158-zB9Dje/kimi';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',source=base+'/workspace/decision-workflows/'+id;
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:method:b3b12a389cbdb69c';
const expectedReply='76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-saved-reply-product-e168-');
assert(out.startsWith(root+'build/slice272-saved-reply-product-e168-'));
const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const previous=process.argv[2]?await read(out+'/result.json'):null;
const finishSaved=previous?.checks.length===1&&previous.failure?.message?.includes('31 !== 4');
if(previous)assert(previous.checks.length===0||finishSaved,'Do not repeat completed product checks');
const report={out,status:'running',checks:[...(previous?.checks??[])],providerCalls:0,nativeCalls:0,peakPreparedCheckpoints:previous?.peakPreparedCheckpoints??0,peakHeapMiB:previous?.peakHeapMiB??0,startedAt:new Date().toISOString(),
 ...(previous?{previousAttempts:[...(previous.previousAttempts??[]),{startedAt:previous.startedAt,completedAt:previous.completedAt,status:previous.status,failure:previous.failure}]}:{})};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,run,prepared=0,stop=true;
const stringify=JSON.stringify,rename=fs.rename;
const sample=()=>{report.peakHeapMiB=Math.max(report.peakHeapMiB,process.memoryUsage().heapUsed/1048576);};
const timer=setInterval(sample,100);timer.unref();
try{
 const sourceSize=(await fs.stat(source+'/workflow.json')).size,disk=await fs.statfs(root);
 assert(disk.bavail*disk.bsize>sourceSize*(previous?1:2)+256*1048576,'Need checkpoint space plus process/OS headroom');
 report.sourceHash=hash(await fs.readFile(source+'/workflow.json'));
 if(!previous){
  await fs.mkdir(isolated+'/artifacts',{recursive:true});
  for(const n of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/.test(n))await fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n);
  await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
  for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 }else assert.equal(report.sourceHash,previous.sourceHash,'Source changed since failed attempt');
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 await save();
 JSON.stringify=function(value,...args){
  if(Array.isArray(value?.work)&&Array.isArray(value?.events)&&Array.isArray(value?.evidence)){
   sample();prepared++;report.peakPreparedCheckpoints=Math.max(report.peakPreparedCheckpoints,prepared);
   assert.equal(prepared,1,'Multiple full checkpoints retained before publication');
   assert(process.memoryUsage().heapUsed<4500*1048576,'E168 bounded memory guard before serialization');
  }
  return stringify(value,...args);
 };
 fs.rename=async function(from,to){const result=await rename(from,to);if(String(to)===isolated+'/workflow.json')prepared--;return result;};
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:null});
  run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest(){report.providerCalls++;throw Error('E168_NO_NEW_PROVIDER');},onTool(){report.nativeCalls++;throw Error('E168_NO_NATIVE');}});
 };
 let state,work,before;
 if(finishSaved){
  // The real read transition already completed and is durable. Do not replay
  // it to repair this fixture's mistaken cardinality assumption.
  let original=await read(source+'/workflow.json');const w=original.work.find(w=>w.id===target);
  before={draftRef:original.draftRef,revision:original.draftRevision,calls:structuredClone(w.operationState.calls)};original=null;
  state=await read(isolated+'/workflow.json');work=state.work.find(w=>w.id===target);
  assert.equal(work.resultRef,'b3da09ff2814c3cb4023fcb4d0b9ccda07908999a924ee4d709125c64e33ad4b');
 }else{
  await open();state=await run.inspect();work=state.work.find(w=>w.id===target);
  assert.equal(work.status,'ready');assert.equal(work.operationState.revalidateReplyRef,expectedReply);
  before={draftRef:state.draftRef,revision:state.draftRevision,calls:structuredClone(work.operationState.calls)};
  state=null;work=null;
  await mark('same-product-cold-open-selects-exact-paid-reply-after-second-interruption');
  stop=false;const result=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});stop=true;
  assert(result.ran.every(w=>w.id===target));
  state=await run.inspect();work=state.work.find(w=>w.id===target);
 }
 assert.equal(work.status,'needs_model_choice');assert.equal(work.operationState.pending,null);
 assert.deepEqual(work.operationState.calls,before.calls);assert.equal(state.draftRef,before.draftRef);assert.equal(state.draftRevision,before.revision);
 assert.equal(work.operationState.evidenceDelivery?.originalReplyRef,expectedReply);
 const fetched=work.operationState.evidenceDelivery.reads;
 // The Product publishes a newer, field-partitioned contract; the standalone
 // diagnostic used two whole operation bodies. Compare the actual content and
 // required subjects, not a hard-coded count copied from that diagnostic.
 for(const unit of ['goliath','marine'])assert(fetched.some(r=>r.evidenceId.startsWith('unit-source:army_units:'+unit+':')&&r.pointer===''));
 assert(fetched.some(r=>r.evidenceId.startsWith('tool-contract:')&&(r.pointer==='/operations/4'||r.pointer.endsWith('/queryContracts/space.solve_static_formation'))));
 const readArtifact=ref=>run?run.readArtifact(ref):read(isolated+'/artifacts/'+ref+'.json');
 for(const row of fetched){const body=await readArtifact(row.resultRef);assert.equal(body.status,'read');assert.equal(body.evidenceId,row.evidenceId);assert.equal(body.pointer,row.pointer);assert(Object.hasOwn(body,'value'));}
 const returned=await readArtifact(work.resultRef);assert.equal(returned.value.status,'evidence_reads_pending_recheck');assert.equal(returned.value.readCount,fetched.length);assert.equal(returned.value.conclusionAccepted,false);
 report.after={status:work.status,resultRef:work.resultRef,newReads:fetched,remainingDiagnostics:work.operationState.correction?.errors??[],calls:work.operationState.calls.length,draftRevision:state.draftRevision};
 const stable={resultRef:work.resultRef,reads:structuredClone(work.operationState.reads),calls:structuredClone(work.operationState.calls),draftRef:state.draftRef};
 state=null;work=null;
 await mark('paid-reply-consumed-real-required-sources-no-model-no-native-no-draft-mutation');
 await product?.closeDecisionWorkflows();product=null;run=null;
 await open();state=await run.inspect();work=state.work.find(w=>w.id===target);
 assert.equal(work.status,'needs_model_choice');assert.equal(work.resultRef,stable.resultRef);assert.equal(work.operationState.revalidateReplyRef,undefined);
 assert.deepEqual(work.operationState.reads,stable.reads);assert.deepEqual(work.operationState.calls,stable.calls);assert.equal(state.draftRef,stable.draftRef);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),report.sourceHash);
 assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);assert.equal(report.peakPreparedCheckpoints,1);
 await mark('cold-recovery-retains-source-delivery-and-paid-receipt-source-checkpoint-unchanged');
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
finally{
 await product?.closeDecisionWorkflows();clearInterval(timer);sample();JSON.stringify=stringify;fs.rename=rename;
 report.completedAt=new Date().toISOString();await save();console.log(JSON.stringify(report));
}
