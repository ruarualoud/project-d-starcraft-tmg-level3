// Concrete D paid-output failure. Same product role/core, no live Provider or Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash,canonicalStarcraftTmgJson} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {projectRosterCurrentReceiptReadViewV1} from '../packages/roster-strategist/roster-workflow-receipt-view-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-receipt-boundary-e6-'));
const bytes=await fs.readFile(source+'/workflow.json'),saved=JSON.parse(bytes),work=saved.work.at(-1);
const get=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const call=work.operationState.calls.at(-1),paid=await get(call.replyRef),request=await get(call.requestRef);
const entries=saved.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>saved.scope[k]===v)?'current':'stale'}));
const original=await get(entries[1049].artifactRef),oldView=await get(entries[1050].artifactRef);
const conclusion=paid.output.command.conclusion;
const check=conclusion=>verifyRosterNativeFactsV1({conclusion,required:true,lookup:n=>entries[n-1],
  lookupById:id=>entries.find(e=>e.id===id),readArtifact:get,isRead:()=>true,currentScope:saved.scope});
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  sourceReply:call.replyRef,scriptedReplies:0,trainingTruth:false};
let captures=[];
if(process.argv[2]==='--continue-saved'){
  await continueSavedProduct(path.resolve(process.argv[3]));
  process.exit(process.exitCode??0);
}
const previous=process.argv[2]?JSON.parse(await fs.readFile(process.argv[2],'utf8')):null;
const subset=copy(conclusion);subset.nativeFacts=subset.nativeFacts.filter(f=>['/budgetBranchScope','/nextPage'].includes(f.pointer));
try{
  if(previous?.checks.length){report.checks.push(...previous.checks);report.passedPrefixReusedFrom=process.argv[2];}else{
  const rejected=await check(conclusion);
  assert.ok(rejected.errors.some(e=>e.code==='native_fact_receipt_view_metadata'&&e.pointer==='/budgetBranchDirectory'));
  const nav=rejected.errors.find(e=>e.pointer==='/budgetBranchDirectory').sourceNavigation;
  assert.equal(nav.citationContract?.version,1,'actual D directory rejection must deliver source-owned field classification, not generic section guesses');
  assert.equal(nav.citationContract.fields.find(f=>f.viewPointer==='/budgetBranchDirectory').kind,'navigation_directory');
  assert.equal(nav.citationContract.fields.find(f=>f.viewPointer==='/status').nativeFactEligible,false);
  assert.deepEqual(nav.citationContract.fields.find(f=>f.viewPointer==='/budgetBranchDirectory').sourcePointers,['/receipt/branches']);
  const current=projectRosterCurrentReceiptReadViewV1({view:oldView,source:original,sourceArtifactRef:entries[1049].artifactRef});
  assert.deepEqual(current.citationContract,nav.citationContract);
  assert.equal(oldView.citationContract,undefined,'saved original not rewritten');
  const exact=await check(subset);assert.deepEqual(exact.errors,[]);assert.equal(exact.facts.length,2);
  const wrong=copy(subset);wrong.nativeFacts[0].expectedValueJson='{}';
  assert((await check(wrong)).errors.some(e=>e.code==='native_fact_value_mismatch'));
  report.checks.push('actual metadata rejected; exact aliases resolve; wrong values remain rejected; immutable view unchanged');
  }
  const grant=projectRosterWorkflowFeedbackRecoveryV1({work,reply:paid,request});
  assert.equal(grant?.repairKind,'receipt_projection_citation_contract');
  assert.equal(grant.additionalInvalidResultLimit,1);assert.equal(grant.historyReset,false);
  let state=copy(saved);const memory=new Map();
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);await fs.writeFile(out+'/workflow.json',JSON.stringify(state));},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,copy(value));await fs.mkdir(out+'/artifacts',{recursive:true});await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));return ref;}};
  const corrected=copy(paid.output);corrected.publicReason='工程注入：选择已保存原件字段，不把展示目录或完成元数据当原生事实。';
  corrected.command.conclusion.nativeFacts=[
    {evidenceNumber:1050,pointer:'/receipt/schema',expectedValueJson:JSON.stringify(original.receipt.schema),purpose:'原生Builder分支回执类型'},
    {evidenceNumber:1050,pointer:'/receipt/branches',expectedValueJson:JSON.stringify(original.receipt.branches),purpose:'原件中的实际分支和条件'},
    ...copy(subset.nativeFacts)];
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'e6-offline',deliberation:{deliberate:async req=>{
    report.scriptedReplies++;captures.push(req);assert(report.scriptedReplies<=2);
    if(report.scriptedReplies===1)assert(req.promptNodes.find(n=>n.kind==='local_contract_feedback').errors.every(e=>e.sourceNavigation?.citationContract?.version===1));
    return {output:corrected,receipt:{fixture:true,contextHash:req.contextHash,roundKind:req.roundKind,
      sessionId:req.sessionId,roundIndex:req.roundIndex,outputHash:hash(corrected)}};
  }}});
  const input=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const core=await createRosterDecisionWorkflowV1({store,execute:(assignment,control)=>executor({
    ...assignment,inputs:{...input.inputs,...assignment.inputs}},control)});
  await core.dispatch({type:'resume_role_correction',workId:work.id,reason:'Offline single-step after concrete source-owned citation contract fix; no reset.'});
  await core.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
  let after=state.work.find(w=>w.id===work.id),result=await store.get(after.resultRef);
  if(after.status==='needs_model_choice'){
    assert.equal(result.value.status,'evidence_reads_pending_recheck','only the actual source-read handoff may require rechecking the saved reply');
    assert.ok(!after.failure);
    report.readDelivery=result.value;
    // Product Run.advance calls continue_work before run_ready. The core alone
    // never treats needs_model_choice as runnable; mirror that exact boundary.
    await core.dispatch({type:'continue_work',workId:work.id});
    await core.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
    after=state.work.find(w=>w.id===work.id);result=await store.get(after.resultRef);
  }
  assert.equal(after.status,'evidence_ready',JSON.stringify({failure:after.failure,errors:after.operationState.correction?.errors}));
  assert.equal(result.value.experimentConclusion.verifiedNativeFacts.length,4);
  assert.equal(after.operationState.calls.length,work.operationState.calls.length+report.scriptedReplies);
  assert.equal(state.draftRef,saved.draftRef);assert.equal(state.acceptanceGranted,false);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply:paid,request:captures[0]}),null);
  await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('cold load must not dispatch')});
  report.checks.push('same core consumes explicit corrected selection; history/draft retained; no approval; cold load no replay; exception cannot renew');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/requests.json',JSON.stringify(captures,null,2));
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));

