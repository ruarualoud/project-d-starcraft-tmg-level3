// Actual181 claims to correct the Creep response, but sends the existing value
// unchanged; the only real edit is System -> Systems. Reuse the saved Builder
// audit for this identical army. No new Native evaluation or product write.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {applyRosterWorkflowDraftV1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const raw=await fs.readFile(dir+'/workflow.json','utf8');
const draft=await get('68e154471a39303baf24352f16dcd5c3616fc4b9e7c7a1028c0cd8a90b1cffe1');
const reply=JSON.parse(await fs.readFile(base+'/reply-181.json','utf8'));
const decision=reply.output.decisions[0],verdict=await get(draft.builderVerdictRef);
const builderPort={evaluateRosterCandidate(candidate){assert.deepEqual(candidate,draft.candidateInput);return structuredClone(verdict);}};
const args={draft,expectedRevision:3,mutation:decision.mutation,strategicChanges:decision.strategicChanges,
  publicReason:decision.publicReason,builderPort};
const out=await fs.mkdtemp(root+'/build/slice272-declared-plan-delta-c12-');
const report={sourceReply:181,providerCalls:0,newNativeEvaluations:0,originalWrites:0,checks:[]};
try{
  let failure;try{applyRosterWorkflowDraftV1(args);}catch(error){failure=error;}
  assert.equal(failure?.code,'ROSTER_WORKFLOW_DECLARED_PLAN_CHANGE_UNCHANGED',
    'an unchanged Creep response cannot be committed as a newly repaired strategic intent');
  assert(failure.detail.unchangedClaims.some(c=>c.intentPath==='/counterResponses/2'));
  assert.equal(failure.detail.unchangedClaims[0].currentValue.responseText,draft.plan.counterResponses[2].responseText);
  report.checks.push('actual181 unchanged claim rejected with current source value before commit');
  const truthful={...structuredClone({...args,builderPort:undefined}),builderPort};
  truthful.strategicChanges=decision.strategicChanges.filter(c=>c.intentPath!=='/counterResponses/2');
  const changed=applyRosterWorkflowDraftV1(truthful);
  assert.equal(changed.applied,true);assert.deepEqual(changed.receipt.revisedSectionKeys,['componentPurposes']);
  assert.equal(changed.receipt.acceptanceGranted,false);
  report.checks.push('actual changed text is allowed, but never certified as better strategy');
  const keep={...structuredClone({...args,builderPort:undefined}),builderPort};
  keep.mutation.plan.componentPurposeEdits=null;keep.strategicChanges=[];
  const retained=applyRosterWorkflowDraftV1(keep);assert.equal(retained.status,'draft_unchanged');
  report.checks.push('honest no-change remains a no-change outcome');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
