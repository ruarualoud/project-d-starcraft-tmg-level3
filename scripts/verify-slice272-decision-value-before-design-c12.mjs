// Actual196 has source-matched fields but an unreviewed strategic tradeoff.
// It must not dispatch a method designer merely because its wire shape passed.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(directory+'/artifacts/'+ref+'.json','utf8'));
const draft=await readArtifact(state.draftRef),saved=JSON.parse(await fs.readFile(base+'/result-196.json','utf8'));
const cycle=saved.cycle;
const out=await fs.mkdtemp(root+'/build/slice272-decision-value-before-design-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact});
  assert.equal(source.authorWorkId,saved.ownerWorkId);
  const calls=[];
  await progressRosterProductComparisonV1({state,draft,cycle,allowDecision:true,run:{readArtifact,
    requestStrategicComparisonDesign:async input=>calls.push({kind:'design',input}),
    requestComparisonDecisionValueReview:async input=>calls.push({kind:'decision_value',input})}});
  report.actual196Scheduled=calls.map(row=>row.kind);
  assert.deepEqual(report.actual196Scheduled,['decision_value'],
    'actual196 must review decision relevance BEFORE spending a design call');
  report.checks.push('actual196 product scheduler requests value review, not a new design');
  const {createRosterComparisonValueReviewWorkV1,assessRosterComparisonValueReviewV1,
    requireRosterComparisonValueApprovalV1,ROSTER_COMPARISON_VALUE_OBLIGATIONS_V1}=await import('../packages/roster-strategist/roster-comparison-value-review-v1.mjs');
  const request=JSON.parse(await fs.readFile(base+'/request-196.json','utf8')).request;
  const capabilityInput=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentToolCapabilities;
  // The actual196 prompt contains the index, not the Native body. Follow its
  // real immutable artifact navigation exactly as the product does.
  const catalogue=await readArtifact(capabilityInput.artifactRef);
  assert.equal(catalogue.schema,'roster_design_tool_capabilities_v1');
  const work=createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue});
  assert.equal(work.role,'roster_workflow_final_review');
  assert.deepEqual(work.inputs.review.value.obligations.map(o=>o.checkId),ROSTER_COMPARISON_VALUE_OBLIGATIONS_V1.map(o=>o.checkId));
  assert.equal(work.inputs.rejectedDesignReview,undefined);
  assert.equal(work.inputs.comparisonPurpose,undefined);
  assert.deepEqual(work.inputs.decisionValueContext.value.proposal,source.request);
  assert.equal(work.inputs.decisionValueContext.value.rulePremises.status,'bound');
  const withWork={...state,work:[...state.work,work]};
  assert.equal((await assessRosterComparisonValueReviewV1({state:withWork,draft,source,readArtifact})).status,'pending');
  calls.length=0;
  await progressRosterProductComparisonV1({state:withWork,draft,cycle,allowDecision:true,run:{readArtifact,
    requestStrategicComparisonDesign:async input=>calls.push({kind:'design',input}),
    requestComparisonDecisionValueReview:async input=>calls.push({kind:'decision_value',input})}});
  assert.equal(calls.length,0,'pending exact review is not enqueued again');
  report.checks.push('same ordinary reviewer contract, complete proposal, no obsolete reviewer verdict; pending work deduplicates');
  const result={kind:'review',value:{checks:ROSTER_COMPARISON_VALUE_OBLIGATIONS_V1.map(o=>({checkId:o.checkId,
    verdict:'supported',publicReason:'Synthetic transport injection, NOT strategic evidence.',dataQuestions:[],
    evidenceRefs:[{id:'role:'+source.authorWorkId,artifactRef:source.authorResultRef}]}))}};
  const fakeRef='synthetic-decision-value-result';
  const completed={...withWork,work:withWork.work.map(w=>w.id===work.id?{...w,status:'evidence_ready',resultRef:fakeRef}:w)};
  const read=ref=>ref===fakeRef?Promise.resolve(result):readArtifact(ref);
  result.value.checks[1].verdict='requires_revision';
  const rejected=await assessRosterComparisonValueReviewV1({state:completed,draft,source,readArtifact:read});
  assert.equal(rejected.status,'rejected');
  assert.throws(()=>requireRosterComparisonValueApprovalV1(rejected),/DECISION_VALUE_REQUIRED/);
  calls.length=0;
  await progressRosterProductComparisonV1({state:completed,draft,cycle,allowDecision:true,run:{readArtifact:read,
    requestDecision:async input=>calls.push({kind:'owner',input}),
    requestStrategicComparisonDesign:async input=>calls.push({kind:'design',input})}});
  assert.deepEqual(calls.map(c=>c.kind),['owner']);
  assert.equal(calls[0].input.inputs.rejectedDesignReview,undefined);
  assert.equal(calls[0].input.inputs.decisionValueReview.id,'role:'+work.id);
  report.checks.push('negative value review returns exact defects to the strategic owner, never the method designer');
  result.value.checks[1].verdict='supported';
  const accepted=await assessRosterComparisonValueReviewV1({state:completed,draft,source,readArtifact:read});
  assert.equal(accepted.status,'accepted');assert.equal(accepted.strategyApproved,false);
  assert.equal(requireRosterComparisonValueApprovalV1(accepted).mayDesign,true);
  calls.length=0;
  await progressRosterProductComparisonV1({state:completed,draft,cycle,allowDecision:true,run:{readArtifact:read,
    requestStrategicComparisonDesign:async input=>calls.push({kind:'design',input})}});
  assert.deepEqual(calls.map(c=>c.kind),['design']);
  const changed={...source,request:{...source.request,decisionToEnable:'A different actual choice'}};
  assert.equal((await assessRosterComparisonValueReviewV1({state:completed,draft,source:changed,readArtifact:read})).status,'required');
  report.checks.push('accepted exact proposal may design only; changed choice cannot reuse approval');
  const {rosterComparisonGroundingV1}=await import('../packages/roster-strategist/roster-comparison-grounding-v1.mjs');
  const oldPurpose=state.work.find(w=>w.id===cycle.comparisonPurposeWorkId);
  const {rosterComparisonPurposeFromProposalV1}=await import('../packages/roster-strategist/roster-comparison-purpose-v1.mjs');
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(oldPurpose.resultRef));
  const ground=rosterComparisonGroundingV1({purpose,designResultRef:oldPurpose.resultRef,catalogue,
    ownerRequest:source.request,draft,valueApproval:accepted.approval});
  assert.ok(ground.obligations.every(o=>!ROSTER_COMPARISON_VALUE_OBLIGATIONS_V1.some(v=>v.checkId===o.checkId)),
    'later design review reuses decision-value acceptance instead of rerunning those same checks');
  assert.equal(ground.decisionValueApproval.reviewId,work.id);
  assert.ok(ground.obligations.some(o=>o.checkId==='owner_tradeoff_alignment'));
  report.checks.push('later review checks method/approved-choice alignment without rejudging the three value questions');
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
