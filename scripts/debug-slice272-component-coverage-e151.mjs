import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-product-generation-v645-SHfF8N';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',source=base+'/workspace/decision-workflows/'+id;
const resume=process.argv[2]??null;
if(resume&&!resume.startsWith(root+'/build/slice272-component-coverage-e151-'))throw Error('Invalid saved test checkpoint');
const out=resume??await fs.mkdtemp(root+'/build/slice272-component-coverage-e151-'),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const hash=b=>createHash('sha256').update(b).digest('hex'),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const originalHash=hash(await fs.readFile(source+'/workflow.json')),original=await read(source+'/workflow.json');
const state={...original,work:[],reads:[],events:[],evidence:original.evidence.filter(e=>!e.id.startsWith('role:final-review:r30:'))};
const draft=await read(source+'/artifacts/'+state.draftRef+'.json'),native=await read(source+'/artifacts/'+draft.builderVerdictRef+'.json');
const ids=native.audit.units.flatMap(u=>u.selectedUpgrades.map(x=>x.upgradeInstanceId)).sort();
const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
const report=resume?await read(out+'/result.json'):{out,checks:[],realProviderCalls:0,nativeActions:0,injectedCalls:0,originalWrites:0};
if(resume){report.previousFailure=report.error;delete report.error;report.pass=false;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)),mark=async n=>{report.checks.push(n);await save();console.log(n);};
let product,run,secure,stop=true,captured,injected,current,child,parent,obligations,groups,sent,template;
const childId='final-review:r30:component_choices:check:0',parentId='final-review:r30:component_choices';
async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:req=>{captured=req;if(!injected)stop=true;},onReply:()=>{stop=true;},onTool:()=>{report.nativeActions++;assert.fail('Native action forbidden');}});}
try{
secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e151-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e151'}),close:async()=>{},send:async()=>{assert.ok(injected,'No production call permitted');
let reply=injected;
const repair=captured.promptNodes.find(n=>n.kind==='review_semantic_repair');
if(repair&&injected.action==='finish')reply={action:'repair',publicReason:'Offline fixture: repair only the actual flagged checks with the already-read Native source.',reads:[],catalogueQueries:[],checkPatches:repair.flaggedCheckIds.map(checkId=>{const c=injected.checks.find(x=>x.checkId===checkId);assert.ok(c);return {checkId,reasonKind:'reported_error',changeReason:'Fixture previously omitted the actual read reference / used the wrong reply interface.',replacement:{checkId:c.checkId,verdict:c.verdict,publicReason:c.publicReason,evidenceNumbers:c.evidenceNumbers,conditions:c.conditions,dataQuestions:c.dataQuestions}};})};
const schemaCheck=validateStarcraftTmgProviderJsonSchemaValueV1(captured.responseFormat.schema,reply);assert.equal(schemaCheck.ok,true,JSON.stringify(schemaCheck));
report.injectedCalls++;return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(injected))},payload:{status:'completed',model:'fake',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(reply)}]}]}};}})});
if(!resume){
await fs.mkdir(isolated+'/artifacts',{recursive:true});for(const n of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/u.test(n))await fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n);
await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/u.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
await fs.writeFile(isolated+'/workflow.json',JSON.stringify(state));await open();
await run.requestFinalReviews();current=await run.inspect();child=current.work.find(x=>x.id===childId);parent=current.work.find(x=>x.id===parentId);
obligations=child.inputs.review.value.obligations;groups=obligations.filter(x=>x.selectedUpgradeGroup);
report.scheduling={componentCalls:current.work.filter(x=>x.atomicReviewParentId===parentId).length,upgradeCount:ids.length,groupChecks:groups.length,obligations:obligations.map(x=>x.checkId)};await save();
assert.ok(groups.length>0,'Current component strategy request has NO explicit purchased-upgrade coverage');
assert.deepEqual(groups.flatMap(x=>x.selectedUpgradeGroup.instances.map(u=>u.upgradeInstanceId)).sort(),ids);
assert.equal(report.scheduling.componentCalls,6,'No extra model call per upgrade');
assert.ok(child.inputs.frozenParticipantSource);assert.ok(child.inputs.opponentContextContract);
await fs.writeFile(out+'/scheduled-component.json',JSON.stringify(child,null,2));await mark('all-36-native-upgrades-covered-once-in-existing-component-call');
stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});stop=true;
assert.equal(captured.roleCommunication.workId,childId);sent=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
assert.equal(sent.inputs.frozenParticipantSource.status,'read');
assert.equal(sent.inputs.review.value.obligations.length,groups.length+1);
await fs.writeFile(out+'/request.json',JSON.stringify(captured,null,2));
template={action:'finish',publicReason:'Offline injected coverage check only; not a strategy proof.',reads:[],checks:sent.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'Offline injected semantic judgment; Native identities retained, no superiority claim.',evidenceNumbers:[captured.promptNodes.find(n=>n.kind==='assigned_evidence_references').entries.find(e=>e.evidenceId===sent.inputs.currentBuilder.evidenceId&&e.bodyRead).evidenceNumber],conditions:[],requiredData:[],requiredDecisions:[],dataQuestions:[]})),catalogueQueries:[]};
injected={...template,checks:template.checks.slice(0,-1)};stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});stop=true;
current=await run.inspect();child=current.work.find(x=>x.id===childId);await fs.writeFile(out+'/omitted-result.json',JSON.stringify(child,null,2));
assert.notEqual(child.status,'evidence_ready','Omitting an upgrade check must not become supported');
assert.ok(child.operationState?.correction||child.failure,'Missing check must have a typed repair record');
await mark('same-product-delivers-frozen-opponent-and-rejects-one-omitted-upgrade-check');
}else{await open();current=await run.inspect();child=current.work.find(x=>x.id===childId);parent=current.work.find(x=>x.id===parentId);obligations=child.inputs.review.value.obligations;groups=obligations.filter(x=>x.selectedUpgradeGroup);captured=await read(out+'/request.json');sent=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
template={action:'finish',publicReason:'Offline injected coverage check only; not a strategy proof.',reads:[],checks:sent.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'Offline injected semantic judgment; Native identities retained, no superiority claim.',evidenceNumbers:[captured.promptNodes.find(n=>n.kind==='assigned_evidence_references').entries.find(e=>e.evidenceId===sent.inputs.currentBuilder.evidenceId&&e.bodyRead).evidenceNumber],conditions:[],requiredData:[],requiredDecisions:[],dataQuestions:[]})),catalogueQueries:[]};
}

