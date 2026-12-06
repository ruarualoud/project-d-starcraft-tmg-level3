import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex'),c=await read(out+'/case.json');
const source=c.base+'/workspace/decision-workflows/'+c.id,workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
const report={status:'running',checks:[],realProviderCalls:0,nativeQueries:0,fixtureOnlyChange:'pending work order prioritizes the affected item; all identities, data, dependencies and statuses unchanged'};let product,secure,run,request,stopped=false;
try{const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes);
const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
await link(source+'/artifacts',isolated+'/artifacts');await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
const state=structuredClone(original);state.work.sort((a,b)=>Number(b.id===c.workId)-Number(a.id===c.workId));await fs.writeFile(isolated+'/workflow.json',JSON.stringify(state));
const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e227-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e227'}),close:async()=>{},send:async()=>{throw Error('NO_PROVIDER_ALLOWED');}})});
const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stopped,onTool:async()=>{report.nativeQueries++;throw Error('NO_NATIVE_REPLAY_ALLOWED');},onRequest:async r=>{assert.equal(r.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,c.workId);request=r;await fs.writeFile(out+'/actual-request.json',JSON.stringify(r));stopped=true;throw new RosterWorkflowDispatchPause('e227_actual_inventory_request');}});};
await open();await run.advance({concurrency:1});assert(request,'actual Product must recover and prepare inventory extraction');
const snapshot=await run.inspect(),work=snapshot.work.find(w=>w.id===c.workId);
assert(work.requestShapeRecoveries.some(r=>r.kind==='inventory_selected_faction_identity_v1'));
const inventory=request.inventoryVerificationState;assert.equal(inventory.subjects.find(s=>s.kind==='faction').recordKey,'tactical_cards:terran_armed_forces');
assert.deepEqual(inventory.subjects.find(s=>s.kind==='faction').allowedFields,[]);
assert(inventory.passages.some(p=>p.boundSubject==='faction'));
const marine=inventory.subjects.find(s=>s.unitInstanceId==='player1-marine-2');assert.equal(inventory.values[marine.handle].startingModels,6);assert(inventory.passages.some(p=>p.boundSubject===marine.handle&&p.text.includes('9模型')));
assert.equal(snapshot.draftRef,original.draftRef);assert.equal(snapshot.acceptanceGranted,false);
report.checks.push('Product automatically recovers exact unissued identity gap; actual extraction includes selected faction and unchanged false Marine claim with Native6');
await fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect(),coldWork=cold.work.find(w=>w.id===c.workId);
assert.equal(coldWork.operationState.pending,null);assert.equal(coldWork.requestShapeRecoveries.filter(r=>r.kind==='inventory_selected_faction_identity_v1').length,1);assert.equal(cold.draftRef,original.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
report.checks.push('cold recovery preserves selected source, failure history, draft and original production');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
