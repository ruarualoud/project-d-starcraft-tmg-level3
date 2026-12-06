import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterStrategyRepairOutputV1,rosterStrategyOriginalResponseFormatV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectSchemaOwnedParentFieldsV1} from '../packages/structured-generation/schema-owned-field-projection-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=process.cwd(),out=process.argv[2],base=root+'/build/slice272-resource-author-c28-hRrUeR',id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',workId='product:strategy-hypothesis:v1:b3b1ea59fcf8ded0a4c6:question:decision',workspace=out+'/workspace';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={out,status:'running',checks:[],providerCalls:0,nativeCalls:0};let product,run,stop=true;
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async s=>{report.checks.push(s);await save();console.log(s);};
async function copy(from,to){await fs.mkdir(to,{recursive:true});for(const e of await fs.readdir(from,{withFileTypes:true})){const a=path.join(from,e.name),b=path.join(to,e.name);if(e.isDirectory())await copy(a,b);else if(e.isSymbolicLink())await fs.symlink(await fs.realpath(a),b);else if(a.includes('/artifacts/')||a.includes('/laboratory-sources/'))await fs.link(a,b);else await fs.copyFile(a,b);}}
try{
 const sourceFile=base+'/workspace/decision-workflows/'+id+'/workflow.json',bytes=await fs.readFile(sourceFile),source=JSON.parse(bytes),work=source.work.find(w=>w.id===workId),call=work.operationState.calls.at(-1),art=base+'/workspace/decision-workflows/'+id+'/artifacts/';
 report.sourceHash=hash(bytes);assert.equal(call.replyRef,'9c798747bd4042f932e6f5f6cd4efa2d0d13c2988805d39282fb2337de120fa4');
 const request=await read(art+call.requestRef+'.json'),reply=await read(art+call.replyRef+'.json'),raw=structuredClone(reply.output),mapped=projectRosterStrategyRepairOutputV1({request,output:reply.output});
 assert.deepEqual(mapped.errors,[]);assert(validate(rosterStrategyOriginalResponseFormatV1(request).schema,mapped.output).ok);
 const moves=mapped.projection.filter(p=>p.rule==='schema_owned_parent_field_relocation_v1');assert.equal(moves.length,5);
 assert.deepEqual(reply.output,raw);
 const normal=projectSchemaOwnedParentFieldsV1(raw,request.responseFormat.schema).output;
 const canonical=projectRosterStrategyRepairOutputV1({request,output:normal});assert.deepEqual(mapped.output,canonical.output);
 const revalidation=projectRosterWorkflowSavedSchemaRevalidationV1({state:source,work,reply,request});assert.equal(revalidation.repairKind,'owner_criterion_schema_owned_projection');
 const conflict=structuredClone(raw);conflict.decisions[0].mutation={notTheNestedValue:true};
 assert(projectRosterStrategyRepairOutputV1({request,output:conflict}).errors.length);
 const missing=structuredClone(raw);delete missing.decisions[0].comparisonDesignRequest.decisionPolicy.evidenceNumbers;
 assert(projectRosterStrategyRepairOutputV1({request,output:missing}).errors.length);
 const mismatchRequest=structuredClone(request);mismatchRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId='other';
 assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:source,work,reply,request:mismatchRequest}),null);
 await mark('exact paid reply: five lossless moves; canonical result equal; conflict/missing value/wrong work rejected');
 await copy(base+'/workspace',workspace);const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest(){report.providerCalls++;throw Error('NO_PROVIDER');},onTool(){report.nativeCalls++;throw Error('NO_NATIVE');}});};
 await open();await run.revalidateRoleReply({workId,reason:'E183 apply existing schema-owned parent projection before owner wire validation; consume exact paid reply, not a new strategic decision.'});
 stop=false;let result;try{result=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});}finally{stop=true;}
 assert(result.ran.every(w=>w.id===workId));
 const state=await run.inspect(),after=state.work.find(w=>w.id===workId);
 const saved={status:after.status,failure:after.failure,resultRef:after.resultRef,correction:after.operationState.correction,callCount:after.operationState.calls.length,draftRef:state.draftRef};
 await fs.writeFile(out+'/after-summary.json',JSON.stringify(saved,null,2));
 assert(!after.failure,JSON.stringify(after.failure));assert.equal(after.status,'needs_model_choice');assert.deepEqual(after.operationState.calls,work.operationState.calls);assert.equal(state.draftRef,source.draftRef);assert.equal(state.acceptanceGranted,false);
 const returned=await run.readArtifact(after.resultRef);assert.equal(returned.value.status,'evidence_reads_pending_recheck');assert.equal(returned.value.readCount,3);assert.equal(returned.value.conclusionAccepted,false);await fs.writeFile(out+'/returned.json',JSON.stringify(returned,null,2));
 await mark('same Product consumes saved author reply and delivers cited sources without new Provider/Native or draft mutation');
 await product.closeDecisionWorkflows();product=null;await open();
 const cold=await run.inspect(),cw=cold.work.find(w=>w.id===workId);assert.equal(cw.resultRef,after.resultRef);assert.equal(cw.status,after.status);assert.deepEqual(cw.operationState.calls,after.operationState.calls);assert.equal(cold.draftRef,state.draftRef);
 assert.equal(hash(await fs.readFile(sourceFile)),report.sourceHash);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);await mark('cold recovery preserves decision, paid calls and draft; original production bytes unchanged');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}finally{await product?.closeDecisionWorkflows();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
