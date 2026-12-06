import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const report={status:'running',checks:[],realProviderCalls:0,nativeCalls:0,injectedCalls:0};
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async n=>{report.checks.push(n);await save();console.log(n);};
let product,secure,run,journey,stop=false,captured,pausePromise;
try{
  const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes),originalWork=original.work.find(w=>w.id===c.workId);
  const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,journeyDirectory=workspace+'/decision-product-journeys';
  const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(journeyDirectory+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDirectory+'/'+c.id+'/journey.json');
  const env=await read(c.base+'/product-environment.json'),meta=await read(journeyDirectory+'/'+c.id+'/journey.json');
  secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e216-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
    readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
    createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
    createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e216'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}})});
  const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
    run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
      onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');},
      onRequest:async request=>{
        assert.notEqual(request.roleCommunication.workId,c.workId,'The already-paid inventory extraction must not be requested again');
        const live=await read(isolated+'/workflow.json');
        if(live.work.find(w=>w.id===c.workId)?.resultRef){
          captured=request;await fs.writeFile(out+'/actual-request.json',JSON.stringify(request));stop=true;
          pausePromise=journey.pause(c.id);pausePromise.catch(()=>{});
        }
        throw new RosterWorkflowDispatchPause('e216_no_unrelated_provider');
      }});
  };
  await open();journey=await createRosterDecisionProductJourneyV1({directory:journeyDirectory,liveAvailable:()=>true,openWorkflow:async()=>run});
  await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,500));await pausePromise;
  await fs.writeFile(out+'/journey-boundary.json',JSON.stringify(await journey.read(c.id)));await journey.close();journey=null;
  assert(captured,'formal Product must prepare its actual successor request');
  const state=JSON.parse(await fs.readFile(isolated+'/workflow.json','utf8'));
  const work=state.work.find(w=>w.id===c.workId);
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure));
  const history=work.inventoryClaimRecoveryHistory;assert.equal(history.length,1);
  assert.equal(history[0].replyRef,c.replyRef);assert.deepEqual(history[0].correction,originalWork.operationState.correction);
  assert.deepEqual(work.operationState.calls,originalWork.operationState.calls);
  const result=await read(isolated+'/artifacts/'+work.resultRef+'.json');
  assert.equal(result.value.inventoryVerification.comparisonVersion,6);
  assert.equal(result.value.checks[0].verdict,'supported');
  assert.equal(result.value.inventoryVerification.comparisons.filter(x=>x.subject==='roster'&&x.planSource.pointer!=='/plan/summary').length>=18,true);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  await fs.writeFile(out+'/consumed-result.json',JSON.stringify(result));
  await fs.writeFile(out+'/consumed-checkpoint.json',JSON.stringify({workId:work.id,resultRef:work.resultRef,history,calls:work.operationState.calls,draftRef:state.draftRef}));
  report.workId=work.id;report.nextRequestWorkId=captured.roleCommunication.workId;
  await mark('formal-product-automatically-reuses-original-reply-and-compares-Native');
  assert.notEqual(report.nextRequestWorkId,c.workId);assert(captured.roleCommunication);
  await mark('next-request-is-prepared-without-rebuying-extraction-or-clearing-history');
  const before=await run.inspect(),inspected=before.work.find(w=>w.id===report.workId);
  await product.closeDecisionWorkflows();await open();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===report.workId),inspected);assert.equal(cold.draftRef,before.draftRef);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
  assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  await mark('cold-product-retains-input-and-original-is-unchanged');report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
