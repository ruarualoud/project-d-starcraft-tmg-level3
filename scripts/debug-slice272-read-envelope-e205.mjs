import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterReviewRepairOutputV1} from '../packages/roster-strategist/roster-workflow-review-repair-v1.mjs';
import * as role from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.cwd(),out=process.argv[2],mode=process.argv[3]??'red';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
export const cases=[{name:'C',base:root+'/build/slice272-resource-author-c28-hRrUeR',id:'decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',target:'final-review:r26:plan_continuity',request:'06f509f06e7d72e71f733c9a29f3658dbdcf68b14c622ef3d8444516d17e4434',reply:'ec4d31dc379abfaa32413158a0706efa474e85e9eac73a722928051bf63dcd6a'},
{name:'D',base:root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',id:'decision-92f6d019-8033-4b31-8d80-25900e9892f3',target:'product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0:order-repair1:order0:summary',request:'bc3c660fd3b31fc0ef00c8139cccab8a180965e6d8247060edd96ea175df9d67',reply:'2788d3bb4fb3f8626bac0622cf4755299333d634688de1b7ed94dc3aaceb0368'}];
const report={status:'running',checks:[],failures:[],realProviderCalls:0,nativeCalls:0};
for(const c of cases){try{
 const dir=c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/';
 const request=await read(dir+c.request+'.json'),reply=await read(dir+c.reply+'.json');
 if(c.name==='C'){
  const p=projectRosterReviewRepairOutputV1({request,output:reply.output});assert.deepEqual(p.errors,[],'actual finish+explicit patch must route to the patch mapper');
  assert(p.projection.some(p=>p.rule==='explicit_review_patch_discriminator_v1'));
  assert.equal(p.output.checks.find(c=>c.checkId==='q9').dataQuestions[0].classification,'optional_probe');
  assert.equal(reply.output.action,'finish');
  const ambiguous=structuredClone(reply.output);ambiguous.reads=[{evidenceNumber:2225,pointer:''}];
  assert(projectRosterReviewRepairOutputV1({request,output:ambiguous}).errors.length,'mixed read/patch cannot be chosen by Host');
 }else{
  const p=role.projectRosterReadPreparationV1?role.projectRosterReadPreparationV1({role:request.roundKind,output:reply.output,schema:request.responseFormat.schema}):role.projectRosterWorkflowInertEnvelopeV1(reply.output,request.responseFormat.schema,'findings');
  assert.equal(p.output.findings.length,0,'read-phase notes must be deferred, never accepted as findings or block an explicit read');
  assert.deepEqual(p.deferredFindings,reply.output.findings);assert.deepEqual(p.output.reads,reply.output.reads);
  const notRead=structuredClone(reply.output);notRead.action='finish';assert.deepEqual(role.projectRosterReadPreparationV1({role:request.roundKind,output:notRead,schema:request.responseFormat.schema}).output,notRead);
 }
 report.checks.push(c.name+'-exact-paid-reply-envelope');
}catch(e){report.failures.push({case:c.name,message:e.message});}}
report.status=report.failures.length?'failed':'passed';await fs.writeFile(out+'/'+mode+'-local.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.failures.length)process.exitCode=1;
