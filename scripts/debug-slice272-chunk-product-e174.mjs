// Product read -> next role input -> saved handoff -> cold, for actual E158
// wrong-scene leaf. No Native or paid Provider. Existing isolated workspace.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname.replace(/\/$/u,''),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',workspace=root+'/build/slice272-scene-product-e171-iR0Df1/workspace';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2]??await fs.mkdtemp(root+'/build/slice272-chunk-product-e174-');
const report=process.argv[2]?await read(out+'/result.json'):{out,checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const original=base+'/workspace/decision-workflows/'+id+'/workflow.json',originalHash=hash(await fs.readFile(original));
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const active=(await read(base+'/report.json')).turns.find(t=>t.index===48).workId,target='offline-e174-chunk-parent';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e174-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e174'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<2);
   const next=report.injectedCalls===1;
   if(next){const identities=captured.promptNodes.find(n=>n.kind==='read_source_scene_identity');assert(identities);
    const selected=identities.sources.find(s=>s.readViaEvidenceId.includes('inspect-current-ranged-menu'));assert(selected);
    const assigned=captured.promptNodes.find(n=>n.kind==='delegated_scene_identities')?.scenes??[];
    assert.equal(selected.sameAsAssignedScene,assigned.length?false:null);assert.equal(selected.stateRef.stateHash,selected.stateRef.sourceStateHash);
    report.identity=selected;
    const rows=captured.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
    assert(!rows.some(r=>r.evidenceNumber===2792&&r.pointer==='/receipt/actionSpace'));
    assert(rows.filter(r=>r.evidenceNumber===2792&&r.pointer.startsWith('/receipt/actionSpace/')).length>10);
    report.deliveredChunks=rows.filter(r=>r.evidenceNumber===2792&&r.pointer.startsWith('/receipt/actionSpace/')).length;
   }
   const output={publicReason:'OFFLINE source identity verification, not a strategy verdict.',unresolvedQuestions:next?['The assigned Assault scene still needs its own saved menu.']:[],command:next?
    {kind:'conclude',conclusion:{status:'strategy_required',answer:'The inspected action menu belongs to the root, not the assigned Assault scene. It cannot answer that scene availability. Return the unresolved exact-scene prerequisite to its owner; no absence of an attack has been established.',evidenceNumbers:[2792],nativeFacts:[{kind:'source_value',evidenceNumber:2792,pointer:'/receipt/actionSpace',purpose:'This exact menu belongs to the setup root only; split delivery grants no interpretation about f733.'}],conditions:['No measurement performed; no strategy or comparison outcome approved.'],hypothesisAssessments:[]}}:
    {kind:'read',reads:[{evidenceNumber:2792,pointer:'/receipt/actionSpace'}],catalogueQueries:[]}};
   await fs.writeFile(out+'/request-'+report.injectedCalls+'.json',JSON.stringify(captured));await fs.writeFile(out+'/reply-'+report.injectedCalls+'.json',JSON.stringify(output));report.injectedCalls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{throw Error('E174_NO_NATIVE')}});}
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
  const actual=state.work.find(w=>w.id===active);assert(actual);
  await run.enqueue([{id:target,role:actual.role,bindings:structuredClone(actual.bindings),inputs:structuredClone(actual.inputs)}]);
  state=await run.inspect();
 }
 if(!report.checks.includes('product-complete-chunk-read-parent-fact-and-handoff')){
  const interrupted=state.work.find(w=>w.id===target);
  if(interrupted.failure?.providerDispatch?.transportFailure?.code==='ERR_ASSERTION'){
   await run.retryProviderDispatch({workId:target,dispatch:interrupted.failure.providerDispatch,allowUnknownCharge:true,
    authorizationId:'offline-e174-fixture-assertion-recovery',reason:'Offline injected worker assertion assumed a delegated scope on a fresh root fixture. Recover only the saved second request; no Provider exists and the successful first read is not repeated.'});
  }
  for(let i=report.injectedCalls;i<2;i++){
   stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
   state=await run.inspect();const w=state.work.find(w=>w.id===target);await fs.writeFile(out+'/work-'+i+'.json',JSON.stringify(w));
   assert(!w.operationState?.correction,JSON.stringify(w.operationState?.correction));assert(!w.failure,JSON.stringify(w.failure));
  }
  const work=state.work.find(w=>w.id===target),result=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/product-result.json',JSON.stringify(result));
  assert.equal(work.status,'evidence_ready');assert.equal(result.value.experimentConclusion.status,'strategy_required');
  report.resultRef=work.resultRef;await mark('product-complete-chunk-read-parent-fact-and-handoff');
 }
 if(!report.checks.includes('cold-retains-reads-identity-handoff-original-unchanged')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const after=await run.inspect();
  assert.deepEqual(after.work.find(w=>w.id===target),before.work.find(w=>w.id===target));assert.equal(after.draftRef,before.draftRef);
  assert.equal(hash(await fs.readFile(original)),originalHash);await mark('cold-retains-reads-identity-handoff-original-unchanged');
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code??null,message:e.message,stack:e.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
