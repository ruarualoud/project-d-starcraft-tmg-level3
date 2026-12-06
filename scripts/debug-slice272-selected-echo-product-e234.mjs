import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex'),c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const report={checks:[],providerCalls:0,status:'running'};let product,captured;
try{
 const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),old=original.work.find(w=>w.id===c.target),replyRef=old.operationState.calls.at(-1).replyRef;
 const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
 const links=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 await links(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await links(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 const journeyDir=workspace+'/decision-product-journeys/'+c.id;await fs.mkdir(journeyDir,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDir+'/journey.json');
 const env=await read(c.base+'/product-environment.json');
 const input={root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:workspace,referenceArmyRecipes:env.referenceArmyRecipes,
  deliberationFactory:{availability:()=>({available:true,modelVersion:'offline',paidProvider:false}),createForRun:async()=>({deliberate:async request=>{
   captured=request;await fs.writeFile(out+'/successor-request.json',JSON.stringify(request));throw new RosterWorkflowDispatchPause('e234-successor-captured');}})}};
 product=await createRosterPlanningProductModuleV1(input);
 const http=async(method,suffix,body)=>{const r=await product.handle({method,pathname:prefix+suffix,...(body?{body}:{})});assert(r.response?.ok,JSON.stringify(r));return r.response;};
 await http('POST','/workflows/'+c.id+'/run');const start=Date.now();let current;
 while(!captured&&Date.now()-start<300000){await new Promise(r=>setTimeout(r,400));current=(await http('GET','/workflows/'+c.id)).workflow;if(!current.running)break;}
 await product.closeDecisionWorkflows();product=null;
 const state=await read(isolated+'/workflow.json'),after=state.work.find(w=>w.id===c.target),draft=await read(isolated+'/artifacts/'+state.draftRef+'.json');
 await fs.writeFile(out+'/product-boundary.json',JSON.stringify({current,after,draftRef:state.draftRef,revision:state.draftRevision}));
 assert.equal(state.draftRevision,original.draftRevision+1,JSON.stringify({status:current?.status,failure:current?.lastFailure}));
 assert.deepEqual(after.operationState.calls,old.operationState.calls);assert(after.failureHistory.some(h=>h.failure.code==='ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED'));
 assert.equal(draft.candidateInput.units.length,7);assert(draft.history.at(-1).rosterBranchSelection.selectionEcho.fields.length>0);
 assert(captured,'no actual successor request');assert.notEqual(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,c.target);
 report.checks.push('HTTP run reuses paid reply, commits exact candidate+Plan and reaches successor');
 report.revision=state.draftRevision;report.paidReplyRef=replyRef;report.successorRole=captured.roundKind;
 product=await createRosterPlanningProductModuleV1({...input,deliberationFactory:null});const cold=(await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id})).response.workflow;
 assert.equal(cold.draftRevision,state.draftRevision);assert.equal(cold.draft.candidateInput.units.length,7);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));
 report.checks.push('cold product retains committed candidate+Plan; original untouched');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{if(product)await product.closeDecisionWorkflows();await fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
