// Real135/139 substituted an owner's stated preference for objective/cost
// justification. Prove separate admission obligations, not LLM correctness.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {rosterComparisonPurposeFromProposalV1,assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonGroundingV1,rosterComparisonOwnerReturnV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {createRosterComparisonPreflightWorkV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12',bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const old=JSON.parse(await fs.readFile(base+'/result-135.json','utf8'));
const work=state.work.find(w=>w.resultRef===old.designResultRef),review=state.work.find(w=>w.resultRef===old.reviewResultRef);
const ids=['decision_objective_consequence','decision_opportunity_cost','decision_result_discrimination'];
const out=await fs.mkdtemp(root+'/build/slice272-decision-value-dimensions-c12-');
const report={sourceReview:review.resultRef,providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef)),draft=await readArtifact(state.draftRef);
  const g=rosterComparisonGroundingV1({purpose,designResultRef:work.resultRef,catalogue:work.inputs.comparisonCapabilities.value,
    ownerRequest:work.inputs.redesignContract.value.source.request,draft});
  for(const id of ids)assert.ok(g.obligations.some(o=>o.checkId===id),'missing independent value obligation: '+id);
  const admission=await assessRosterComparisonDecisionPreflightV1({state,work,preflight:review,readArtifact});
  assert.notEqual(admission.status,'accepted');
  const fresh=createRosterComparisonPreflightWorkV1({current:state,id:review.id+':injected-value-proof',
    cycleId:review.strategyComparisonDesignReviewCycleId,purposeWorkId:work.id,purposeResultRef:work.resultRef,
    toolDescriptor:review.inputs.tools.value,decisionContract:admission.contract,grounding:g});
  fresh.status='evidence_ready';fresh.resultRef='injected-review-only';
  for(const id of ids)assert.ok(fresh.inputs.review.value.obligations.some(o=>o.checkId===id));
  const sourceRef=(await readArtifact(review.resultRef)).value.checks[0].evidenceRefs[0];
  const checks=fresh.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',
    publicReason:'INJECTED control, not model semantic proof',conditions:[],dataQuestions:[],evidenceRefs:[sourceRef]}));
  const injected=items=>ref=>ref===fresh.resultRef?Promise.resolve({value:{checks:items}}):readArtifact(ref);
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight:fresh,readArtifact:injected(checks)})).status,'accepted');
  for(const id of ids){
    assert.notEqual((await assessRosterComparisonDecisionPreflightV1({state,work,preflight:fresh,
      readArtifact:injected(checks.filter(c=>c.checkId!==id))})).status,'accepted');
    const pending=structuredClone(checks),row=pending.find(c=>c.checkId===id);
    row.verdict='conditional';row.dataQuestions=[{question:'Specify the missing strategic justification',classification:'author_decision',publicReason:'Not yet justified',evidenceNumbers:[929]}];
    assert.notEqual((await assessRosterComparisonDecisionPreflightV1({state,work,preflight:fresh,readArtifact:injected(pending)})).status,'accepted');
    const returned=await rosterComparisonOwnerReturnV1({state:{...state,work:[...state.work,fresh]},
      cycle:{id:work.strategyComparisonDesignCycleId,comparisonPurposeWorkId:work.id,comparisonPreflightWorkId:fresh.id,
        comparisonResolved:false,comparisonPreflightAccepted:false},readArtifact:injected(pending)});
    assert.equal(returned?.reviewId,fresh.id);assert.equal(returned.hostChoosesStrategy,false);
  }
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('separate objective/cost/result-to-choice checks delivered by public preflight',
    'old aggregate cannot authorize; each omitted/unresolved dimension blocks and returns to strategy owner',
    'all-supported injection only proves engineering predicate, NOT genuine strategy quality');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
