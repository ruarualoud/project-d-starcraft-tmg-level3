import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {prepareRosterProductNextStageV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-product-generation-v645-SHfF8N';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',source=base+'/workspace/decision-workflows/'+id;
const cycleId='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a',ownerId=cycleId+':question:decision';
const out=await fs.mkdtemp(root+'/build/slice272-comparison-scheduling-e150-'),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const hash=b=>createHash('sha256').update(b).digest('hex'),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const originalHash=hash(await fs.readFile(source+'/workflow.json'));
const state=await read(source+'/workflow.json'),originalDraftRef=state.draftRef;
const originalWorkCount=state.work.length;
// A deliberately injected idle boundary, NOT a rewritten production checkpoint.
// The Plan, Native audit and completed teacher are the exact saved artifacts.
state.work=state.work.filter(x=>x.id===cycleId+':teach');state.events=[];state.reads=[];
const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
const report={out,checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,fixture:{kind:'injected_idle_product_boundary',sourceDraftRef:originalDraftRef,originalWorkCount,keptWorkIds:state.work.map(x=>x.id)}};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async x=>{report.checks.push(x);await save();console.log(x);};
let product,run,stop=true,captured;
async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:request=>{captured=request;stop=true;},onReply:()=>{report.providerCalls++;assert.fail('No live model response allowed');},onTool:()=>{report.nativeCalls++;assert.fail('No Native execution allowed');}});}
try{
await fs.mkdir(isolated+'/artifacts',{recursive:true});
for(const name of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.symlink(source+'/artifacts/'+name,isolated+'/artifacts/'+name);
await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
for(const name of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/u.test(name))await fs.symlink(base+'/workspace/laboratory-sources/'+name,workspace+'/laboratory-sources/'+name);
await fs.writeFile(isolated+'/workflow.json',JSON.stringify(state));await open();
const readiness=await run.readiness();await fs.writeFile(out+'/readiness.json',JSON.stringify(readiness,null,2));assert.equal(readiness.mechanicalReady,true,'Saved real r30 must have completed its existing construction requirements');
await prepareRosterProductNextStageV1(run,job);let current=await run.inspect();
report.scheduled=current.work.filter(x=>!state.work.some(y=>y.id===x.id)).map(x=>({id:x.id,role:x.role,status:x.status}));await save();
const owner=current.work.find(x=>x.id===ownerId);
assert.ok(owner,'Completed challenge must obtain its comparison owner before a new broad Teach revision cycle');
assert.ok(!current.work.some(x=>x.id==='product:teach:r30:subject-v1'),'Broad Teach may not starve the unresolved initial comparison');
assert.equal(owner.inputs.initialComparisonQuestion.value.teacherResultRef,state.work[0].resultRef);
assert.equal(owner.inputs.originalTeach.id,'role:'+state.work[0].id);assert.equal(owner.bindings.plan,current.scope.plan);
assert.equal(current.draftRef,originalDraftRef);assert.equal((await run.currentDraft()).mode,'editable');
await fs.writeFile(out+'/scheduled-owner.json',JSON.stringify(owner,null,2));await mark('same-product-prioritizes-existing-comparison-owner-with-current-plan-and-original-teach');
// An actual request is prepared through the product role machinery; stop before Provider.
stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:ownerId});stop=true;
assert.equal(captured?.roleCommunication?.workId,ownerId,'Correct owner request must reach the normal product boundary');
await fs.writeFile(out+'/owner-request.json',JSON.stringify(captured,null,2));
const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
assert.ok(assignment);assert.ok(JSON.stringify(captured).includes('initialComparisonQuestion'));
assert.ok(JSON.stringify(captured).includes('comparisonDesignRequest'));
assert.equal((await run.inspect()).draftRef,originalDraftRef);await mark('same-product-owner-request-prepared-no-live-model-no-invented-comparison-or-draft-change');
await product.closeDecisionWorkflows();product=null;run=null;await open();
const before=await run.inspect(),count=before.work.length;await prepareRosterProductNextStageV1(run,job);
current=await run.inspect();assert.equal(current.work.length,count,'Cold scheduling cannot duplicate the pending owner or schedule broad Teach');
assert.equal(current.draftRef,originalDraftRef);assert.equal((await run.finalAssessment()).readyForRelease,false);
assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
await mark('cold-product-keeps-one-owner-pending-and-original-D-byte-identical');report.pass=true;
}catch(e){report.pass=false;report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,6)};process.exitCode=1;}
finally{await save();if(product)await product.closeDecisionWorkflows();console.log(JSON.stringify(report));}
