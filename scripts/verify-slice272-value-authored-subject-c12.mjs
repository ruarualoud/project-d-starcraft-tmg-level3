// Actual201 acknowledged an authored preference but asked its author to declare
// it again. The assigned proposal, not only the battle Plan, owns that choice.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterWorkflowAuthoredSubjectV1,rosterAuthoredChoiceSourceErrorV1,rosterReviewDataQuestionInstructionV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const request=JSON.parse(await fs.readFile(base+'/request-200.json','utf8')).request;
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const subject=rosterWorkflowAuthoredSubjectV1(assignment);
const out=await fs.mkdtemp(root+'/build/slice272-value-authored-subject-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  assert.equal(subject?.kind,'comparison_question','value review must recognize the current author proposal as its declared-choice source');
  const selected=assignment.inputs.proposedDecision;
  assert.equal(subject.evidenceId,selected.evidenceId??selected.id);
  const entries=[{number:1,id:subject.evidenceId},{number:2,id:'draft:r4:summary'},{number:3,id:'role:older-proposal'}];
  const question={classification:'authored_choice',question:'The author explicitly selected this priority.',evidenceNumbers:[1]};
  assert.equal(rosterAuthoredChoiceSourceErrorV1({question,entries,draftRevision:4,subject}),null);
  for(const number of [2,3])assert.ok(rosterAuthoredChoiceSourceErrorV1({question:{...question,evidenceNumbers:[number]},entries,draftRevision:4,subject}));
  assert.ok(rosterAuthoredChoiceSourceErrorV1({question,entries,draftRevision:4,subject:null}),'ordinary final Plan review must not inherit this exception');
  assert.match(rosterReviewDataQuestionInstructionV1(subject),/proposedDecision/);
  report.checks.push('actual product assignment owns its proposal; exact source allowed, current Plan/old proposal not substitutes; normal Plan release unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
