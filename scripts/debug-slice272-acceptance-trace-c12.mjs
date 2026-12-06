// P6 concrete edge of acceptance acknowledgement: an unrelated/truncated JSONL
// row must not make an already durable accepted artifact unrecoverable. Preserve
// raw log bytes and expose missing records; never synthesize their contents.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterPlanningWorkspaceHttpAdapterV1} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const prior=path.join(root,'build/slice272-review-publication-c12-8LZdXT');
const bundleBytes=await fs.readFile(path.join(prior,'offline-acceptance.json')),bundle=JSON.parse(bundleBytes),id=bundle.workflowId;
const state=JSON.parse(await fs.readFile(path.join(prior,'workflow/workflow.json'),'utf8'));
const sources=[path.join(prior,'workflow'),...['slice272-convergence-c11-product-review-i1h3Bt','slice272-convergence-c09-review-reuse-eTsmMS']
  .map(n=>path.join(root,'build',n,'workflow'))];
async function get(ref){for(const source of sources)try{return JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));}
  catch(error){if(error.code!=='ENOENT')throw error;}throw Error('Missing exact saved fixture '+ref);}
const draft=await get(state.draftRef),output=await fs.mkdtemp(path.join(root,'build/slice272-acceptance-trace-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,scope:'Offline durable-acceptance/log recovery; no strategy approval'};
const existingEvent={kind:'plan_accepted',draftRevision:bundle.draftRevision,planHash:bundle.plan.planHash};
const created=JSON.stringify({kind:'created',testOnly:true});
const cases=[
  {name:'partial_tail',bytes:created+'\n{"kind":"plan_acc',faults:1},
  {name:'bad_middle_existing_acceptance',bytes:created+'\n{"kind":BROKEN}\n'+JSON.stringify(existingEvent)+'\n',faults:1},
  {name:'complete_tail_without_newline',bytes:created,faults:0},
];
try{
  for(const scenario of cases){
    const directory=path.join(output,scenario.name),folder=path.join(directory,id);await fs.mkdir(folder,{recursive:true});
    await fs.writeFile(path.join(folder,'journey.json'),JSON.stringify({schema:'roster_decision_product_job_v1',workflowId:id,status:'ready_for_release',failure:null,
      seed:{setup:{sideKey:draft.candidateInput.sideKey},mode:draft.mode,candidateInput:draft.candidateInput,provenance:draft.provenance},
      createdAt:'2026-10-27T00:00:00.000Z',progress:{draftRevision:draft.revision}}));
    await fs.writeFile(path.join(folder,'acceptance.json'),bundleBytes);await fs.writeFile(path.join(folder,'trace.jsonl'),scenario.bytes);
    const run={inspect:async()=>structuredClone(state),currentDraft:async()=>structuredClone(draft),readArtifact:get,
      finalAssessment:async()=>assert.fail('No repeated audit'),archiveConditionalConclusion:async()=>assert.fail('No repeated archive')};
    const journey=await createRosterDecisionProductJourneyV1({directory,openWorkflow:async()=>run,liveAvailable:()=>true,
      prepareSeed:async()=>assert.fail('No workflow initialization')});
    const http=createRosterPlanningWorkspaceHttpAdapterV1({service:{descriptor:()=>({}),startPlanning:async()=>assert.fail('No legacy generation')},decisionJourney:journey});
    const call=(method,action='',body={})=>http.handle({method,pathname:'/starcraft-tmg-level3/roster-planning/v1/workflows/'+id+(action?'/'+action:''),body});
    const first=await call('POST','accept',{expectedRevision:draft.revision});
    assert.equal(first.status,200,scenario.name+': '+JSON.stringify(first.response));assert.equal(first.response.workflow.status,'accepted');
    assert.deepEqual(await fs.readFile(path.join(folder,'acceptance.json')),bundleBytes);
    const log=await fs.readFile(path.join(folder,'trace.jsonl'),'utf8');assert.ok(log.startsWith(scenario.bytes),'never remove/replace old log bytes');
    let trace=await journey.trace(id);assert.equal(trace.filter(e=>e.kind==='created').length,1);
    assert.equal(trace.filter(e=>e.kind==='plan_accepted').length,1,'must recover exactly one valid acceptance event');
    assert.equal(trace.filter(e=>e.kind==='trace_record_unreadable').length,scenario.faults,'visible diagnostic, not an invented recovered event');
    for(const row of trace.filter(e=>e.kind==='trace_record_unreadable')){
      assert.ok(Number.isSafeInteger(row.lineNumber));assert.ok(row.byteLength>0);assert.equal(row.contentRecovered,false);assert.equal(row.rawText,undefined);
    }
    const before=await fs.readFile(path.join(folder,'trace.jsonl'));await journey.trace(id);
    assert.deepEqual(await fs.readFile(path.join(folder,'trace.jsonl')),before,'reading diagnostics cannot edit history');
    assert.equal((await call('POST','accept',{expectedRevision:draft.revision})).status,200);
    trace=await journey.trace(id);assert.equal(trace.filter(e=>e.kind==='plan_accepted').length,1);
    await journey.close();report.checks.push({case:scenario.name,passed:true,oldBytesPreserved:true,visibleUnreadableRows:scenario.faults});
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
