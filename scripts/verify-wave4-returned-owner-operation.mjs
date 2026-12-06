import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareRosterComparisonOwnerCriterionV1 as prepare,projectRosterComparisonOwnerCriterionV1 as project} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';

const [requestFile,replyFile]=process.argv.slice(2);
const old=JSON.parse(await readFile(requestFile,'utf8'));
const bad=JSON.parse(await readFile(replyFile,'utf8')).output;
const original=bad.command.decisions[0];
assert.equal(original.disposition,'investigate');
assert.equal(original.nextInvestigation,null);
assert.ok(original.workflowBlocker);
assert.equal(validate(old.responseFormat.schema,bad).ok,true);
const {comparisonOwnerCriterionState,...prior}=old;
const request=prepare({...prior,responseFormat:comparisonOwnerCriterionState.originalResponseFormat,
  promptNodes:prior.promptNodes.filter(n=>!['owner_criterion_algebra','unassigned_comparison_owner_command'].includes(n.kind))});
assert.equal(request.responseFormat.outputContractRef.version,'1.4.0');
function encode(operation){
  const output=structuredClone(bad);
  const {disposition,workflowBlocker,nextInvestigation,...common}=output.command.decisions[0];
  output.command.decisions=[{...common,operation}];
  return output;
}
const blocker=original.workflowBlocker;
for(const badOperation of [{disposition:'investigate',workflowBlocker:blocker},{disposition:'investigate',nextInvestigation:null},
  {disposition:'record_facts',workflowBlocker:blocker}])assert.equal(validate(request.responseFormat.schema,encode(badOperation)).ok,false);
for(const op of [{disposition:'retain',workflowBlocker:blocker},{disposition:'retain',workflowBlocker:null},{disposition:'record_facts'}]){
  const result=project({request,output:encode(op)});
  assert.deepEqual(result.errors,[]);
  assert.equal(result.output.decisions[0].disposition,op.disposition);
  assert.deepEqual(result.output.decisions[0].workflowBlocker,op.workflowBlocker??null);
  assert.equal(result.output.decisions[0].nextInvestigation,null);
}
const finish=request.responseFormat.schema.properties.command.anyOf.find(s=>s.properties.action.enum.includes('finish'));
const modes=finish.properties.decisions.items.anyOf;
assert.equal(modes[0].properties.operation.properties.nextInvestigation.anyOf.length,2);
assert.ok(modes[1].properties.operation.anyOf.find(s=>s.properties.disposition.enum.includes('investigate')).properties.nextInvestigation.required.includes('expectedNewObservation'));
assert.equal(project({request:old,output:bad}).output.decisions[0].disposition,'investigate');
console.log('Replayed original conflicting author reply. Corrected operation schemas, dispatch mapping and historical reply reading passed.');

if(process.argv[4]&&process.argv[5]){
  const addressed=JSON.parse(await readFile(process.argv[4],'utf8'));
  const submitted=JSON.parse(await readFile(process.argv[5],'utf8')).output;
  const {comparisonOwnerCriterionState:oldState,...issued}=addressed;
  const fixed=prepare({...issued,responseFormat:oldState.originalResponseFormat});
  assert.equal(fixed.responseFormat.outputContractRef.version,'1.5.0');
  const slots=fixed.comparisonOwnerCriterionState.assignedQuestions;
  const form=submitted.command.decisions[0];
  const rows=form.dataQuestions.map(({question,...response})=>response);
  // Fixture deliberately shuffles the slots: the identity must come from the
  // selected address, while every authored reason and evidence number survives.
  assert.equal(slots.length,3);
  assert.equal(rows.length,3);
  form.assignedAnswers={q1:rows[1],q2:rows[2],q3:rows[0]};
  form.dataQuestions=[];
  const mapped=project({request:fixed,output:submitted});
  assert.deepEqual(mapped.errors,[]);
  assert.deepEqual(mapped.output.decisions[0].dataQuestions.map(q=>q.question),slots);
  assert.deepEqual(mapped.output.decisions[0].dataQuestions[2],{question:slots[2],...rows[0]});
  delete form.assignedAnswers.q3;
  assert.ok(project({request:fixed,output:submitted}).errors.length);
  console.log('Three addressed original/returned questions round-trip; omitted answer rejected.');
}
