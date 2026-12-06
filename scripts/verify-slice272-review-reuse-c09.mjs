// Concrete C09 regression: changing one Plan section requeues all six passed
// domains. Inject labelled reviewer replies into an isolated real file store;
// no Provider, Native replay, original workflow mutation or strategy assertion.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {applyRosterWorkflowDraftV1,projectRosterWorkflowDraftV1,ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {publishRosterWorkflowPlanBlocksV1} from '../packages/roster-strategist/roster-workflow-plan-blocks-v1.mjs';
import {createRosterWorkflowReviewAssignmentsV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c09-review-reuse-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const remainingFrom=process.argv[2]??null;
if(remainingFrom){
  const previous=JSON.parse(await fs.readFile(path.join(remainingFrom,'result.json'),'utf8'));
  assert.equal(previous.checks.length,8);assert.match(previous.error.message,/newly failed current review/u);
  report.reusedPassedPrefix={directory:remainingFrom,checks:previous.checks,reexecuted:false};
  const priorStore=createRosterDecisionWorkflowStoreV1({directory:path.join(remainingFrom,'workflow')}),ownGet=store.get;
  store.get=async ref=>{try{return await ownGet(ref);}catch(error){if(error.code!=='ENOENT')throw error;return priorStore.get(ref);}};
}
const verdict=prepared.fixedTransition.verdict,initial=copy(prepared.initial);
// The C06 fixture resets its draft counter but retains real Plan history.
// Start beyond that history; do not collide with a saved workflow-revision ID.
initial.revision=Math.max(initial.revision,...initial.plan.revisions.map(r=>Number(/^workflow-revision-(\d+)$/u.exec(r.revisionId)?.[1]??0)));
const builderPort={evaluateRosterCandidate(candidate){assert.deepEqual(candidate,initial.candidateInput);return copy(verdict);}};
const patch=plan=>({unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,
  plan:{...Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null])),...plan},retainedSectionReasons:[]});
const lab=scope=>({labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c09-injected',sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),
  describeQueryContext(){report.nativeCalls++;assert.fail('No Native query');}});
const product=scope=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope,sessionId:'c09-injected',builderPort,
  laboratory:lab(scope),deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
  createDraftContext(){assert.fail('No scene rebuild');}});
