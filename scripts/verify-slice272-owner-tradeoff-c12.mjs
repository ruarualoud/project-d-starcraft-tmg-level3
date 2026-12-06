// Reproduce actual review60: stating 1 CP was accepted as justification for
// preferring any positive benefit, although the strategic owner never chose it.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonOwnerReturnV1,rosterComparisonGroundingV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonRedesignContractV1,rosterComparisonRedesignErrorsV1,projectRosterComparisonDesignHandoffV1}
  from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(before);
const readArtifact=async ref=>JSON.parse(await fs.readFile(directory+'/artifacts/'+ref+'.json','utf8'));
const saved=JSON.parse(await fs.readFile(base+'/result-60.json','utf8'));
const design=state.work.find(w=>w.resultRef===saved.designResultRef),review=state.work.find(w=>w.resultRef===saved.reviewResultRef);
const out=await fs.mkdtemp(root+'/build/slice272-owner-tradeoff-c12-');
const report={status:'running',sourceDesign:design.resultRef,sourceReview:review.resultRef,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const admission=await assessRosterComparisonDecisionPreflightV1({state,work:design,preflight:review,readArtifact});
  assert.equal(admission.status,'owner_tradeoff_required','A green reviewer cannot supply the strategic owner preference');
  const cycle={...saved.cycle,comparisonPreflightAccepted:false,comparisonResolved:false};
  const returned=await rosterComparisonOwnerReturnV1({state,cycle,readArtifact});
  assert.equal(returned?.reason,'strategic_owner_tradeoff_not_declared');
  assert.equal(returned.designRetryGranted,false);assert.equal(returned.hostChoosesStrategy,false);
  assert.equal(returned.purposeResultRef,design.resultRef);assert.equal(returned.reviewResultRef,review.resultRef);
  report.checks.push('actual accepted60 is not authority to invent resource preference; same issue goes once to strategic owner');
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(design.resultRef));
  const request=structuredClone(design.inputs.redesignContract.value.source.request);
  const catalogue=design.inputs.comparisonCapabilities.value;
  const grounding=rosterComparisonGroundingV1({purpose,designResultRef:design.resultRef,catalogue,ownerRequest:request});
  assert.equal(grounding.ownerTradeoff.status,'missing');assert.equal(grounding.mechanicalTruthProven,false);
  const assignment={role:'roster_workflow_strategy_decision',inputs:{
    strategicHypothesisChallenge:{value:{comparisonMemory:{cycleId:cycle.id,design:{workId:design.id,resultRef:design.resultRef,revision:15}}}},
    currentToolCapabilities:{value:catalogue}}};
  const contract=rosterComparisonRedesignContractV1(assignment);
  const decision={disposition:'retain',mutation:null,strategicChanges:[],nextInvestigation:null,workflowBlocker:null,
    comparisonClosureRequest:null,evidenceNumbers:request.evidenceNumbers,comparisonDesignRequest:request};
  assert.ok(rosterComparisonRedesignErrorsV1({contract,decision}).some(e=>e.code==='comparison_owner_tradeoff_required'));
  // Injected owner preference exercises handoff ONLY; it is not a model result,
  // accepted tactic, actual rule availability or permission to run an experiment.
  request.tradeoff={condition:'Synthetic bounded defense window with 1 CP committed to protecting the declared target.',
    acceptableCost:'Synthetic owner prefers any strictly positive charge-probability reduction within that committed budget; otherwise keep CP.',
    rationale:'Synthetic preference for testing transport, not evidence that this is a good game strategy.'};
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract,decision}),[]);
  const handoff=projectRosterComparisonDesignHandoffV1({contract,decision,replyRef:'synthetic-reply-not-production'});
  assert.deepEqual(handoff.request.tradeoff,request.tradeoff);assert.equal(handoff.planApprovalGranted,false);
  const declared=rosterComparisonGroundingV1({purpose,designResultRef:design.resultRef,catalogue,ownerRequest:request});
  assert.equal(declared.ownerTradeoff.status,'declared');assert.equal(declared.ownerTradeoff.strategyApproved,false);
  assert.ok(declared.obligations.some(o=>o.checkId==='owner_tradeoff_alignment'));
  // Supplying a policy is not retroactive permission: old review saw no policy.
  const altered=structuredClone(design);altered.inputs.redesignContract.value.source.request=request;
  const changed=await assessRosterComparisonDecisionPreflightV1({state,work:altered,preflight:review,readArtifact});
  assert.notEqual(changed.status,'accepted');
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),before);
  report.checks.push('new author request requires explicit preference; exact handoff; no Host valuation, no retroactive old-green approval, original state unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
