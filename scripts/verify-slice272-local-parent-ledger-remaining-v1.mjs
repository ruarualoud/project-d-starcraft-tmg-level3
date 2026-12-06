import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),sha=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),env=await read(c.base+'/product-environment.json'),dir=out+'/workspace/decision-workflows/'+c.id;
const report={status:'running',modelCalls:0,checks:[],reusedEvidence:out+'/product-result.json'};let product;
try{
 const before=await read(out+'/attempt-3-workflow.json'),state=await read(dir+'/workflow.json');
 const old=before.work.find(w=>w.id===c.workId),current=state.work.find(w=>w.id===c.workId);
 assert.deepEqual(current.operationState.calls.slice(0,old.operationState.calls.length),old.operationState.calls);
 report.checks.push('All six actual prior calls preserved exactly, including prior engineering failure; no hard-coded five-call count');
 product=await createRosterPlanningProductModuleV1({root:c.root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:out+'/workspace',deliberationFactory:null});
 const cold=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});assert.equal(cold.status,200);
 const after=await read(dir+'/workflow.json');assert.equal(after.work.filter(w=>w.id===c.workId+':construction-after-inquiry-v1').length,1);
 assert.equal(after.work.find(w=>w.id===c.workId).resultRef,current.resultRef);assert.equal(after.draftRef,state.draftRef);
 assert.equal(sha(await fs.readFile(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')),c.originalStateHash);
 report.checks.push('Cold Product preserves saved result and one construction successor; original production bytes unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,1500)};}
finally{await product?.closeDecisionWorkflows();await fs.writeFile(out+'/remaining-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
