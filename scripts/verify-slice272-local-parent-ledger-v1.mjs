import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {prepareRosterAuthorCommandV1,projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterStrategyProgressContractV1,rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import {projectRosterComparisonOwnerCriterionV1} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),sha=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),workspace=out+'/workspace',target=workspace+'/decision-workflows/'+c.id;
const env=await read(c.base+'/product-environment.json'),before=await read(target+'/workflow.json');
const report={status:'running',modelCalls:0,injectedReplies:0,checks:process.argv[3]?.startsWith('remaining')?(await read(out+'/'+(process.argv[3]==='remaining-final'?'attempt-3.json':'attempt-2.json'))).checks:[]};let product,successor,requests=[];
const saved=await read(c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/'+c.requestRef+'.json');
const first=await read(c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/'+c.firstRequestRef+'.json');
const oldAssignment=saved.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const save=()=>fs.writeFile(out+'/product-result.json',JSON.stringify(report,null,2));
const reason='[离线工程注入，非真实模型策略] 返回候选1860矿低于当前1920矿；保留当前军表并结束本次已回答的局部比较。不重复候选审计。全局2000矿目标仍未完成，父级未知仍原样保留，交回下一建设步骤处理。';
const choice={action:'decide',publicReason:reason,reads:[],catalogueQueries:[],newQuestions:[],decision:{disposition:'retain',publicReason:reason,evidenceNumbers:[853,910,911,922],alternatives:['保留当前表，下一建设步骤选择有用修改'],nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,strategicChanges:[],mutation:null}};
try{
 if(!process.argv[3]?.startsWith('remaining')){
 // First normal local return must use the same command, with the ACTUAL parent source.
 const baseFirst={...first,responseFormat:first.authorQuestionState.originalResponseFormat};
 delete baseFirst.authorQuestionState;delete baseFirst.comparisonOwnerCriterionState;delete baseFirst.constructionCommandState;
 const normal=prepareRosterAuthorCommandV1(baseFirst);assert(normal?.strategyRepairState.localParentLedgerVersion===1);
 const parentLedger=first.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.priorAuthorDecision.value.decisions[0].dataQuestions;
 assert.deepEqual(normal.strategyRepairState.retainedQuestionLedger,parentLedger);
 assert(!Object.hasOwn(normal.responseFormat.schema.properties,'questionUpdates'));
 assert(!Object.hasOwn(normal.responseFormat.schema.properties,'questionMerges'));
 assert(normal.responseFormat.schema.properties.newQuestions);
 assert.deepEqual(normal.responseFormat.schema.properties.decision.anyOf[0].properties.disposition.enum,baseFirst.responseFormat.schema.properties.decisions.items.properties.disposition.enum);
 const projected=projectRosterAuthorCommandV1({request:normal,output:choice});assert.deepEqual(projected.errors,[]);
 assert.deepEqual(projected.output.decisions[0].dataQuestions,parentLedger);
 const illicit=projectRosterAuthorCommandV1({request:normal,output:{...choice,questionUpdates:[{questionNumber:1,questionState:{knowledge:'answered_from_sources',decisionRole:'answer_available'},publicReason:'must not overwrite parent',evidenceNumbers:[853]}]}});
 assert(illicit.errors.length,'Parent facts may not be overwritten by local role');
 const newQuestion={question:'[工程注入] 当前局部选择需要的新事实',questionState:{knowledge:'unresolved',decisionRole:'required_for_current_decision'},publicReason:'[工程注入] 明确未得到证明，不替换父账本',evidenceNumbers:[]};
 // Use the registered actual vocabulary, not invented state values.
 const states=normal.promptNodes.find(n=>n.kind==='strategy_semantic_repair').questionStates;
 const unknown=states.find(s=>s.ledgerClassification==='necessary_fact');assert(unknown);
 newQuestion.questionState={knowledge:unknown.knowledge,decisionRole:unknown.decisionRole};
 const appended=projectRosterAuthorCommandV1({request:normal,output:{...choice,newQuestions:[newQuestion]}});assert.deepEqual(appended.errors,[]);
 assert.deepEqual(appended.output.decisions[0].dataQuestions.slice(0,parentLedger.length),parentLedger);assert.equal(appended.output.decisions[0].dataQuestions.length,parentLedger.length+1);
 report.checks.push('Normal local entry uses actual parent source; parent edits rejected; all strategic operations and new local facts retained');await save();
 }
 const config={root:c.root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:workspace,
 deliberationFactory:{availability:()=>({available:true,modelVersion:'offline-local-parent-ledger',paidProvider:false}),createForRun:async()=>({deliberate:async q=>{
  requests.push(q);await fs.writeFile(out+'/request-'+requests.length+'.json',JSON.stringify(q));
  if(q.roleCommunication.workId!==c.workId||report.injectedReplies){successor=q;setTimeout(()=>product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'}).catch(()=>{}),0);throw new RosterWorkflowDispatchPause('Saved successor boundary; no extra correction call.');}
  const assignment=q.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(q.strategyRepairState?.localParentLedgerVersion,1);assert(!q.constructionCommandState);
  assert.equal(assignment.inputs.completionObligations.value.stage,'resolve_construction_inquiry');
  assert(!Object.hasOwn(q.responseFormat.schema.properties,'questionUpdates'));
  const current=structuredClone(assignment.inputs.wholeDraft),expected=structuredClone(oldAssignment.inputs.wholeDraft);
  const deferred=current.value.plan.revisions;assert.equal(deferred.source,'deferred_context');assert.equal(deferred.bodyOmitted,true);
  delete current.value.plan.revisions;delete expected.value.plan.revisions;assert.deepEqual(current,expected);
  assert.deepEqual(assignment.inputs.newFacts0,oldAssignment.inputs.newFacts0);
  assert.deepEqual(q.promptNodes.find(n=>n.kind==='authoritative_decision_facts'),saved.promptNodes.find(n=>n.kind==='authoritative_decision_facts'));
  assert(validate(q.responseFormat.schema,choice).ok);
  const unwrapped=projectRosterComparisonOwnerCriterionV1({request:q,output:choice});assert.deepEqual(unwrapped.errors,[]);
  const compiled=projectRosterAuthorCommandV1({request:{...q,responseFormat:q.comparisonOwnerCriterionState.originalResponseFormat},output:unwrapped.output});assert.deepEqual(compiled.errors,[]);
  assert.deepEqual(compiled.output.decisions[0].dataQuestions,q.strategyRepairState.retainedQuestionLedger);
  await fs.writeFile(out+'/compiled-injection.json',JSON.stringify(compiled));await fs.writeFile(out+'/injection.json',JSON.stringify(choice));
  const progress=q.promptNodes.find(n=>n.kind==='strategy_progress_contract');
  assert(progress.readOnlyParentQuestions?.length);assert.deepEqual(rosterStrategyProgressErrorsV1({contract:progress,decision:compiled.output.decisions[0]}),[]);
  const missing={...compiled.output.decisions[0],dataQuestions:[...compiled.output.decisions[0].dataQuestions,{question:'[工程注入] 新局部必要事实未回答',classification:'necessary_fact',publicReason:'仍需证明',evidenceNumbers:[]}]};
  assert(rosterStrategyProgressErrorsV1({contract:progress,decision:missing}).some(e=>e.code==='strategy_required_work_has_no_next_step'));
  report.injectedReplies++;report.checks.push('Actual correction entry preserves full current Plan and Native facts, defers only revisions, compiles parent ledger without model rewrites');await save();
  return {output:choice,receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,outputHash:hash(choice),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true,usage:{inputUnits:0,outputUnits:0,totalUnits:0}}};
 }})}};
 product=await createRosterPlanningProductModuleV1(config);
 const metadata=await read(workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 await product.decisionJourney.withWorkflowWriter(c.id,async()=>{const run=await product.openDecisionWorkflow({runId:c.id,setup:metadata.seed.setup,candidateInput:metadata.seed.candidateInput});await run.resumeRoleCorrection({workId:c.workId,reason:'Isolated zero-provider engineering gate for the fixed local parent-ledger boundary; original production remains unchanged.'});});
 const start=await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/run'});assert(start.response?.ok,JSON.stringify(start));
 const deadline=Date.now()+180000;while(!successor&&Date.now()<deadline){await new Promise(r=>setTimeout(r,200));const status=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});if(!status.response?.workflow?.running){await fs.writeFile(out+'/stop.json',JSON.stringify(status));break;}}
 await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'});await product.closeDecisionWorkflows();product=null;
 const state=await read(target+'/workflow.json'),work=state.work.find(w=>w.id===c.workId);
 await fs.writeFile(out+'/checkpoint.json',JSON.stringify({revision:state.draftRevision,draftRef:state.draftRef,workStatus:work.status,resultRef:work.resultRef,failure:work.failure,successor:successor?.roleCommunication.workId}));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure));
 assert.equal(successor?.roleCommunication.workId,c.workId+':construction-after-inquiry-v1');
 const next=successor.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(next.inputs.completionObligations.value.stage,'construct_army_and_plan');
 assert(next.inputs.requirements.value.mechanicalBlockers.some(b=>b.code==='requested_mineral_target_unmet'&&b.detail.shortfall===80));
 assert.deepEqual(next.inputs.wholeDraft,oldAssignment.inputs.wholeDraft);
 assert.equal(state.draftRef,c.draftRef);assert.equal(state.draftRevision,15);assert(!state.acceptanceGranted);
 assert.deepEqual(work.operationState.calls.slice(0,before.work.find(w=>w.id===c.workId).operationState.calls.length),before.work.find(w=>w.id===c.workId).operationState.calls);
 report.checks.push('Outer Product reaches construction successor with unchanged Plan, all 5 prior calls, parent unknowns and 80-mineral requirement');await save();
 product=await createRosterPlanningProductModuleV1({...config,deliberationFactory:null});
 const cold=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});assert.equal(cold.status,200);
 const after=await read(target+'/workflow.json');assert.equal(after.work.filter(w=>w.id===c.workId+':construction-after-inquiry-v1').length,1);assert.equal(after.work.find(w=>w.id===c.workId).resultRef,work.resultRef);
 assert.equal(sha(await fs.readFile(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')),c.originalStateHash);
 report.checks.push('Cold Product retains one successor and exact outcome; original workflow bytes unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,2300)};}
finally{await product?.closeDecisionWorkflows();report.requests=requests.map(q=>({role:q.roundKind,workId:q.roleCommunication?.workId}));await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