if(child.status==='needs_repair'&&child.failure?.providerDispatch){
 assert.equal(process.argv[3],'--authorized-remainder','Extra test recovery requires explicit user exception after the stop');
 assert.equal(report.finalRemainderRetry,undefined,'Exactly one remaining test recovery');
 assert.equal(child.failure.providerDispatch.transportFailure?.code,'ERR_ASSERTION');
 await run.retryProviderDispatch({workId:childId,dispatch:child.failure.providerDispatch,
  authorizationId:'user-e151-final-fixture-remainder',allowUnknownCharge:true,
  reason:'Test-only callback used valid instead of the existing validator ok field. Corrected source; recover the identical saved fake request once. No real Provider, model fee, original D write, counter reset or passed-gate replay.'});
 report.finalRemainderRetry=true;await save();
}else if(child.status==='needs_repair'){
 assert.equal(report.additionalFixtureCorrection,undefined,'Only one source-fixed extra fixture attempt authorized');
 await run.resumeRoleCorrection({workId:childId,reason:'E151 concrete test-only fixture repair: use the actual review_semantic_repair checkPatches schema and already-delivered Native evidence. User standing authorization permits one explicitly fixed additional attempt; retain all three injected failures, fees and original D unchanged.'});
 report.additionalFixtureCorrection=true;await save();
}
injected=template;stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});stop=true;
current=await run.inspect();child=current.work.find(x=>x.id===childId);await fs.writeFile(out+'/complete-result.json',JSON.stringify(child,null,2));
assert.equal(child.status,'evidence_ready',JSON.stringify(child.failure));const body=await run.readArtifact(child.resultRef);
assert.deepEqual(body.value.checks.map(c=>c.checkId).sort(),obligations.map(c=>c.checkId).sort());
await mark('normal-product-correction-consumes-all-checks-without-changing-the-draft');
await product.closeDecisionWorkflows();product=null;
// Parent fan-in uses saved real judgments for the FIVE unchanged sibling checks.
// These are read-only test inputs, not fresh model output or new approvals.
current=await read(isolated+'/workflow.json');
for(const member of parent.inputs.atomicReviewAggregate.value.members){if(member.workId===childId)continue;const old=original.work.find(x=>x.id===member.workId),target=current.work.find(x=>x.id===member.workId);assert.ok(old?.resultRef,'Real sibling result required');assert.deepEqual(old.inputs.review.value.obligations,target.inputs.review.value.obligations);target.status='evidence_ready';target.resultRef=old.resultRef;target.operationState=structuredClone(old.operationState);target.failure=null;}
await fs.writeFile(isolated+'/workflow.json',JSON.stringify(current));await open();injected=null;stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:parentId});stop=true;
current=await run.inspect();const merged=current.work.find(x=>x.id===parentId);assert.equal(merged.status,'evidence_ready',JSON.stringify(merged.failure));const mergedBody=await run.readArtifact(merged.resultRef);
assert.deepEqual(mergedBody.value.checks.map(c=>c.checkId).sort(),parent.inputs.review.value.obligations.map(c=>c.checkId).sort());
await fs.writeFile(out+'/aggregate.json',JSON.stringify(mergedBody,null,2));await mark('same-product-parent-fan-in-keeps-every-upgrade-and-real-sibling-judgment');
await product.closeDecisionWorkflows();product=null;await open();current=await run.inspect();assert.equal(current.work.find(x=>x.id===parentId).resultRef,merged.resultRef);assert.equal(current.draftRef,state.draftRef);assert.equal((await run.finalAssessment()).readyForRelease,false);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);await mark('cold-product-retains-all-checks-and-original-D-unchanged');report.pass=true;
}catch(e){report.pass=false;report.error={message:e.message,code:e.code,stack:e.stack?.split('\n').slice(0,6)};process.exitCode=1;}
finally{await save();if(product)await product.closeDecisionWorkflows();if(secure)await secure.close();console.log(JSON.stringify(report));}