async function continueSavedProduct(previousDirectory){
  const checkpointBytes=await fs.readFile(previousDirectory+'/workflow.json'),checkpoint=JSON.parse(checkpointBytes);
  const target=checkpoint.work.find(w=>w.id===work.id),prior=JSON.parse(await fs.readFile(previousDirectory+'/result.json','utf8'));
  assert.equal(target.status,'needs_model_choice');assert.equal(target.operationState.evidenceDelivery?.conclusionAccepted,false);
  const sourceRun=path.dirname(path.dirname(path.dirname(source)));
  const environment=JSON.parse(await fs.readFile(sourceRun+'/product-environment.json','utf8'));
  const runId='e6-receipt-parent-continuation',dataDirectory=out+'/workspace',directory=dataDirectory+'/decision-workflows/'+runId;
  await fs.mkdir(directory+'/artifacts',{recursive:true});await fs.writeFile(directory+'/workflow.json',checkpointBytes);
  // Immutable content-addressed closure: neither a new historical run nor a
  // duplicate history copy. Hard links only; every reference is an existing file.
  const origins=new Map();
  for(const base of [source+'/artifacts',previousDirectory+'/artifacts'])
    for(const name of await fs.readdir(base))if(/^[a-f0-9]{64}\.json$/.test(name))origins.set(name.slice(0,64),base+'/'+name);
  const linked=new Set(),normalizedFixtureArtifacts=[],queue=[...new Set(checkpointBytes.toString().match(/[a-f0-9]{64}/g)??[])];
  while(queue.length){const ref=queue.pop();if(linked.has(ref)||!origins.has(ref))continue;
    linked.add(ref);const file=origins.get(ref),body=await fs.readFile(file,'utf8');
    if(createHash('sha256').update(body).digest('hex')===ref)await fs.link(file,directory+'/artifacts/'+ref+'.json');
    else{
      // The old in-memory fixture addressed canonical JSON but wrote ordinary
      // JSON. Repair ONLY its export encoding in this new copy; no ref, value,
      // original file or production-store integrity rule changes.
      assert.ok(file.startsWith(previousDirectory+'/artifacts/'));
      const canonical=canonicalStarcraftTmgJson(JSON.parse(body));
      assert.equal(createHash('sha256').update(canonical).digest('hex'),ref);
      await fs.writeFile(directory+'/artifacts/'+ref+'.json',canonical);
      normalizedFixtureArtifacts.push(ref);
    }
    for(const next of new Set(body.match(/[a-f0-9]{64}/g)??[]))if(origins.has(next)&&!linked.has(next))queue.push(next);
  }
  await fs.mkdir(dataDirectory+'/laboratory-sources',{recursive:true});
  for(const name of await fs.readdir(sourceRun+'/workspace/laboratory-sources'))
    await fs.link(sourceRun+'/workspace/laboratory-sources/'+name,dataDirectory+'/laboratory-sources/'+name);
  // Reuse the actual product's completed source preparation from the failed
  // boundary attempt. These are immutable roots, not successful role results.
  if(process.argv[4])for(const name of await fs.readdir(path.resolve(process.argv[4]))){
    const existing=dataDirectory+'/laboratory-sources/'+name,file=path.resolve(process.argv[4],name);
    try{await fs.access(existing);}catch(error){if(error.code!=='ENOENT')throw error;await fs.link(file,existing);}
  }
  const read=ref=>fs.readFile(directory+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
  const confirmation=await read(target.operationState.evidenceDelivery.originalReplyRef);
  let calls=0,stop=false,product;
  const result={status:'running',checks:[],continuedFrom:previousDirectory,
    reusedPassedPrefix:prior.passedPrefixReusedFrom,providerCalls:0,scriptedConfirmations:0,
    nativeQueryCalls:0,productionWrites:0,trainingTruth:false,hardlinkedArtifacts:linked.size-normalizedFixtureArtifacts.length,
    normalizedFixtureArtifacts,
    actualEntry:'Product Module -> openDecisionWorkflow -> Run.advance -> core/role -> synchronize'};
  const factory={createForRun:async()=>({deliberate:async req=>{
    captures.push(copy(req));calls++;assert.equal(calls,1,'only the pending confirmation, no new audit/strategy model calls');
    const assignment=req.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    assert.equal(assignment.workId,target.id);assert.equal(assignment.role,'roster_workflow_experiment_planner');
    const output=copy(confirmation.output);
    // The actual product intentionally delivers a navigation view for the
    // 17 KiB complete branch array. A directory read is not that whole array.
    // This explicit injected confirmation selects one already-delivered exact
    // alias; do not weaken read coverage or auto-approve the entire candidate.
    output.command.conclusion.nativeFacts[1]={evidenceNumber:1051,
      pointer:'/budgetBranchDirectory/0/mineralSpent',
      expectedValueJson:JSON.stringify(original.receipt.branches[0].mineralSpent),
      purpose:'工程注入仅引用已交付的首个候选确切成本；不声称整份候选军表已读或被采用'};
    stop=true;
    return {output,receipt:{providerKind:'offline_saved_confirmation',paidProviderCall:false,trainingTruth:false,
      contextHash:req.contextHash,roundKind:req.roundKind,sessionId:req.sessionId,roundIndex:req.roundIndex,outputHash:hash(output)}};
  }})};
  const make=()=>createRosterPlanningProductModuleV1({root,dataDirectory,fixtureRoot:environment.fixtureRoot,
    mapConfiguration:environment.mapConfiguration,referenceArmyRecipes:environment.referenceArmyRecipes,deliberationFactory:factory});
  try{
    product=await make();let run=await product.openDecisionWorkflow({runId,setup:environment.setup,shouldStopReadQuery:()=>stop});
    await run.advance({concurrency:1});
    let after=JSON.parse(await fs.readFile(directory+'/workflow.json','utf8')),finished=after.work.find(w=>w.id===target.id);
    assert.equal(finished.status,'evidence_ready',JSON.stringify({status:finished.status,failure:finished.failure,errors:finished.operationState?.correction?.errors}));
    const answer=await read(finished.resultRef);assert.equal(answer.value.experimentConclusion.verifiedNativeFacts.length,4);
    assert.equal(finished.operationState.calls.length,target.operationState.calls.length+1);
    assert.equal(after.draftRef,checkpoint.draftRef);assert.equal(after.acceptanceGranted,false);
    const reviews=after.work.filter(w=>w.experimentSourceReviewOf===target.id);
    assert.ok(reviews.length,'answered fact must enter independent source/coverage review, not directly approve author or Plan');
    assert.ok(reviews.every(w=>w.status!=='evidence_ready'));
    const newToolDispatch=after.events.slice(checkpoint.events.length).filter(e=>e.type==='dispatch'
      &&after.work.find(w=>w.id===e.workId)?.role==='roster_workflow_tool');
    assert.deepEqual(newToolDispatch,[],'no Builder or completed Native replay');
    result.checks.push('actual Product Run consumes saved-read confirmation and preserves four exact facts',
      'parent schedules independent source/coverage review; no Plan/army mutation or release',
      'no completed Builder/Native query replay');
    result.nextReviews=reviews.map(w=>({id:w.id,role:w.role,status:w.status}));
    result.resultRef=finished.resultRef;
    await product.closeDecisionWorkflows();product=await make();
    run=await product.openDecisionWorkflow({runId,setup:environment.setup,shouldStopReadQuery:()=>true});
    const cold=JSON.parse(await fs.readFile(directory+'/workflow.json','utf8'));
    assert.equal(cold.work.find(w=>w.id===target.id).resultRef,finished.resultRef);
    assert.equal(cold.draftRef,checkpoint.draftRef);assert.equal(calls,1);
    assert.deepEqual(cold.work.filter(w=>w.experimentSourceReviewOf===target.id).map(w=>w.id),reviews.map(w=>w.id));
    result.checks.push('cold product open preserves same answer/review queue without another confirmation');result.status='passed';
  }catch(e){result.status='failed';result.error={message:e.message,stack:e.stack?.split('\n').slice(0,8)};process.exitCode=1;}
  finally{await product?.closeDecisionWorkflows();}
  result.scriptedConfirmations=calls;
  assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
  assert.deepEqual(await fs.readFile(previousDirectory+'/workflow.json'),checkpointBytes);
  await fs.writeFile(out+'/requests.json',JSON.stringify(captures,null,2));
  await fs.writeFile(out+'/result.json',JSON.stringify(result,null,2));console.log(JSON.stringify({out,...result}));
}
