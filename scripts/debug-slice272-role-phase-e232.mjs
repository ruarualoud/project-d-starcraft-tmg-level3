import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {prepareRosterRolePhaseRequestV1,projectRosterReadPhaseV1} from '../packages/roster-strategist/roster-role-phase-contract-v1.mjs';
import {prepareRosterFinalFactReviewRequestV1} from '../packages/roster-strategist/roster-final-fact-policy-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),audit='build/slice272-engineering-trace-uYxalQ';
const results=[];let failed=null;
try{
for(const name of ['A2','C','D']){
 const group=await read(audit+'/'+name+'.json'),dir=group.base+'/workspace/decision-workflows/'+group.workflowId;
 let count=0,reads=0,finishes=0,specialized=0;
 for(const sample of group.samples){
  const [req,reply]=await Promise.all([read(dir+'/artifacts/'+sample.requestRef+'.json'),read(dir+'/artifacts/'+sample.replyRef+'.json')]);
  if(!validate(req.responseFormat.schema,reply.output).ok)continue;
  const actual=prepareRosterRolePhaseRequestV1(req);
  const phase=actual.promptNodes.find(n=>n.kind==='role_phase_contract');
  if(!phase){specialized++;assert.deepEqual(actual,req);continue;}
  assert.deepEqual(actual.responseFormat,req.responseFormat);
  assert.deepEqual(projectRosterReadPhaseV1({role:req.roundKind,output:reply.output,schema:req.responseFormat.schema}).output,reply.output);
  assert.deepEqual(prepareRosterRolePhaseRequestV1(actual),actual);
  assert(actual.userMessage.includes('仅适用于 finish'));
  count++;if(reply.output.action==='read')reads++;if(reply.output.action==='finish')finishes++;
 }
 assert(count>0,name+' needs actual unwrapped positive replies');
 results.push({name,unchangedValidReplies:count,reads,finishes,specializedUnchanged:specialized});
}
const c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const req=await read(dir+'/artifacts/'+c.requestRef+'.json');
const fresh=prepareRosterRolePhaseRequestV1(prepareRosterFinalFactReviewRequestV1(req));
assert(fresh.userMessage.includes('只有finish时才逐条回答'));
assert(fresh.userMessage.includes('checks[].assessment'));
assert(!fresh.userMessage.includes('按当前action与Schema读取/检索或完成；每个已分配checkId恰好回答一次'));
assert.equal(fresh.promptNodes.filter(n=>n.kind==='role_phase_contract').length,1);
results.push({name:'B2 final producer',phaseAndAssessmentLocationExplicit:true});
}catch(error){failed={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/phase-corpus.json',JSON.stringify({status:failed?'failed':'passed',results,failed,providerCalls:0,nativeQueries:0},null,2));
console.log(JSON.stringify({results,failed}));
