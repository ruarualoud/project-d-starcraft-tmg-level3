// Finish only unexecuted review-coverage/cold-read boundaries. No Provider,
// no repeated candidate queries, no repeated author submit.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),prior=await read(out+'/product-stale-handle-assertion.json'),id=prior.workflowId,env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
const report={...prior,status:'running',priorFailure:prior.error,error:null,providerCalls:0,newNativeQueries:0};let p;
try{
 const input={root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,dataDirectory:out+'/product/workspace',deliberationFactory:null};p=await createRosterPlanningProductModuleV1(input);
 const view=(await p.handle({method:'GET',pathname:prefix+'/workflows/'+id})).response.workflow;const draft=view.draft;
 assert.equal(draft.revision,1);assert.equal(draft.planSynchronization.currentNativeFacts.summary.startingSupply,11);assert(draft.planSynchronization.lastRosterChange.unitChanges.some(u=>u.kind==='added'));
 assert(prior.requests.some(r=>r.role==='roster_workflow_local_teach'));await fs.writeFile(out+'/committed-draft.json',JSON.stringify(draft));
 report.checks.push('原HTTP提交已保存r1/11Supply/新增Marine，且实际派发Teach；旧断言误读另一Run句柄的r0');
 const run=await p.openDecisionWorkflow({runId:id,setup:meta.seed.setup,candidateInput:draft.candidateInput});await run.requestFinalReviews();const s=await run.inspect();
 const inv=s.work.find(w=>w.inputs?.atomicReviewItem?.value?.checkId==='component_facts:selected_inventory');assert(inv);for(const section of ['deploymentConcept','lossResourceBudget','invalidationTriggers'])assert(Object.values(inv.inputs).some(i=>i.id==='draft:r1:plan:'+section));
 await fs.writeFile(out+'/review-boundary.json',JSON.stringify(inv));report.checks.push('新稿实际审核父域与库存子项收到部署/损失/触发原文');
 await p.closeDecisionWorkflows();p=await createRosterPlanningProductModuleV1(input);
 const cold=(await p.handle({method:'GET',pathname:prefix+'/workflows/'+id})).response.workflow;assert.deepEqual(cold.draft.planSynchronization,draft.planSynchronization);assert.equal(cold.draft.planningEntry,'restructure');assert(cold.work.some(w=>w.id===inv.id));
 const original=await read(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json');assert.equal(original.draftRef,c.draftRef);
 report.checks.push('冷恢复保留当前事实、改动、规划选项与审核范围，原r9未改');report.status='passed';report.boundary='工程注入到实际提交/Teach后继与审核排队；未验证真实模型策略或整轮准出';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await p?.closeDecisionWorkflows();await fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
