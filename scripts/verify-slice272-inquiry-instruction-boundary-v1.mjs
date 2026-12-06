import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {rosterDecisionRoleInstructionsV1 as oldInstructions} from '../build/systematic-repair-20261108/role-instructions-before-inquiry-instruction.mjs';
import {ROSTER_CONSTRUCTION_INQUIRY_INSTRUCTION_V1 as localInstruction} from '../packages/roster-strategist/roster-construction-inquiry-return-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),env=await read(c.base+'/product-environment.json');
const original=await read(c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/'+c.requestRef+'.json');
const report={status:'running',modelCalls:0,ruleCalls:0,checks:[],reuse:c.passedProductGate};let product,seen=false;
try{
assert(!original.userMessage.includes(localInstruction));assert(original.userMessage.includes('You own the pending strategic questions in this ledger'));
report.checks.push('Original final author instruction reproduced: global responsibility conflicts with local return');
const successor=await read(c.root+'/build/systematic-repair-20261108/inquiry-material-boundary/request-2.json');
assert.equal(projectRosterProviderInstructionsV1({request:successor}),oldInstructions(successor));
product=await createRosterPlanningProductModuleV1({root:c.root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:out+'/workspace',deliberationFactory:{availability:()=>({available:true,paidProvider:false}),createForRun:async()=>({deliberate:async q=>{
try{
 assert.equal(q.roleCommunication.workId,c.workId);assert.equal(q.constructionInquiryInstructionVersion,1);
 const system=projectRosterProviderInstructionsV1({request:q});assert(system.includes(localInstruction));assert(q.userMessage.includes(localInstruction));
 assert(!q.userMessage.includes('You own the pending strategic questions in this ledger'));
 assert(!system.includes('An unresolved required roster edit stays pending until an actual decision/mutation'));
 assert.deepEqual(q.responseFormat,original.responseFormat);
 assert.deepEqual(q.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft,original.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft);
 await fs.writeFile(out+'/request.json',JSON.stringify(q));await fs.writeFile(out+'/provider-instructions.txt',system);
 report.checks.push('Outer Product old-instruction recovery reaches one actual request: assignment, user command and Provider system share local scope; wire schema/full Plan unchanged');
}catch(e){report.assertion={message:e.message,stack:e.stack?.slice(0,1500)}}
seen=true;setTimeout(()=>product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'}).catch(()=>{}),0);
throw new RosterWorkflowDispatchPause('Engineering capture only; no Provider egress');
}})}});
await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/run'});
const end=Date.now()+180000;while(!seen&&Date.now()<end)await new Promise(r=>setTimeout(r,200));
await product.closeDecisionWorkflows();product=null;
assert(seen,'must reach actual request');assert(!report.assertion,JSON.stringify(report.assertion));
const state=await read(out+'/workspace/decision-workflows/'+c.id+'/workflow.json');
assert.equal(state.work.find(w=>w.id===c.workId).operationState.calls.length,4);
assert.equal(createHash('sha256').update(await fs.readFile(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')).digest('hex'),c.originalStateHash);
report.checks.push('No response injected or old read replayed; prior paid calls retained and original workflow unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,1800)}}finally{await product?.closeDecisionWorkflows();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
