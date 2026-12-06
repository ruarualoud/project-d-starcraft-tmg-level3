import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex'),c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const report={checks:[],providerCalls:0,status:'running'};let product;
try{
 const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),old=original.work.find(w=>w.id===c.workId);
 const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
 const links=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 await links(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await links(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 const journeyDir=workspace+'/decision-product-journeys/'+c.id;await fs.mkdir(journeyDir,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDir+'/journey.json');
 const env=await read(c.base+'/product-environment.json');
 const input={root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:workspace,referenceArmyRecipes:env.referenceArmyRecipes,
  deliberationFactory:{availability:()=>({available:true,modelVersion:'offline',paidProvider:false}),createForRun:async()=>({deliberate:async request=>{
   assert.notEqual(request.roleCommunication.workId,c.workId,'Do not purchase another extraction');
   await fs.writeFile(out+'/successor-request.json',JSON.stringify(request));throw new RosterWorkflowDispatchPause('e235-unrelated-provider-paused');}})}};
 product=await createRosterPlanningProductModuleV1(input);
 const http=async(method,suffix,body)=>{const r=await product.handle({method,pathname:prefix+suffix,...(body?{body}:{})});assert(r.response?.ok,JSON.stringify(r));return r.response;};
 await http('POST','/workflows/'+c.id+'/run');const start=Date.now();let current,state;
 while(Date.now()-start<120000){await new Promise(r=>setTimeout(r,400));current=(await http('GET','/workflows/'+c.id)).workflow;state=await read(isolated+'/workflow.json');if(state.work.find(w=>w.id===old.atomicReviewParentId)?.resultRef||!current.running)break;}
 await product.closeDecisionWorkflows();product=null;
 state=await read(isolated+'/workflow.json');const after=state.work.find(w=>w.id===c.workId),parent=state.work.find(w=>w.id===old.atomicReviewParentId);
 await fs.writeFile(out+'/product-boundary.json',JSON.stringify({current,after,parent,draftRef:state.draftRef}));
 assert.equal(after.status,'evidence_ready',JSON.stringify(after.failure));assert.notEqual(after.resultRef,old.resultRef);
 assert.equal(after.inventoryInterpretationHistory.length,1);assert.deepEqual(after.operationState.calls,old.operationState.calls);
 const result=await read(isolated+'/artifacts/'+after.resultRef+'.json');assert.equal(result.value.checks[0].verdict,'supported');
 assert.equal(result.value.inventoryVerification.comparisonVersion,7);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 assert(parent.resultRef,'outer Product must consume the repaired child into its parent');
 const aggregate=await read(isolated+'/artifacts/'+parent.resultRef+'.json');assert.equal(aggregate.value.checks.find(x=>x.checkId==='component_facts:selected_inventory').verdict,'supported');
 report.checks.push('HTTP run automatically reuses original extraction and aggregates the corrected Native comparison');
 report.draftRevision=state.draftRevision;report.replyRef=c.replyRef;
 await fs.writeFile(out+'/consumed-result.json',JSON.stringify(result));await fs.writeFile(out+'/parent-result.json',JSON.stringify(aggregate));
 product=await createRosterPlanningProductModuleV1({...input,deliberationFactory:null});const cold=(await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id})).response.workflow;
 assert.equal(cold.draftRevision,state.draftRevision);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));
 const coldState=await read(isolated+'/workflow.json');assert.equal(coldState.work.find(w=>w.id===c.workId).resultRef,after.resultRef);assert.deepEqual(coldState.work.find(w=>w.id===c.workId).operationState.calls,old.operationState.calls);
 report.checks.push('cold product retains unchanged army/Plan, corrected audit and original paid history');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{if(product)await product.closeDecisionWorkflows();await fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
