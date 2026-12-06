// Concrete integration regression: the two paused-B CLI consumers filtered
// the legacy aggregate ID, dropping every new dimensional obligation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as readiness from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv');
const bytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(bytes);
const output=await fs.mkdtemp(path.join(root,'build/slice272-resource-entry-e4-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,requests:[]};
const originalRead=ref=>fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const draft=await originalRead(original.draftRef),verdict=await originalRead(draft.builderVerdictRef);
const wanted=['budget_facts','declared_choice','opportunity_cost'].map(s=>'resource_allocation:'+s);
try{
  for(const name of ['run-slice272-resource-author-c28.mjs','run-slice272-resource-review-c26.mjs']){
    let state={...copy(original),work:[],events:[],reads:[],acceptanceGranted:false};
    const artifacts=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
      get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):originalRead(ref),
      put:async body=>{const ref=hash(body);artifacts.set(ref,copy(body));return ref;}};
    const ready=readiness.assessRosterWorkflowReadinessV1({draft,verdict,state});
    let job=readiness.createRosterWorkflowReviewAssignmentsV1({state,readiness:ready}).find(w=>w.reviewDomain==='component_choices');
    const text=await fs.readFile(path.join(root,'scripts',name),'utf8');
    if(name.includes('author')){
      const line=text.split('\n').find(l=>l.includes('if(assessment.stoppedReviewDomains'))?.trim();
      assert.ok(line);
      const stopped=Function('assessment','return '+line.slice(3,-2));
      assert.equal(stopped({stoppedReviewDomains:[{domain:'component_choices',round:3}]}),true,
        'observer must consume the product stop-domain objects, not string membership');
    }
    // Execute only the actual repository-owned scope statement, not the CLI
    // module (which would initialize its real Provider/Native environment).
    const statement=text.split('\n').find(l=>l.includes('job.inputs.review.value.obligations=')
      ||l.includes('job=scopeRosterWorkflowResourceReviewV1(job)'))?.trim();
    assert.ok(statement,'scope selection must stay explicit and shared');
    job=Function('job','scopeRosterWorkflowResourceReviewV1',statement+';return job;')
      (job,readiness.scopeRosterWorkflowResourceReviewV1);
    assert.deepEqual(job.inputs.review.value.obligations.map(o=>o.checkId),wanted,name+' must not erase all new obligations');
    assert.deepEqual(job.inputs.reviewScope.value.obligations,job.inputs.review.value.obligations);
    const result={checks:wanted.map(checkId=>({checkId,verdict:'supported',dataQuestions:[]}))};
    assert.equal(readiness.assessRosterWorkflowResourceReviewV1({assignment:job,value:result}).passed,true);
    assert.equal(readiness.assessRosterWorkflowResourceReviewV1({assignment:job,value:{checks:result.checks.slice(0,2)}}).passed,false);
    result.checks[2].verdict='requires_revision';
    assert.equal(readiness.assessRosterWorkflowResourceReviewV1({assignment:job,value:result}).passed,false);
    result.checks[2].verdict='supported';result.checks[2].dataQuestions=[{classification:'necessary_fact',question:'fixture unresolved'}];
    assert.equal(readiness.assessRosterWorkflowResourceReviewV1({assignment:job,value:result}).passed,false);
    const descriptor=original.work.map(w=>w.inputs?.tools?.value?.laboratory).find(d=>d?.sourceStateHash===state.scope.source);
    let stop=false,captured;
    const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'resource-entry-offline',
      laboratory:{labDescriptor:()=>copy(descriptor)},builderPort:{evaluateRosterCandidate(){assert.fail('No Native call');}},
      createDraftContext(){assert.fail('No draft change');},shouldStopReadQuery:()=>stop,
      deliberation:{deliberate:async request=>{captured=copy(request);stop=true;throw Object.assign(Error('OFFLINE_ENTRY_CAPTURE_ONLY'),{dispatchOutcome:'not_dispatched'});}}});
    await run.enqueue([job]);await run.advance({concurrency:1});
    assert.ok(captured);
    const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    assert.equal(assignment.workId,job.id);
    const handles=new Map(captured.roleCommunication.reviewHandles.map(h=>[h.handle,h.checkId]));
    assert.deepEqual(assignment.inputs.review.value.obligations.map(o=>handles.get(o.checkId)),wanted);
    await fs.writeFile(path.join(output,name+'.request.json'),JSON.stringify(captured,null,2)+'\n');
    report.requests.push(name+'.request.json');report.checks.push(name+'实际筛选→产品入队→角色请求保留三项，缺项/未解不能完成');
  }
  const legacy={role:'roster_workflow_final_review',inputs:{review:{value:{domainId:'component_choices',obligations:[{checkId:'resource_allocation'}]}},reviewScope:{value:{obligations:[{checkId:'resource_allocation'}]}}}};
  assert.equal(readiness.assessRosterWorkflowResourceReviewV1({assignment:legacy,value:{checks:[{checkId:'resource_allocation',verdict:'supported',requiredData:[],requiredDecisions:[]}]}}).passed,true);
  report.checks.push('旧单项按原合同判定；新三项不由旧总标签补造');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message.slice(0,2500),stack:e.stack?.split('\n').slice(0,4)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),bytes);
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
