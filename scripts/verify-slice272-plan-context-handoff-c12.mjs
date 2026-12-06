// Actual176 committed r3, but its old preflight kept returning the already
// superseded author. Exercise the ordinary coordinator; never mutate the run.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {createRosterComparisonPreflightWorkV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import * as records from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(raw);
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const draft=await get(state.draftRef),writer=state.work.findLast(w=>w.draftOutcomeRef);
const out=await fs.mkdtemp(root+'/build/slice272-plan-context-handoff-c12-');
const report={providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  assert.equal(draft.revision,3);assert.equal(writer.status,'superseded');
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  assert.equal(cycle.comparisonDecisionPreflight.status,'grounding_review_required');
  const calls=[];const run={readArtifact:get,requestStrategicComparisonDesignReview:async input=>calls.push(input)};
  const next=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(calls.length,1,'committed Plan must reach a current-context preflight, not silently stall');
  assert.deepEqual(next.scheduled,[calls[0].id]);
  const recheck=calls[0].planContextRecheck;
  assert.equal(recheck.sourceReviewId,cycle.comparisonPreflightWorkId);
  assert.deepEqual(recheck.changedPlanPaths,['/componentPurposes/3','/counterResponses/2']);
  assert.equal(recheck.nativeReplay,false);assert.equal(recheck.designChanged,false);
  report.checks.push('actual r3 schedules one same-design affected-context review');
  const review=createRosterComparisonPreflightWorkV1({current:state,...calls[0],
    decisionContract:cycle.comparisonDecisionPreflight.contract,
    grounding:cycle.comparisonDecisionPreflight.grounding,toolDescriptor:{},planContextRecheck:recheck});
  assert.equal(review.inputs.previousPreflight.id,'role:'+recheck.sourceReviewId);
  assert.deepEqual(review.inputs.planContextRecheck.value,recheck);
  assert.deepEqual(review.inputs.comparisonGrounding.value.planDecisionContext,recheck.currentPlanContext);
  const queued=structuredClone(state);queued.work.push({...review,status:'ready'});
  const queuedCycle=await assessRosterProductHypothesisCycleV1({state:queued,draft,readArtifact:get});
  const again=await progressRosterProductComparisonV1({run,state:queued,draft,cycle:queuedCycle,allowDecision:true});
  assert.deepEqual(again.scheduled,[]);assert.equal(calls.length,1);
  report.checks.push('exact before/after reaches review; pending same-context review is not duplicated');
  const unchanged=structuredClone(state),oldDraft=structuredClone(draft);
  const oldContext=recheck.previousPlanContext;
  for(const target of oldContext.targets){const parts=target.pointer.slice(1).split('/');let value=oldDraft.plan;
    for(const p of parts.slice(0,-1))value=value[p];value[parts.at(-1)]=structuredClone(target.value);}
  oldDraft.plan.publicSummaryText+=' unrelated wording only';
  const oldGet=ref=>ref===state.draftRef?Promise.resolve(oldDraft):get(ref);
  const unchangedCycle=await assessRosterProductHypothesisCycleV1({state:unchanged,draft:oldDraft,readArtifact:oldGet});
  assert.equal(unchangedCycle.comparisonPlanContextRecheck,null);
  report.checks.push('unrelated Plan wording does not buy another context review');
  const committed=await records.rosterWorkflowCompletedCommitV1({state,work:writer,readArtifact:get});
  assert.equal(committed?.outcomeRef,writer.draftOutcomeRef);assert.equal(committed.afterRevision,3);
  for(const variant of [{...writer,draftOutcomeRef:null},{...writer,operationState:{...writer.operationState,pending:{requestRef:'unknown'}}}])
    assert.equal(await records.rosterWorkflowCompletedCommitV1({state,work:variant,readArtifact:get}),null);
  const wrongScope=structuredClone(state);wrongScope.scope.plan='different';
  assert.equal(await records.rosterWorkflowCompletedCommitV1({state:wrongScope,work:writer,readArtifact:get}),null);
  report.checks.push('superseded writer recognized only by actual current committed receipt; uncertainty stays blocked');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);
  report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
