// Concrete regression: supplying the identical Plan field caused a revision
// and another review. Use saved Native Builder output; no new game/Provider.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {applyRosterWorkflowDraftV1,projectRosterWorkflowDraftArgumentsV1,ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {projectRosterComparisonClosureHandoffV1,resolveRosterComparisonClosureRequestV1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
import {isRosterWorkflowUnchangedRevisionOutcomeV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c08-no-effect-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,savedAuditReads:0,productionWrites:0};
const remainingFrom=process.argv[2]??null;
if(remainingFrom){const prior=JSON.parse(await fs.readFile(path.join(remainingFrom,'result.json'),'utf8'));
  assert.equal(prior.checks.length,3);assert.equal(prior.error?.code,'ROSTER_WORKFLOW_EVIDENCE_INVALID');
  report.reusedPassedPrefix={directory:remainingFrom,checks:prior.checks,reexecuted:false};}
const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
const initial=copy(prepared.initial),verdict=prepared.fixedTransition.verdict;
const builderPort={evaluateRosterCandidate(candidate){assert.deepEqual(candidate,initial.candidateInput,'Only the exact saved audit is reusable');
  report.savedAuditReads++;return copy(verdict);}};
const blank=()=>({unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,
  plan:Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null])),retainedSectionReasons:[]});
const apply=mutation=>applyRosterWorkflowDraftV1({draft:copy(initial),expectedRevision:initial.revision,mutation,
  publicReason:'Explicit injected revision: verify actual content change, not strategy improvement.',evidenceRefs:[],builderPort});
