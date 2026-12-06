// P6 concrete interruption: immutable acceptance exists, but metadata/trace
// acknowledgement did not complete. Use the actual Journey + HTTP port and
// a saved, explicitly offline acceptance fixture; no model, audit or Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterPlanningWorkspaceHttpAdapterV1} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const prefix=path.join(root,'build/slice272-review-publication-c12-8LZdXT');
const bundleBytes=await fs.readFile(path.join(prefix,'offline-acceptance.json'));
const bundle=JSON.parse(bundleBytes),id=bundle.workflowId;
const snapshot=JSON.parse(await fs.readFile(path.join(prefix,'workflow/workflow.json'),'utf8'));
const sourceFolders=[path.join(prefix,'workflow'),...['slice272-convergence-c11-product-review-i1h3Bt','slice272-convergence-c09-review-reuse-eTsmMS']
  .map(name=>path.join(root,'build',name,'workflow'))];
async function get(ref){for(const folder of sourceFolders)try{return JSON.parse(await fs.readFile(path.join(folder,'artifacts',ref+'.json'),'utf8'));}
  catch(error){if(error.code!=='ENOENT')throw error;}throw Error('Missing saved fixture '+ref);}
const draft=await get(snapshot.draftRef);
const output=await fs.mkdtemp(path.join(root,'build/slice272-acceptance-recovery-c12-'));
const report={status:'running',checks:[],cases:[],providerCalls:0,nativeCalls:0,reaudits:0,archiveReplays:0,productionWrites:0,
  strategyImprovementProven:false,scope:'Offline accepted-artifact durability only; not a new accepted production Plan'};
const stop=kind=>{report[kind]++;assert.fail('Saved complete acceptance must not replay '+kind);};
async function fixture(name,{eventExists=false,stale=false}={}){
  const directory=path.join(output,name),folder=path.join(directory,id);await fs.mkdir(folder,{recursive:true});
  const metadata={schema:'roster_decision_product_job_v1',workflowId:id,status:'ready_for_release',failure:null,
    seed:{setup:{sideKey:draft.candidateInput.sideKey},mode:draft.mode,candidateInput:draft.candidateInput,provenance:draft.provenance},
    createdAt:'2026-10-27T00:00:00.000Z',progress:{draftRevision:draft.revision}};
  await fs.writeFile(path.join(folder,'journey.json'),JSON.stringify(metadata));
  await fs.writeFile(path.join(folder,'acceptance.json'),bundleBytes);
  if(eventExists)await fs.writeFile(path.join(folder,'trace.jsonl'),JSON.stringify({kind:'plan_accepted',draftRevision:bundle.draftRevision,
    planHash:bundle.plan.planHash,strategyImprovementProven:false,originalDraftRewritten:false})+'\n');
  const state=copy(snapshot),proposal=copy(draft);
  if(stale){state.draftRevision++;proposal.revision++;}
  const run={inspect:async()=>copy(state),currentDraft:async()=>copy(proposal),readArtifact:get,
    finalAssessment:async()=>stop('reaudits'),archiveConditionalConclusion:async()=>stop('archiveReplays'),
    initializeDraft:async()=>assert.fail('No initialization or generation'),prepareContext:async()=>assert.fail('No regeneration')};
  const open=()=>createRosterDecisionProductJourneyV1({directory,openWorkflow:async()=>run,liveAvailable:()=>true,
    prepareSeed:async()=>{throw Error('No new workflow');}});
  const journey=await open();
  const http=createRosterPlanningWorkspaceHttpAdapterV1({service:{descriptor:()=>({}),startPlanning:async()=>assert.fail('Legacy service must not be called')},decisionJourney:journey});
  const call=(method,action='',body={})=>http.handle({method,pathname:'/starcraft-tmg-level3/roster-planning/v1/workflows/'+id+(action?'/'+action:''),body});
  return {folder,metadata,journey,open,call,state};
}
try{
  for(const eventExists of [false,true]){
    const f=await fixture(eventExists?'trace_already_written':'metadata_ack_lost',{eventExists});
    const before=await fs.readFile(path.join(f.folder,'journey.json'));
    const observed=await f.call('GET');
    assert.equal(observed.status,200);assert.equal(observed.response.workflow.formalPlanAccepted,true);
    assert.deepEqual(await fs.readFile(path.join(f.folder,'journey.json')),before,'GET must stay read-only');
    const first=await f.call('POST','accept',{expectedRevision:draft.revision});
    assert.equal(first.status,200,JSON.stringify(first.response));
    assert.equal(first.response.workflow.status,'accepted','Retry must repair incomplete acknowledgement, not return ready_for_release forever');
    let metadata=JSON.parse(await fs.readFile(path.join(f.folder,'journey.json'),'utf8'));
    assert.equal(metadata.status,'accepted');assert.deepEqual(metadata.acceptance,{draftRevision:bundle.draftRevision,planHash:bundle.plan.planHash});
    assert.deepEqual(await fs.readFile(path.join(f.folder,'acceptance.json')),bundleBytes,'Do not reissue/rewrite immutable acceptance');
    const second=await f.call('POST','accept',{expectedRevision:draft.revision});assert.equal(second.status,200);
    const trace=await f.journey.trace(id);assert.equal(trace.filter(e=>e.kind==='plan_accepted').length,1,'acknowledgement event must be idempotent');
    assert.deepEqual(await fs.readFile(path.join(f.folder,'acceptance.json')),bundleBytes);
    await f.journey.close();const cold=await f.open();
    assert.equal((await cold.read(id)).status,'accepted');assert.equal((await cold.list())[0].status,'accepted');
    assert.deepEqual(await cold.readAccepted(id),bundle);
    const start=await cold.start(id);assert.equal(start.status,'accepted','start must not run a generation for an accepted artifact');await cold.close();
    report.checks.push(eventExists?'已有接受事件不重复追加；冷读/列表/启动均认同一产物':'完整产物已落盘而元数据确认丢失：显式重试只修确认，不重新审核或生成');
    report.cases.push({name:eventExists?'trace_already_written':'metadata_ack_lost',passed:true});
  }
  const stale=await fixture('stale_artifact',{stale:true});const before=await fs.readFile(path.join(stale.folder,'journey.json'));
  const rejected=await stale.call('POST','accept',{expectedRevision:stale.state.draftRevision});
  assert.equal(rejected.status,409);assert.equal(rejected.response.reason,'ROSTER_DECISION_ACCEPTANCE_STALE_REVISION');
  assert.deepEqual(await fs.readFile(path.join(stale.folder,'journey.json')),before);
  assert.deepEqual(await fs.readFile(path.join(stale.folder,'acceptance.json')),bundleBytes);await stale.journey.close();
  report.checks.push('旧版本产物不被修成当前完成，不重签、不覆盖');report.cases.push({name:'stale_artifact',passed:true});
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
