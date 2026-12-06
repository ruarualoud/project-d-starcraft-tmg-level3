import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),sha=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),workspace=out+'/workspace',target=workspace+'/decision-workflows/'+c.id;
const env=await read(c.base+'/product-environment.json'),report={status:'running',modelCalls:0,nativeQueries:0,injectedReplies:0,checks:[]};
let product,successor,requests=[],backgroundRead=null;
if(process.argv[3]==='remaining'){report.injectedReplies=1;backgroundRead=(await read(out+'/read-delivery.json')).read;report.reusedChecks='first request material partition and completed background read from attempt1';}
const originalRequest=await read(c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/'+c.requestRef+'.json');
const originalAssignment=originalRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const save=()=>fs.writeFile(out+'/product-result.json',JSON.stringify(report,null,2));
try {
 const config={root:c.root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:workspace,
  deliberationFactory:{availability:()=>({available:true,modelVersion:'offline-construction-return',paidProvider:false}),createForRun:async()=>({deliberate:async q=>{
   requests.push(q);await fs.writeFile(out+'/request-'+requests.length+'.json',JSON.stringify(q));
   const workId=q.roleCommunication.workId;
   if(workId!==c.workId||report.injectedReplies>=2){
    successor=q;setTimeout(()=>product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'}).catch(()=>{}),0);
    throw new RosterWorkflowDispatchPause('Stop at the real successor; never loop correction in this gate.');
   }
   const assignment=q.promptNodes.find(n=>n.kind==='workflow_role_assignment');
   assert.equal(assignment.inputs.completionObligations.value.stage,'resolve_construction_inquiry');
   assert(assignment.inputs.constructionInquiryScope);
   assert(!q.constructionCommandState,'Local retain must be available; no global nextStep obligation.');
   assert.equal(q.constructionInquiryContextVersion,1);
   assert.deepEqual(assignment.inputs.wholeDraft,originalAssignment.inputs.wholeDraft);
   assert.deepEqual(assignment.inputs.newFacts0,originalAssignment.inputs.newFacts0);
   assert.deepEqual(q.promptNodes.find(n=>n.kind==='authoritative_decision_facts'),originalRequest.promptNodes.find(n=>n.kind==='authoritative_decision_facts'));
   for(const key of ['budgetOptions','currentBudgetOptions','tools','currentToolCapabilities'])assert.equal(assignment.inputs[key].source,'deferred_context');
   if(!report.injectedReplies){
    backgroundRead=assignment.inputs.currentToolCapabilities;
    const output={action:'read',publicReason:'[离线注入] 读取已延迟的工具能力原文，验证同一reader能恢复精确材料；不执行规则或新实验。',reads:[{evidenceNumber:backgroundRead.evidenceNumber,pointer:backgroundRead.pointer}],catalogueQueries:[],questionUpdates:[],newQuestions:[],decision:null};
    assert(validate(q.responseFormat.schema,output).ok);
    report.firstRequestChars=JSON.stringify(q).length;report.oldRequestChars=JSON.stringify(originalRequest).length;
    report.injectedReplies++;await save();
    return {output,receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,outputHash:hash(output),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true,usage:{inputUnits:0,outputUnits:0,totalUnits:0}}};
   }
   const rows=q.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
   const delivered=rows.find(r=>r.evidenceNumber===backgroundRead.evidenceNumber&&r.pointer===backgroundRead.pointer+'/value/schema');
   await fs.writeFile(out+'/read-delivery.json',JSON.stringify({read:backgroundRead,rows}));
   assert(delivered,'Deferred body must return through real product reader');
   assert.deepEqual(delivered.value,originalAssignment.inputs.currentToolCapabilities.value.schema);
   assert(rows.filter(r=>r.evidenceNumber===backgroundRead.evidenceNumber).every(r=>r.requestedPointer===backgroundRead.pointer));
   report.checks.push('Current full Plan/Native facts unchanged; requested background returns exact schema leaf through product paged reader, not a fabricated full-body read');
   const reason='[离线工程注入，非真实模型策略] 已返回的同一替换候选1860矿低于当前1920矿；此处保留当前候选并结束已回答的局部比较。不重复该候选审计。全局2000矿目标仍未完成，交回下一建设步骤，未声称军表已完成。';
   const output={action:'decide',publicReason:reason,reads:[],catalogueQueries:[],questionUpdates:[{questionNumber:1,questionState:{knowledge:'answered_from_sources',decisionRole:'answer_available'},publicReason:'[离线工程注入] 当前是否达到2000矿的事实已经回答：Native当前1920，未达到。否定答案不是未知；仍需下一建设步骤补80。',evidenceNumbers:[853]}],newQuestions:[],
    decision:{disposition:'retain',publicReason:reason,evidenceNumbers:[853,910,911,922],alternatives:['保持当前候选，下一建设步骤另选有用修改'],
     nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,strategicChanges:[],mutation:null}};
   const checked=validate(q.responseFormat.schema,output);
   await fs.writeFile(out+'/injection-validation.json',JSON.stringify(checked));
   assert(checked.ok,JSON.stringify(checked));
   await fs.writeFile(out+'/injection.json',JSON.stringify(output));report.injectedReplies++;await save();
   return {output,receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,
    outputHash:hash(output),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true,usage:{inputUnits:0,outputUnits:0,totalUnits:0}}};
  }})}};
 product=await createRosterPlanningProductModuleV1(config);
 const start=await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/run'});assert(start.response?.ok,JSON.stringify(start));
 const deadline=Date.now()+180000;
 while(!successor&&Date.now()<deadline){await new Promise(r=>setTimeout(r,200));const status=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});if(!status.response?.workflow?.running){await fs.writeFile(out+'/stop.json',JSON.stringify(status));break;}}
 await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'});await product.closeDecisionWorkflows();product=null;
 const state=await read(target+'/workflow.json'),work=state.work.find(w=>w.id===c.workId);
 await fs.writeFile(out+'/checkpoint.json',JSON.stringify({revision:state.draftRevision,draftRef:state.draftRef,workStatus:work.status,resultRef:work.resultRef,failure:work.failure,successor:successor?.roleCommunication.workId}));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure));
 assert.equal(successor?.roleCommunication.workId,c.workId+':construction-after-inquiry-v1','Outer Journey must actually request the unfinished construction successor.');
 const next=successor.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(next.inputs.completionObligations.value.stage,'construct_army_and_plan');
 assert(next.inputs.requirements.value.mechanicalBlockers.some(b=>b.code==='requested_mineral_target_unmet'&&b.detail.shortfall===80));
 assert(next.inputs.wholeDraft);assert.equal(state.draftRef,c.draftRef);assert.equal(state.draftRevision,15);assert(!state.acceptanceGranted);
 assert(!successor.constructionInquiryContextVersion,'Next construction owns its full material, not the local inquiry view');
 assert.equal(state.work.find(w=>w.id===c.workId).operationState.calls.slice(0,3).length,3);
 await fs.writeFile(out+'/consumed-checkpoint.json',JSON.stringify({revision:state.draftRevision,workId:c.workId,resultRef:work.resultRef,nextWork:successor.roleCommunication.workId}));
 report.checks.push('Product scoped local retention reaches actual construction request with unchanged full Plan, saved sources and 80-mineral obligation');
 await save();
 product=await createRosterPlanningProductModuleV1({...config,deliberationFactory:null});
 const cold=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});assert.equal(cold.status,200);
 const after=await read(target+'/workflow.json');
 assert.equal(after.work.filter(w=>w.id===c.workId+':construction-after-inquiry-v1').length,1);
 assert.equal(after.draftRef,c.draftRef);assert.equal(after.work.find(w=>w.id===c.workId).resultRef,work.resultRef);
 assert.equal(sha(await fs.readFile(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')),c.originalStateHash);
 report.checks.push('Cold Product retains one successor and paid/failure history; original checkpoint unchanged');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,2000)};}
finally{await product?.closeDecisionWorkflows();report.requests=requests.map(q=>({role:q.roundKind,workId:q.roleCommunication?.workId}));await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
