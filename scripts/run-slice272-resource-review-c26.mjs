// One isolated real B resource review using the PRODUCT role/core/Provider.
// Original accepted B is a read-only input, never a new generation result.
// No Native experiment, roster mutation, acceptance or battle is permitted.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {assessRosterWorkflowReadinessV1,createRosterWorkflowReviewAssignmentsV1,
  scopeRosterWorkflowResourceReviewV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const sourceAt=process.argv.indexOf('--source-workflow');
const source=sourceAt<0?root+'/build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f'
  :path.resolve(process.argv[sourceAt+1]);
if(!source.startsWith(root+'/build/'))throw Error('REVIEW_SOURCE_MUST_BE_PROJECT_BUILD_WORKFLOW');
const resume=process.argv.indexOf('--resume');
const out=resume<0?await fs.mkdtemp(root+'/build/slice272-resource-review-c26-'):path.resolve(process.argv[resume+1]);
if(!out.startsWith(root+'/build/slice272-resource-review-c26-'))throw Error('ISOLATED_REVIEW_DIRECTORY_REQUIRED');
console.log(JSON.stringify({stage:'created',out,originalBReadOnly:true}));
const originalBytes=await fs.readFile(source+'/workflow.json','utf8'),original=JSON.parse(originalBytes);
const sourceStore=createRosterDecisionWorkflowStoreV1({directory:source});
const isolated=createRosterDecisionWorkflowStoreV1({directory:out+'/workflow'});
const store={...isolated,get:async ref=>{try{return await isolated.get(ref);}catch(e){if(e.code!=='ENOENT')throw e;return sourceStore.get(ref);}}};
const draft=await sourceStore.get(original.draftRef),verdict=await sourceStore.get(draft.builderVerdictRef);
const state={...original,work:[],events:[],reads:[],acceptanceGranted:false};
const jobId=sourceAt<0?'c26:accepted-B:resource-choice-review:source-delivery-v2'
  :'c29:revision-B:resource-choice-review:r'+original.draftRevision;
if(resume<0)await store.save(state);
if(resume<0)await fs.writeFile(out+'/source.json',JSON.stringify({source,draftRef:original.draftRef,revision:original.draftRevision,
  purpose:'Read-only resource review of the explicitly selected real B snapshot; not a new accepted Plan or replayed production',
  originalArtifactsReadThrough:true,originalWorkflowModified:false,nativeCalls:0,battles:0},null,2));
let adapter,stopping=false;process.on('SIGTERM',()=>{stopping=true;});
const totals={inputUnits:0,outputUnits:0,totalUnits:0};let paidCalls=0,unknownCalls=0;
if(resume>=0){
  for(const line of (await fs.readFile(out+'/provider-events.jsonl','utf8')).split('\n').filter(Boolean)){
    const event=JSON.parse(line);
    if(event.type==='round_completed'&&event.paidProviderCall){paidCalls++;for(const k of Object.keys(totals))totals[k]+=event.usage?.[k]??0;}
    if(event.type==='round_failed'&&event.paidProviderCall!==false)unknownCalls++;
  }
  const prior=await fs.readFile(out+'/result.json','utf8');
  await fs.writeFile(out+'/result-before-resume-'+Date.now()+'.json',prior,{flag:'wx'});
}
try{
  adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  const onEvent=async event=>{
    await fs.appendFile(out+'/provider-events.jsonl',JSON.stringify(event)+'\n');
    if(event.type==='round_completed'&&event.paidProviderCall){paidCalls++;for(const k of Object.keys(totals))totals[k]+=event.usage?.[k]??0;}
    if(event.type==='round_failed'&&event.paidProviderCall!==false)unknownCalls++;
  };
  const sessionId='c26-B-resource-review-'+path.basename(out);
  const deliberation=await adapter.factory.createForRun({sessionId,runKind:'roster_workflow_final_review',onEvent,
    control:{paused:()=>stopping,cancelled:()=>false}});
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId,deliberation,shouldStop:()=>stopping,
    onRequest:async request=>fs.appendFile(out+'/requests.jsonl',JSON.stringify(request)+'\n'),
    onReply:async reply=>fs.appendFile(out+'/replies.jsonl',JSON.stringify(reply)+'\n')});
  const core=await createRosterDecisionWorkflowV1({store,execute,shouldStop:()=>stopping});
  // Match PRODUCT construction: validity is derived by inspect(), not stored
  // in workflow.json. Never manufacture current flags or reuse the old job's
  // incomplete inputs. Its paid replies remain immutable in this same ledger.
  const view=await core.inspect();
  const reviewState={...view,work:[]};
  const readiness=assessRosterWorkflowReadinessV1({draft,verdict,state:reviewState});
  let job=createRosterWorkflowReviewAssignmentsV1({state:reviewState,readiness})
    .find(w=>w.reviewDomain==='component_choices');
  if(!job)throw Error('B_RESOURCE_REVIEW_NOT_MECHANICALLY_READY');
  job.id=jobId;
  job=scopeRosterWorkflowResourceReviewV1(job);
  const claims=Object.values(job.inputs).filter(i=>i.source==='evidence').map(i=>i.id);
  for(const section of ['componentPurposes','lossResourceBudget'])
    if(!claims.some(id=>id===`draft:r${view.draftRevision}:plan:${section}`
      ||id.startsWith(`draft:r${view.draftRevision}:plan:${section}:`)))
      throw Error('B_RESOURCE_REVIEW_CLAIM_NOT_DELIVERED:'+section);
  await fs.writeFile(out+'/input-preflight-v2.json',JSON.stringify({jobId,claims,
    resourceFacts:readiness.mechanicalFacts.resourceAllocation,
    validitySource:'product_core_inspect',originalBReadOnly:true},null,2));
  if(!view.work.some(w=>w.id===jobId))await core.dispatch({type:'enqueue',work:[job]});
  while(!stopping){
    const before=await core.inspect(),work=before.work.find(w=>w.id===job.id);
    if(['evidence_ready','needs_repair'].includes(work.status))break;
    // Emergency diagnostic guard only; never turns an unfinished review green.
    if((work.operationState?.calls?.length??0)>=8){stopping=true;break;}
    if(createRosterWorkflowGraphV1(before).canContinue(job.id))
      await core.dispatch({type:'continue_work',workId:job.id});
    const rows=await core.dispatch({type:'run_ready',workIds:[job.id],concurrency:1});
    console.log(JSON.stringify({stage:'advanced',rows}));
    if(!rows.length)break;
  }
  const current=await core.inspect(),work=current.work.find(w=>w.id===job.id);
  const result=work.status==='evidence_ready'?await store.get(work.resultRef):null;
  const report={status:work.status,resultRef:work.resultRef??null,result,failure:work.failure??null,
    paidCalls,unknownCalls,usage:totals,originalBUnchanged:await fs.readFile(source+'/workflow.json','utf8')===originalBytes,
    originalAcceptedPlanReopened:false,armyChanged:false,newPlanAccepted:false,nativeCalls:0,battles:0,trainingTruth:false};
  await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({stage:'finished',out,...report}));
}catch(error){
  await fs.writeFile(out+'/failure.json',JSON.stringify({code:error.code??error.message,paidCalls,unknownCalls,usage:totals},null,2));
  console.error(JSON.stringify({stage:'failed',out,code:error.code??error.message}));process.exitCode=1;
}finally{await adapter?.close();}
