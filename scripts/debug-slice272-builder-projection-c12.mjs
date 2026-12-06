// Real B events768/780/785/791: author-unit projection and repair delegation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {prepareRosterWorkflowMethodCompilationV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterWorkflowBuilderAuthorityV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const resultAt=async sequence=>load(state.events.find(e=>e.sequence===sequence).resultRef);
const ownerResult=await resultAt(768),query=ownerResult.value.decisions[0].nextInvestigation.candidateQuery;
const methodResult=await resultAt(780),order=methodResult.value.workOrders[0];
const method=state.work.find(w=>w.id===state.events.find(e=>e.sequence===780).workId);
const repair=state.work.find(w=>w.id===state.events.find(e=>e.sequence===791).workId),repairResult=await resultAt(791);
const callerOnly=process.argv.includes('--caller-only');
const checks=[];async function check(name,fn){if(callerOnly!==(name==='actual_dispatched_repair_assignment_receives_authority'))return;try{await fn();checks.push({name,pass:true});}catch(e){checks.push({name,pass:false,message:e.message,code:e.code});}}
await check('actual_dispatched_repair_assignment_receives_authority',async()=>{
  const assignment=await load(repair.inputRef);
  assert.equal(assignment.workId,repair.id);assert.equal(assignment.id,undefined);
  const authority=await projectRosterWorkflowBuilderAuthorityV1({work:assignment,state,readArtifact:load});
  assert.deepEqual(authority?.value.query,query);
});
await check('real_author_units_reach_native_shape_without_rewriting_choices',()=>{
  const jobs=compileRosterWorkflowExperimentV1({order,scope:state.scope,namespace:'offline-explicit-upserts',
    evidenceDirectory:state.evidence,builderCandidateAuthority:{version:1,query}});
  const actual=jobs[0].inputs.request.value.args.candidateEdits;
  assert.equal(actual.unitsToUpsert.length,query.unitsToUpsert.length);
  for(const [i,unit]of actual.unitsToUpsert.entries()){
    assert.deepEqual(unit,{unitInstanceId:query.unitsToUpsert[i].unitInstanceId,recordKey:query.unitsToUpsert[i].recordKey,
      compositionKind:query.unitsToUpsert[i].compositionKind,upgrades:query.unitsToUpsert[i].upgradeSelections.map(u=>({upgradeName:u.upgradeName,
        ...(u.nominatedModelId?{nominatedModelId:u.nominatedModelId}:{})}))});
  }
  assert.deepEqual(actual.tacticalCardEdits,query.tacticalCardEdits);
});
await check('tool_input_repair_inherits_exact_author_query',async()=>{
  const context=await prepareRosterWorkflowMethodCompilationV1({state,work:repair,result:repairResult,readArtifact:load});
  assert.deepEqual(context.builderCandidateAuthority?.query,query);
  // No new repair may silently choose or rewrite a candidate.
  assert.throws(()=>compileRosterWorkflowExperimentV1({order:repairResult.value.workOrders[0],scope:state.scope,
    namespace:'offline-new-repair',evidenceDirectory:state.evidence,...context}),/BUILDER_CANDIDATE_AUTHOR_OWNERSHIP/);
  // The old executed repair remains original evidence, not retroactively edited.
  const retained=compileRosterWorkflowExperimentV1({order:repairResult.value.workOrders[0],scope:state.scope,
    namespace:repair.id+':order0',retainedWork:state.work,evidenceDirectory:state.evidence,...context});
  assert.deepEqual(retained[0],state.work.find(w=>w.id===retained[0].id));
  assert.equal(retained[0].resultRef,state.events.find(e=>e.sequence===795).resultRef);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
});
const report={status:checks.every(c=>c.pass)?'passed':'failed',sourceEvents:[768,780,785,791,795],checks,
  providerCalls:0,nativeCalls:0,productionWrites:0};
const out=await fs.mkdtemp(path.resolve('build/slice272-builder-projection-c12-'));
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
