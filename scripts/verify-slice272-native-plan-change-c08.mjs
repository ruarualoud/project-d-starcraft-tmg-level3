// C08 boundary: same authored text must not mask a stale Native Plan selection.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {applyRosterWorkflowDraftV1,ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {createRosterCandidateV1,createRosterPlanV1} from '../packages/roster-strategist/roster-plan-contracts-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c08-native-plan-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
  const draft=copy(prepared.initial),units=copy(draft.plan.rosterCandidate.units);
  assert.equal(units[0].compositionKind,'small');units[0].compositionKind='large';
  // Constructor arguments omit optional selections; stored records use null.
  for(const unit of units)unit.upgradeSelections=unit.upgradeSelections.map(upgrade=>Object.fromEntries(Object.entries(upgrade).filter(([,value])=>value!==null)));
  draft.plan=createRosterPlanV1({...draft.plan,rosterCandidate:createRosterCandidateV1({...draft.plan.rosterCandidate,units})});
  const before=copy(draft),mutation={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,
    plan:Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null])),retainedSectionReasons:[]};
  mutation.plan.publicSummaryText=draft.plan.publicSummaryText;
  const result=applyRosterWorkflowDraftV1({draft,expectedRevision:draft.revision,mutation,publicReason:'Injected stale Plan representation; use the unchanged real Builder selection.',
    builderPort:{evaluateRosterCandidate(candidate){assert.deepEqual(candidate,prepared.initial.candidateInput);return copy(prepared.fixedTransition.verdict);}}});
  assert.equal(result.applied,true,'Same text must not suppress the current Native canonical-selection correction');
  assert.equal(result.receipt.armyChanged,false);assert.equal(result.receipt.canonicalCandidateChanged,true);
  assert.deepEqual(result.receipt.revisedSectionKeys,['rosterCandidate']);
  assert.equal(result.draft.plan.rosterCandidate.units[0].compositionKind,'small');
  assert.deepEqual(result.draft.candidateInput,prepared.initial.candidateInput);
  assert.deepEqual(result.draft.plan.deploymentConcept,before.plan.deploymentConcept);
  assert(result.draft.pendingReviewSections.includes('componentPurposes'));
  assert.equal(result.receipt.acceptanceGranted,false);assert.deepEqual(draft,before);
  report.checks.push('same authored content still corrects the stale Plan selection via saved current Native audit, without changing the army or fabricating approval');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
