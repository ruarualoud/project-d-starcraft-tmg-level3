// Actual review58 rejected a source-backed/expected mechanism as an already
// measured result while separately supporting the same IMPACT source profile.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterComparisonPreflightContractRepairV1,rosterComparisonPurposeFromProposalV1,
  assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonGroundingV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const result=JSON.parse(await fs.readFile(base+'/result-58.json','utf8'));
const work=state.work.find(w=>w.resultRef===result.reviewResultRef),design=state.work.find(w=>w.resultRef===result.designResultRef);
const out=await fs.mkdtemp(root+'/build/slice272-preflight-stage-c12-');
const report={status:'running',sourceReview:work.resultRef,sourceDesign:design.resultRef,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const repair=await rosterComparisonPreflightContractRepairV1({work,readArtifact});
  assert.equal(repair?.engineeringChangeId,'comparison-preexecution-claim-stages-v2','Real reviewer stage-confusion needs one same-design review, not another author rewording loop');
  assert.equal(repair.historyReset,false);assert.equal(repair.designChanged,false);assert.equal(repair.nativeReplay,false);
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(design.resultRef));
  const catalogue=design.inputs.comparisonCapabilities.value;
  const grounding=rosterComparisonGroundingV1({purpose,designResultRef:design.resultRef,catalogue,
    ownerRequest:design.inputs.redesignContract.value.source.request});
  assert.equal(grounding.version,2);
  assert.deepEqual(grounding.claims.map(c=>c.quote),purpose.mechanismSteps);
  assert.ok(grounding.epistemicStages.source_rule);assert.ok(grounding.epistemicStages.expected_mechanism);
  assert.ok(grounding.epistemicStages.computed_observation);assert.equal(grounding.mechanicalTruthProven,false);
  const admission=await assessRosterComparisonDecisionPreflightV1({state,work:design,preflight:work,readArtifact});
  assert.equal(admission.status,'grounding_review_required');
  report.checks.push('same original design/quotes/choice/source; no Host green verdict; only a stage-correct independent re-review permitted');
  const repaired=structuredClone(work);repaired.controlledRecovery={engineeringChangeId:repair.engineeringChangeId};
  const call=work.operationState.calls.at(-1),request=structuredClone(await readArtifact(call.requestRef));
  request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonGrounding.value=grounding;
  assert.equal(await rosterComparisonPreflightContractRepairV1({work:repaired,readArtifact:async ref=>ref===call.requestRef?request:readArtifact(ref)}),null);
  assert.equal(await rosterComparisonPreflightContractRepairV1({work:{...work,status:'running'},readArtifact}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);
  report.checks.push('no repeat recovery under repaired contract, running-work guard, original checkpoint unchanged');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
