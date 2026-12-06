// Actual112 repeatedly bound a receipt to /selection while formation_scene
// requires a literal /selections command. Missing-container feedback must give
// the SAME actionable Interface as malformed-container feedback. No inference
// from prose and no automatic selection of a formation are authorized here.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(bytes);
const request=JSON.parse(await fs.readFile(base+'/request-112.json','utf8')).request;
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const stopped=state.work.find(w=>w.id===assignment.workId);
const order=stopped.operationState.noProgressStop.errors[0].repeatedFailure.order;
const original=structuredClone(order),evidenceDirectory=state.evidence.map((e,i)=>({...e,number:i+1}));
const compile=o=>compileRosterWorkflowExperimentV1({order:o,scope:assignment.scope,namespace:assignment.workId+':feedback-proof',
  evidenceDirectory,comparisonPurpose:assignment.inputs.comparisonPurpose});
const out=await fs.mkdtemp(root+'/build/slice272-missing-selection-feedback-c12-');
const report={actualRequest:112,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  let failure;try{compile(order);}catch(e){failure=e;}
  assert.equal(failure?.code,'ROSTER_WORKFLOW_FORMATION_SOURCE_SELECTION_INVALID');
  report.originalFailure={code:failure.code,detail:failure.detail};
  assert.equal(failure.detail.commandInterface?.argumentLocation,'step.argumentsJson.selections',
    'actual112 needs explicit command location, not another ambiguous source/index phrase');
  assert.equal(failure.detail.commandInterface?.selectionBindingsAllowed,false);
  assert(failure.detail.receivedBindingTargets.includes('/selection'));
  assert.equal(failure.detail.stepId,'apply-raptor-formation');
  assert.deepEqual(order,original,'feedback must not silently repair the model result');
  const corrected=structuredClone(order),apply=corrected.steps.find(s=>s.stepId==='apply-raptor-formation');
  apply.argumentsJson=JSON.stringify({selections:[{fromStepId:'solve-raptor-formation',optionIndex:0}]});apply.bindings=[];
  const jobs=compile(corrected),selection=jobs.find(w=>w.id.endsWith(':apply-raptor-formation'));
  assert(selection,'explicit model-authored syntax is executable through the same compiler');
  assert(Object.values(selection.inputs).some(v=>v.source==='work'&&v.id.endsWith(':solve-raptor-formation')));
  const bad=structuredClone(corrected);bad.steps.find(s=>s.stepId==='apply-raptor-formation').bindings=original.steps.find(s=>s.stepId==='apply-raptor-formation').bindings;
  assert.throws(()=>compile(bad),/FORMATION_SELECTOR_CONTRACT/,'singular /selection binding must not bypass the selector contract');
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),bytes);
  report.checks.push('actual112 rejected with exact shared interface; explicit corrected selector compiles; no automatic choice; singular conflicting binding rejected; originals unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
