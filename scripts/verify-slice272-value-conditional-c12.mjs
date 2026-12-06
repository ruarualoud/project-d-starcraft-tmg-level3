// Real141/143: authored preference closes the question although its value
// remains conditional. Only compare review admission; never rewrite replies.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as grounding from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {rosterReviewCheckPassedV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
// 141 uses the original check IDs; later correction143 uses q-handles. Their
// two conditional value rows are the same. Do not guess the q-handle mapping.
const raw=await fs.readFile(base+'/reply-141.json','utf8'),reply=JSON.parse(raw);
const out=await fs.mkdtemp(root+'/build/slice272-value-conditional-c12-');
const report={providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  const rows=reply.output.checks.filter(c=>['decision_objective_consequence','decision_opportunity_cost'].includes(c.checkId));
  assert.equal(rows.length,2);assert.ok(rows.every(c=>c.verdict==='conditional'));
  // Before the fix admission uses the generic review predicate directly.
  const pass=grounding.rosterComparisonGroundingCheckPassedV1??rosterReviewCheckPassedV1;
  for(const row of rows){
    assert.equal(pass(row),false,row.checkId+' conditional preference must not authorize an experiment');
    const feedback=grounding.rosterComparisonValueFeedbackV1({error:{code:'authored_choice_requires_assigned_design_source',question:row.dataQuestions[0].question},output:reply.output});
    assert.equal(feedback.code,'comparison_value_justification_unresolved');
    assert.equal(feedback.checkId,row.checkId);
    assert.ok(feedback.instruction.includes('author_decision'));
    assert.equal(pass({...row,verdict:'supported',dataQuestions:[]}),true,'supported bounded value is allowed, not global optimality');
  }
  assert.equal(pass({checkId:'ordinary_scoped_fact',verdict:'conditional',dataQuestions:[]}),true);
  assert.equal(grounding.rosterComparisonValueFeedbackV1({error:{code:'different_error'},output:reply.output}),null);
  assert.equal(await fs.readFile(base+'/reply-141.json','utf8'),raw);
  report.checks.push('actual141/143 value rows cannot pass through generic authored-choice closure',
    'feedback asks for justification or revision, not merely another citation',
    'supported local values and unrelated conditional facts remain possible; immutable reply retained');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