try{
  const unchanged=blank();unchanged.plan.publicSummaryText=initial.plan.publicSummaryText;
  if(!remainingFrom){
  const same=apply(unchanged);
  assert.equal(same.applied,false,'Identical Plan text must not create another revision');
  assert.equal(same.status,'draft_unchanged');assert.equal(same.beforeRevision,same.afterRevision);
  assert.equal(same.planBeforeHash,same.planAfterHash);assert.deepEqual(same.revisedSectionKeys,[]);
  assert.equal(same.acceptanceGranted,false);assert.equal(same.strategyImprovementProven,false);
  report.checks.push('identical supplied field is an explicit unchanged outcome, not a revision or strategy improvement');

  const empty=apply(blank());assert.equal(empty.status,'draft_unchanged');
  const all=blank();
  for(const key of ['publicSummaryText','scoreRoute','lossResourceBudget','componentPurposes','deploymentConcept','opponentHypotheses','counterResponses','invalidationTriggers'])all.plan[key]=copy(initial.plan[key]);
  const allSame=apply(projectRosterWorkflowDraftArgumentsV1(all).mutation);
  assert.equal(allSame.applied,false);assert.deepEqual(allSame.revisedSectionKeys,[]);
  const keyed=blank(),purpose=copy(initial.plan.componentPurposes[0]);
  keyed.plan.componentPurposeEdits={upsert:[purpose],remove:[]};
  assert.equal(apply(projectRosterWorkflowDraftArgumentsV1(keyed).mutation).status,'draft_unchanged');
  report.checks.push('empty patch, full same-content sections and unchanged keyed record edits stay idempotent');

  const changed=blank();changed.plan.publicSummaryText=initial.plan.publicSummaryText+' [explicit changed test premise]';
  changed.plan.deploymentConcept=copy(initial.plan.deploymentConcept);
  const moved=apply(projectRosterWorkflowDraftArgumentsV1(changed).mutation);
  assert.equal(moved.applied,true);assert.deepEqual(moved.receipt.revisedSectionKeys,['publicSummaryText']);
  assert.deepEqual(moved.draft.pendingReviewSections,[...new Set([...initial.pendingReviewSections,'publicSummaryText'])]);
  assert.deepEqual(moved.draft.plan.deploymentConcept,initial.plan.deploymentConcept);
  report.checks.push('a real change still commits; identical accompanying sections do not acquire new review obligations');
  }

  const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
  const draft={...copy(initial),builderVerdictRef:await store.put(verdict)};
  const scope={army:hash(draft.candidateInput),plan:draft.plan.planHash,rules:'c08-injected-rules',map:'c08-injected-map',source:'c08-injected-source'};
  const decision={disposition:'revise',publicReason:'Explicit injected author claims a change, but supplied content is identical.',mutation:unchanged,
    strategicChanges:[{intentPath:'/plan/publicSummaryText',beforeIntent:'unchanged prior',afterIntent:'claimed new intent',decisionConsequence:'Injected mismatch, not true improvement'}],
    evidenceRefs:[],evidenceNumbers:[],dataQuestions:[],requiredData:[],requiredDecisions:[],alternatives:[],nextInvestigation:null,
    comparisonClosureRequest:null,comparisonDesignRequest:null,workflowBlocker:null};
  const resultRef=await store.put({kind:'proposal',conditions:['Explicit injected model decision; not new strategic evidence'],value:{decisions:[decision]}}),draftRef=await store.put(draft);
  await store.save({schema:'roster_decision_workflow_v1',scope,draftRef,draftRevision:initial.revision,evidence:[],events:[],reads:[],acceptanceGranted:false,
    work:[{id:'c08-injected-author',role:'roster_workflow_strategy_decision',bindings:scope,draftRevision:initial.revision,
      status:'evidence_ready',inputs:{},resultRef}]});
  const options={workflowStore:store,scope,sessionId:'c08-no-effect',builderPort,
    laboratory:{labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c08-no-effect',sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),
      describeQueryContext(){report.nativeCalls++;assert.fail('No Native query permitted');}},
    createDraftContext(){assert.fail('Unchanged draft must not rebuild a scene');},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No model call permitted');}}};
  let run=await createRosterDecisionWorkspaceRunV1(options);
  await run.advance();
  const state=await store.load(),outcome=await store.get(state.work[0].draftOutcomeRef);
  assert.equal(state.draftRef,draftRef);assert.equal(state.draftRevision,initial.revision);
  assert(!state.events.some(e=>e.type==='draft_committed'));assert.equal(outcome.status,'draft_unchanged');
  assert.deepEqual(outcome.decision,decision,'Preserve the requested decision; never invent a model retain');
  assert.deepEqual((await run.readiness()).activeWork,[]);assert.equal((await run.finalAssessment()).readyForRelease,false);
  const saved=copy(state),auditReads=report.savedAuditReads;
  run=await createRosterDecisionWorkspaceRunV1(options);await run.advance();
  assert.deepEqual(await store.load(),saved);assert.equal(report.savedAuditReads,auditReads);
  assert.deepEqual(await store.get(resultRef),{kind:'proposal',conditions:['Explicit injected model decision; not new strategic evidence'],value:{decisions:[decision]}});
  report.checks.push('real product normal/cold synchronization preserves one unchanged outcome, original reply and all draft identities; no automatic approval');
  assert.equal(isRosterWorkflowUnchangedRevisionOutcomeV1(outcome,decision),true);
  assert.equal(isRosterWorkflowUnchangedRevisionOutcomeV1({...outcome,acceptanceGranted:true},decision),false);
  assert.equal(isRosterWorkflowUnchangedRevisionOutcomeV1({...outcome,afterRevision:1},decision),false);

  // An already-correct Plan plus an explicit optional closure must still go
  // to its existing independent reviewer, never to another study or lost edge.
  const closureDecision={...copy(decision),dataQuestions:[{question:'Injected optional alternative',classification:'optional_probe',publicReason:'Unmeasured and not relied on',evidenceNumbers:[1]}],
    evidenceNumbers:[1],comparisonClosureRequest:{questionNumbers:[1],evidenceNumbers:[1],selectedOption:'Keep existing conditional allocation',
      declinedAlternative:'Do not fund the unmeasured alternative',decisionBasis:'Injected tradeoff for scheduling only',whyNoFurtherEvidenceNeeded:'No adopted fact uses this unmeasured alternative',
      unverifiedClaims:['Alternative remains unmeasured'],conditions:['Injected fixed scope'],reopenWhen:'A dependent assumption changes'}};
  const contract={kind:'comparison_closure_contract',version:1,cycleId:'c08-cycle',purposeWorkId:'c08-purpose',purposeResultRef:'c08-purpose-result',designRevision:1,assignedQuestions:['Injected optional alternative']};
  const closureReplyRef=await store.put({injected:true,decision:closureDecision});
  const closureHandoff=projectRosterComparisonClosureHandoffV1({contract,decision:closureDecision,replyRef:closureReplyRef});assert(closureHandoff);
  const closureRequestRef=await store.put({promptNodes:[contract,{kind:'workflow_role_assignment',workId:'c08-closure-author',inputs:{wholeDraft:{value:draft}}}]});
  const closureResultRef=await store.put({kind:'proposal',value:{decisions:[closureDecision],originalReplyRef:closureReplyRef,comparisonClosureHandoff:closureHandoff}});
  const closureOutcomeRef=await store.put({...outcome,decision:closureDecision});
  const closureState={...copy(saved),work:[{id:'c08-purpose',resultRef:'c08-purpose-result',strategyComparisonDesignCycleId:'c08-cycle',designRevision:1},
    {id:'c08-closure-author',role:'roster_workflow_strategy_decision',status:'evidence_ready',bindings:scope,draftRevision:draft.revision,
      resultRef:closureResultRef,draftOutcomeRef:closureOutcomeRef,operationState:{pending:null,calls:[{requestRef:closureRequestRef,replyRef:closureReplyRef}]}}]};
  const cycle={id:'c08-cycle',comparisonPurposeWorkId:'c08-purpose',comparisonPurposeResultRef:'c08-purpose-result'};
  const resolved=await resolveRosterComparisonClosureRequestV1({state:closureState,cycle,readArtifact:store.get});
  assert(resolved);assert.deepEqual(resolved.request,closureDecision.comparisonClosureRequest);
  assert.equal(resolved.reviewId,'c08-closure-author:closure-review:v1');
  assert.equal(await resolveRosterComparisonClosureRequestV1({state:{...closureState,scope:{...scope,map:'different'}},cycle,readArtifact:store.get}),null);
  assert.equal(projectRosterComparisonClosureHandoffV1({contract,decision:{...closureDecision,dataQuestions:[{...closureDecision.dataQuestions[0],classification:'necessary_fact'}]},replyRef:closureReplyRef}),null);
  report.checks.push('unchanged revision preserves explicit optional closure for independent review; no approval, stale scope or necessary-fact waiver');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
