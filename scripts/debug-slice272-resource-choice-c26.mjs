// Concrete C r10 counterexample: correct budget + missing rationale were
// approved together. B's accepted remainder is the corresponding coverage gap.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as readinessApi from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const paths={B:root+'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f',
  C:root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2'};
const out=await fs.mkdtemp(root+'build/slice272-resource-choice-c26-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,semanticBehaviorProven:false};
try{
  const read=(arm,ref)=>fs.readFile(paths[arm]+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
  const failed=await read('C','630d25bc85e70d48e0e1d4a392284ce02060d7c2991e99be0bab94c8c52df089');
  const oldCheck=failed.value.checks.find(c=>c.checkId==='resource_allocation');
  assert.equal(oldCheck.verdict,'supported');
  assert(oldCheck.authoredChoices[0].publicReason.includes('does not explicitly justify'));
  report.counterexample={ref:'630d25bc85e70d48e0e1d4a392284ce02060d7c2991e99be0bab94c8c52df089',
    verdict:oldCheck.verdict,reason:oldCheck.publicReason,classification:oldCheck.dataQuestions[0]};
  assert.equal(typeof readinessApi.rosterWorkflowResourceChoiceContractV1,'function',
    'The budget check has no shared, independently calibrated choice-adequacy contract');
  for(const arm of ['B','C']){
    const bytes=await fs.readFile(paths[arm]+'/workflow.json','utf8'),saved=JSON.parse(bytes);
    const draft=await read(arm,saved.draftRef),verdict=await read(arm,draft.builderVerdictRef);
    const state={...saved,work:[]};
    const readiness=readinessApi.assessRosterWorkflowReadinessV1({draft,verdict,state});
    const job=readinessApi.createRosterWorkflowReviewAssignmentsV1({state,readiness})
      .find(w=>w.reviewDomain==='component_choices');
    const assignment={workId:job.id,role:job.role,scope:job.bindings,inputs:structuredClone(job.inputs),
      evidenceDirectory:saved.evidence.map((e,i)=>({...e,number:i+1,validity:'current',access:'available_unread'}))};
    const rubric=readinessApi.rosterWorkflowResourceChoiceContractV1(assignment);
    assert.equal(rubric.version,1);assert.equal(rubric.forceResourceExhaustion,false);
    assert.deepEqual(rubric.requiredDimensions,['budget_facts','declared_choice','opportunity_cost']);
    assert(rubric.calibration.some(c=>c.verdict==='requires_revision'&&c.classification==='author_decision'));
    assert(rubric.calibration.some(c=>c.verdict==='requires_revision'&&c.classification==='authored_choice'));
    assert(rubric.calibration.some(c=>c.verdict==='conditional'&&c.classification==='authored_choice'));
    assert.deepEqual(rubric.resourceFacts,readiness.mechanicalFacts.resourceAllocation);
    const author={role:'roster_workflow_strategy_decision',inputs:{requirements:{value:readiness},
      wholeDraft:{value:{mode:draft.mode,rosterEditAuthority:'agent_may_reselect_after_evidence'}}}};
    assert.deepEqual(readinessApi.rosterWorkflowResourceChoiceContractV1(author).requiredDimensions,rubric.requiredDimensions);
    assert.equal(readinessApi.rosterWorkflowResourceChoiceContractV1({role:'roster_workflow_experiment_planner',inputs:assignment.inputs}),null);
    assert.equal(readinessApi.rosterWorkflowResourceChoiceContractV1({role:'roster_workflow_final_review',inputs:{
      ...assignment.inputs,review:{value:{domainId:'map_and_arrival'}}}}),null);
    report.checks.push(arm+': source budget + shared author/reviewer rubric; fact and unrelated domain roles excluded');
    // Actual product request constructor, in-memory artifact writes only.
    // No provider output is fabricated; stop exactly before dispatch.
    const memory=new Map();state.work=[job];
    const store={load:async()=>state,get:async ref=>memory.has(ref)?memory.get(ref):read(arm,ref),
      put:async value=>{const ref='c26-memory-'+memory.size;memory.set(ref,structuredClone(value));return ref;}};
    let request;
    const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'c26-'+arm,
      deliberation:{deliberate(){assert.fail('No provider call in the engineering gate');}},
      onRequest:async q=>{request=q;throw Error('C26_CAPTURED_BEFORE_PROVIDER');}});
    await assert.rejects(()=>execute(assignment,{checkpointOperation:async()=>{},
      readEvidence:async()=>{throw Error('UNEXPECTED_IMPLICIT_SOURCE_READ');}}),/C26_CAPTURED_BEFORE_PROVIDER/);
    assert.deepEqual(request.promptNodes.find(n=>n.kind==='resource_allocation_decision_contract'),rubric);
    await fs.writeFile(out+'/'+arm+'-request.json',JSON.stringify(request,null,2));
    assert.equal(await fs.readFile(paths[arm]+'/workflow.json','utf8'),bytes);
    report.checks.push(arm+': real read-role outgoing request contains rubric; original workflow unchanged');
  }
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
