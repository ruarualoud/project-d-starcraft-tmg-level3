import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
import {projectRosterRequestCitationDeliveryV1 as delivery} from '../packages/roster-strategist/roster-source-citation-delivery-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const report={status:'running',checks:[],realProviderCalls:0,nativeCalls:0,injectedCalls:0};
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async n=>{report.checks.push(n);await save();console.log(n);};
let product,secure,run,journey,stop=false,captured,pausePromise;
try{
  const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes);
  const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,journeyDirectory=workspace+'/decision-product-journeys';
  const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(journeyDirectory+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDirectory+'/'+c.id+'/journey.json');
  const env=await read(c.base+'/product-environment.json'),meta=await read(journeyDirectory+'/'+c.id+'/journey.json');
  secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e215-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
    readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
    createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
    createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e215'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}})});
  const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
    run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
      onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');},
      onRequest:async request=>{captured=request;await fs.writeFile(out+'/actual-request.json',JSON.stringify(request));stop=true;pausePromise=journey.pause(c.id);pausePromise.catch(()=>{});throw new RosterWorkflowDispatchPause('e215_observed_request');}});
  };
  await open();journey=await createRosterDecisionProductJourneyV1({directory:journeyDirectory,liveAvailable:()=>true,openWorkflow:async()=>run});
  await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,500));await pausePromise;
  await fs.writeFile(out+'/journey-boundary.json',JSON.stringify(await journey.read(c.id)));await journey.close();journey=null;
  assert(captured,'formal Product must prepare its actual successor request');
  const state=JSON.parse(await fs.readFile(isolated+'/workflow.json','utf8'));
  const facts=[];const walk=x=>{if(!x||typeof x!=='object')return;if(x.schema==='roster_experiment_source_facts_v1')facts.push(x);for(const v of Object.values(x))walk(v);};walk(captured.promptNodes);
  const pointer='/receipt/queryReceipt/result/estimates',sources=[];
  for(const ref of c.receipts){
    const full=await read(source+'/artifacts/'+ref+'.json'),fact=facts.find(f=>f.sourceArtifactRef===ref&&f.receiptFragments?.some(x=>x.pointer===pointer));
    assert(fact,'actual successor missing estimates from '+ref);
    assert.deepEqual(fact.receiptFragments.find(x=>x.pointer===pointer).value,full.receipt.queryReceipt.result.estimates);
    for(const field of ['distribution','scope','policy'])assert.deepEqual(fact.receiptFragments.find(x=>x.pointer==='/receipt/queryReceipt/result/'+field).value,full.receipt.queryReceipt.result[field]);
    sources.push({evidenceId:fact.sourceEvidenceId,ref,pointer,mean:full.receipt.queryReceipt.result.estimates.supplyLost.mean});
  }
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  report.workId=captured.roleCommunication.workId;report.sources=sources;
  await mark('actual-product-request-delivers-numerics-and-scope');
  const get=ref=>read(isolated+'/artifacts/'+ref+'.json');
  const rows=await delivery({request:captured,directory:state.evidence,readArtifact:get});
  for(const s of sources)assert(rows.rows.some(r=>r.evidenceId===s.evidenceId&&r.pointer===pointer&&!r.wholeBodyDelivered));
  const makeRequest=projection=>({...captured,promptNodes:[{kind:'registered_native_measurement_supplements',sources:[{projection}]}]});
  const bad=structuredClone(facts.find(f=>f.sourceArtifactRef===c.receipts[0]&&f.receiptFragments?.some(x=>x.pointer===pointer)));
  bad.receiptFragments.find(x=>x.pointer===pointer).value.supplyLost.mean=999;
  assert(!(await delivery({request:makeRequest(bad),directory:state.evidence,readArtifact:get})).rows.some(r=>r.pointer===pointer));
  bad.sourceArtifactRef=c.receipts[1];assert.equal((await delivery({request:makeRequest(bad),directory:state.evidence,readArtifact:get})).rows.length,0);
  await fs.writeFile(out+'/actual-delivery.json',JSON.stringify(rows,null,2));await mark('citation-proves-exact-fields-not-whole-source-or-tampering');
  const before=await run.inspect(),work=before.work.find(w=>w.id===report.workId);
  await product.closeDecisionWorkflows();await open();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===report.workId),work);assert.equal(cold.draftRef,before.draftRef);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
  assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  await mark('cold-product-retains-input-and-original-is-unchanged');report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