async function publish(draft,scope){
  const core=await createRosterDecisionWorkflowV1({store,execute(){assert.fail('No execution');}});
  await core.dispatch({type:'publish_evidence',id:`draft:r${draft.revision}:summary`,kind:'proposal',title:'Injected draft',bindings:scope,
    conditions:['Injected test author declarations, not actual strategy'],value:projectRosterWorkflowDraftV1(draft)});
  await core.dispatch({type:'publish_evidence',id:`draft:r${draft.revision}:builder`,kind:'tool_receipt',title:'Saved Native audit',bindings:scope,
    conditions:['Exact saved audit, no new Native execution'],value:verdict});
  await publishRosterWorkflowPlanBlocksV1(core,{plan:draft.plan,bindings:scope,prefix:`draft:r${draft.revision}:plan`});
}
try{
  let before,scope;
  if(remainingFrom){
    before=JSON.parse(await fs.readFile(path.join(remainingFrom,'prepared-checkpoint.json'),'utf8'));scope=before.scope;
    await store.save(before);
  }else{
  // The historical input had an undeclared schedule. This explicit test-only
  // declaration enables the review seam; it is not a generated Plan result.
  const mutation=patch({scoreRoute:{...copy(initial.plan.scoreRoute),scheduleStatus:'declared',targetVpSchedule:[{window:'Injected test condition, not actual prediction',plannedCumulativeVp:1}]}});
  const transition=applyRosterWorkflowDraftV1({draft:initial,expectedRevision:initial.revision,mutation,
    publicReason:'Injected test schedule declaration',evidenceRefs:[],builderPort});
  let draft={...transition.draft,builderVerdictRef:await store.put(verdict)};
  scope={army:hash(draft.candidateInput),plan:draft.plan.planHash,rules:'c09-rules',map:'c09-map',source:'c09-source'};
  await store.save({schema:'roster_decision_workflow_v1',scope,draftRef:await store.put(draft),draftRevision:draft.revision,
    evidence:[],events:[],reads:[],work:[],acceptanceGranted:false});
  await publish(draft,scope);
  let app=await product(scope),first=await app.requestFinalReviews();
  assert.equal(first.readiness.mechanicalReady,true,JSON.stringify(first.readiness.mechanicalBlockers));
  assert.equal(first.scheduled.length,6);
  let state=await store.load();
  for(const work of state.work){
    const value={checks:work.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'Injected passing review, not strategic proof',evidenceRefs:[],conditions:['Test only'],dataQuestions:[]}))};
    const requestRef=await store.put({injected:true,promptNodes:[{kind:'workflow_role_assignment',workId:work.id,role:work.role,inputs:copy(work.inputs)}]});
    const replyRef=await store.put({injected:true,content:value});
    work.resultRef=await store.put({kind:'proposal',conditions:['Injected reviewer completion'],value});
    work.status='evidence_ready';work.operationState={pending:null,calls:[{requestRef,replyRef}]};
    // Explicitly record the actual supplied Plan/summary dependencies.
    for(const input of Object.values(work.inputs))if(input.source==='evidence')state.reads.push({consumer:work.id,evidenceId:input.id,pointer:input.pointer});
  }
  await store.save(state);const originals=copy(state.work);
  const changed=applyRosterWorkflowDraftV1({draft,expectedRevision:draft.revision,
    mutation:patch({lossResourceBudget:{...copy(draft.plan.lossResourceBudget),plannedLossBudget:draft.plan.lossResourceBudget.plannedLossBudget.map(row=>({...row,plannedMaximumLoss:row.plannedMaximumLoss+1}))}}),
    publicReason:'Injected local loss-plan edit; not a changed map or opponent hypothesis',evidenceRefs:[],builderPort});
  assert.equal(changed.applied,true);
  draft={...changed.draft,builderVerdictRef:await store.put(verdict)};scope={...scope,plan:draft.plan.planHash};
  state.scope=scope;state.draftRevision=draft.revision;state.draftRef=await store.put(draft);
  for(const work of state.work)work.status='superseded';
  await store.save(state);await publish(draft,scope);
  before=copy(await store.load());
  await fs.writeFile(path.join(output,'prepared-checkpoint.json'),JSON.stringify(before));
  app=await product(scope);const next=await app.requestFinalReviews();
  await fs.writeFile(path.join(output,'review-selection.json'),JSON.stringify(next,null,2)+'\n');
  assert.equal(next.scheduled.length,4,'An unrelated loss-plan edit must not requeue map and opponent domains');
  assert.deepEqual(next.reused.map(r=>r.reviewDomain).sort(),['map_and_arrival','opponent_and_counters']);
  const after=await store.load();
  for(const old of originals){const kept=after.work.find(w=>w.id===old.id);assert.equal(kept.resultRef,old.resultRef);assert.deepEqual(kept.inputs,old.inputs);}
  assert.equal(after.work.length,10,'Reuse must not forge new reviewer work/results');
  report.checks.push('local loss edit schedules four affected domains and reuses two immutable original reviews with provenance');
  const assessment=await app.finalAssessment();assert.equal(assessment.readyForRelease,false);
  assert.equal(assessment.semanticIssues.length,4);
  assert.equal(assessment.reviewRefs.filter(r=>r.reuseProof).length,2);
  app=await product(scope);const cold=await app.requestFinalReviews();assert.equal(cold.scheduled.length,0);assert.equal(cold.reused.length,2);
  assert.deepEqual((await app.finalAssessment()).reviewRefs,assessment.reviewRefs);
  report.checks.push('same cold product path preserves reuse, no replay or whole-Plan approval; four reviews remain pending');
  const completed=await store.load();
  for(const work of completed.work.filter(w=>w.draftRevision===completed.draftRevision)){
    work.resultRef=await store.put({kind:'proposal',conditions:['Injected affected-domain completion; not model strategy evidence'],value:{checks:
      work.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'Injected scoped review',dataQuestions:[]}))}});
    work.status='evidence_ready';
  }
  await store.save(completed);
  const complete=await (await product(scope)).finalAssessment();
  assert.equal(complete.readyForRelease,true);assert.equal(complete.reviewRefs.length,6);
  assert.equal(complete.reviewRefs.filter(r=>r.reuseProof).length,2);assert.equal(complete.acceptanceGranted,false);
  report.checks.push('four new injected passes plus two original passes satisfy the actual product assessment, without forging six new reviews');

  // Each variant starts at the same pre-enqueue checkpoint, not a repeated
  // successful command. They test distinct invalidation boundaries.
  async function variant(label,change,expectedReused){
    const s=copy(before);await change(s);await store.save(s);
    const p=await product(s.scope),r=await p.requestFinalReviews();
    assert.deepEqual(r.reused.map(x=>x.reviewDomain).sort(),expectedReused.sort(),label);
    report.checks.push(label);
  }
  await variant('actual extra Plan read invalidates nominally unaffected map review',async s=>{
    s.reads.push({consumer:originals.find(w=>w.reviewDomain==='map_and_arrival').id,evidenceId:`draft:r${originals[0].draftRevision}:plan:lossResourceBudget`,pointer:''});
  },['opponent_and_counters']);
  await variant('new native evidence reopens review instead of silently keeping old conclusions',async s=>{
    s.evidence.push({id:'injected-new-fact',artifactRef:await store.put({testOnly:true,contradiction:'explicit injected counterexample'}),kind:'tool_receipt',bindings:{rules:s.scope.rules,map:s.scope.map,army:s.scope.army,source:s.scope.source},conditions:['Synthetic counterexample, not Native truth'],availability:'available'});
  },[]);
  await variant('missing original dependency disallows reuse',async s=>{
    s.evidence.find(e=>e.id===`draft:r${originals[0].draftRevision}:plan:deploymentConcept`).availability='missing';
  },['opponent_and_counters']);
  await variant('legacy untracked reviews are not retroactively approved',async s=>{
    for(const w of s.work)delete w.inputs.reviewScope;
  },[]);
  await variant('changed rules scope invalidates old approval',async s=>{s.scope.rules='c09-new-rules';},[]);
  }
  // Continue only the last failing boundary. Build a CURRENT assignment;
  // retaining old input references made the previous injected job superseded.
  await store.save(copy(before));
  const freshProduct=await product(scope),observed=await freshProduct.inspect(),readiness=await freshProduct.readiness();
  const currentJob=createRosterWorkflowReviewAssignmentsV1({state:observed,readiness}).find(w=>w.reviewDomain==='combat_and_losses');
  const resultRef=await store.put({kind:'proposal',conditions:['Injected counterexample'],value:{checks:[{checkId:'combat_and_losses',verdict:'contradicted',
      publicReason:'Injected loss assumption contradicts a map route claim',dataQuestions:[{question:'Verify the exact relied-on route condition',classification:'necessary_fact'}]}]}});
  const withCounterexample=copy(before);withCounterexample.work.push({...currentJob,resultRef,status:'evidence_ready'});
  await store.save(withCounterexample);
  const counter=await (await product(scope)).requestFinalReviews();assert.deepEqual(counter.reused,[]);
  assert.equal(counter.scheduled.length,5,'Reopen other domains; preserve the actual current failed job');
  report.checks.push('a newly failed current review reopens reused domains without erasing its concrete gap');
  const reopened=await (await product(scope)).finalAssessment();
  const issue=reopened.semanticIssues.find(i=>i.checkId==='combat_and_losses');
  assert(issue.assignedClaimPaths.includes('/lossResourceBudget'));assert(issue.closureCondition);
  assert.equal(issue.dataQuestions[0].classification,'necessary_fact');
  report.checks.push('failed checks carry assigned claim paths, the unchanged model gap and fixed closing condition to the fact/author owner');
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
