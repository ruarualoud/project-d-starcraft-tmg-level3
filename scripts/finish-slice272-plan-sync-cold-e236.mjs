import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),r=await read(out+'/product-array-scope-assertion.json'),c=await read(out+'/case.json'),env=await read(c.base+'/product-environment.json'),base=out+'/product/workspace/decision-workflows/'+r.workflowId,s=await read(base+'/workflow.json'),d=await read(base+'/artifacts/'+s.draftRef+'.json');let p;
try{const inv=s.work.find(w=>w.inputs?.atomicReviewItem?.value?.checkId==='component_facts:selected_inventory');
 const actual=Object.values(inv.inputs).filter(i=>i.id?.startsWith('draft:r1:plan:invalidationTriggers:'));assert.equal(actual.length,d.plan.invalidationTriggers.length);
 r.checks.push('触发条件按原生逐项分块送达，数量与当前Plan一致；不是缺少整数组');
 p=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,dataDirectory:out+'/product/workspace',deliberationFactory:null});
 const cold=(await p.handle({method:'GET',pathname:prefix+'/workflows/'+r.workflowId})).response.workflow;assert.deepEqual(cold.draft.planSynchronization,d.planSynchronization);assert.equal(cold.draft.planningEntry,'restructure');assert(cold.work.some(w=>w.id===inv.id));assert.equal((await read(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')).draftRef,c.draftRef);
 r.checks.push('未重发任何提交或查询，产品冷读保留新事实/差异/入口/审核范围，原r9未改');r.status='passed';r.error=null;r.boundary='真实Native候选与HTTP注入提交/Teach后继/审核范围/冷恢复；不是模型策略准出';
}catch(e){r.status='failed';r.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await p?.closeDecisionWorkflows();await fs.writeFile(out+'/product.json',JSON.stringify(r,null,2));console.log(JSON.stringify({status:r.status,checks:r.checks,error:r.error}));}
