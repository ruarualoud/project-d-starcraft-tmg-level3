// Actual fresh-run failure: a completed candidate audit spawned an unassigned
// empty-current-army audit. Replay immutable inputs; never mutate the workflow.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as questions from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {projectRosterWorkflowRootContextReferenceV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226';
const original=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(original),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const work=state.work.find(w=>w.id.endsWith(':source-review:v2'));
const assignment=await get(work.inputRef),actual=(await get(work.resultRef)).value.checks;
const question=assignment.inputs.question.value.necessaryQuestions[0];
const output=await fs.mkdtemp(root+'/build/slice272-inquiry-scope-owner-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,syntheticInjectionsNotStrategyProof:true};
try{
  assert(actual[0].dataQuestions.some(q=>q.question===question&&q.classification==='answered_fact'));
  assert(actual[0].dataQuestions.some(q=>q.question!==question&&q.classification==='necessary_fact'));
  if(!process.argv.includes('--remaining')){
  const errors=questions.rosterScopedInquiryReviewErrorsV1?.({inputs:assignment.inputs,checks:actual})??[];
  assert(errors.some(e=>e.code==='inquiry_review_unassigned_blocker'),
    'The actual reviewer must not commission another candidate after acknowledging the assigned candidate question is answered');
  report.checks.push('actual paid coverage expansion rejected without deleting its question or approving the answer');
  const check=structuredClone(actual[0]);
  check.dataQuestions=check.dataQuestions.filter(q=>q.question===question);
  assert.deepEqual(questions.rosterScopedInquiryReviewErrorsV1({inputs:assignment.inputs,checks:[check]}),[]);
  check.dataQuestions[0].classification='necessary_fact';check.verdict='requires_revision';
  assert.deepEqual(questions.rosterScopedInquiryReviewErrorsV1({inputs:assignment.inputs,checks:[check]}),[]);
  assert.equal(questions.rosterReviewCheckPassedV1(check),false,'a genuinely missing assigned fact still blocks');
  const conflict=structuredClone(check);conflict.dataQuestions.push({...conflict.dataQuestions[0],classification:'answered_fact'});
  assert(questions.rosterScopedInquiryReviewErrorsV1({inputs:assignment.inputs,checks:[conflict]}).length);
  const extra=structuredClone(actual[0]);extra.dataQuestions[1].classification='optional_probe';
  assert.deepEqual(questions.rosterScopedInquiryReviewErrorsV1({inputs:assignment.inputs,checks:[extra]}),[],
    'An explicitly nonblocking additional concern remains recorded for its owner; Host does not remove it');
  assert.deepEqual(questions.rosterScopedInquiryReviewErrorsV1({inputs:{},checks:actual}),[],
    'Do not impose a local inquiry predicate on unrelated global Plan review');
  report.checks.push('answered, genuinely missing, duplicate and extra nonblocking concerns have distinct ownership');
  }else report.previouslyPassedChecks='6it4xT/report.json; scope/classification checks not rerun';
  // Raw state evidence is storage metadata; validity belongs to the actual
  // product-delivered directory. Use that saved projection, not guessed flags.
  const directory=assignment.evidenceDirectory.map((e,i)=>({...e,number:i+1}));
  const context=await projectRosterWorkflowRootContextReferenceV1({directory,scope:state.scope,store:{get}});
  assert.equal(context.participantAuthority,'native_source_scene_only');
  assert.equal(context.provesCurrentDraftArmy,false);
  assert.equal(context.currentDraftCandidateHash,state.scope.army);
  assert(!context.instruction.includes('current formal army/map'));
  report.checks.push('frozen reference source is not labelled the adopted current army');
  // Feed the actual paid reply through the product mapper without buying it
  // again. Revalidation flags below exist only in this in-memory fixture.
  let operation=structuredClone(work.operationState);
  operation.revalidateReplyRef=operation.calls.at(-1).replyRef;
  const execute=createRosterWorkflowReadRoleExecutorV1({store:{get,put,load:async()=>structuredClone(state)},
    sessionId:'offline-inquiry-owner-c12',deliberation:{deliberate:async()=>assert.fail('No Provider allowed')}});
  const control={get operationState(){return structuredClone(operation);},
    checkpointOperation:async value=>{operation=structuredClone(value);},
    readEvidence:async(id,pointer)=>{
      const entry=assignment.evidenceDirectory.find(e=>e.id===id);assert(entry);
      let value=await get(entry.artifactRef);
      for(const token of pointer.split('/').slice(1)){const key=token.replaceAll('~1','/').replaceAll('~0','~');assert(Object.hasOwn(value,key));value=value[key];}
      return {status:'read',evidenceId:id,pointer,kind:entry.kind,conditions:entry.conditions??[],validity:entry.validity,value};},
    publishContext:async(value,metadata={})=>{
      const ref=await put(value),id='offline-inquiry-owner:'+ref;
      let index=assignment.evidenceDirectory.findIndex(e=>e.id===id);
      if(index<0){index=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef:ref,
        title:metadata.title??'Saved context',kind:metadata.kind??'interpretation',validity:'current',bindings:structuredClone(state.scope),conditions:metadata.conditions??[],availability:'available',readPaths:[]});}
      return {...assignment.evidenceDirectory[index],evidenceNumber:index+1,
        ...(metadata.includeDirectory?{evidenceDirectory:structuredClone(assignment.evidenceDirectory)}:{})};}};
  try{await execute(assignment,control);}catch(error){report.mapperOutcome=error.code??error.message;}
  assert(operation.correction?.errors.some(e=>e.code==='inquiry_review_unassigned_blocker'),
    'The real role executor must return this mistake to review correction, not to experiment execution');
  report.checks.push('actual immutable reply reaches normal correction through the product executor');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
