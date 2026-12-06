// Actual171: a review explicitly disclaims the nominated Creep Plan target,
// yet conditional was counted as permission to execute the no-Creep study.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonGroundingCheckPassedV1,rosterComparisonOwnerReturnV1}
  from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(raw);
const result=JSON.parse(await fs.readFile(base+'/result-171.json','utf8'));
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const work=state.work.find(w=>w.resultRef===result.designResultRef);
const preflight=state.work.find(w=>w.resultRef===result.reviewResultRef);
const checks=(await get(preflight.resultRef)).value.checks;
const out=await fs.mkdtemp(root+'/build/slice272-plan-target-admission-c12-');
const report={sourceResult:'result-171.json',providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  assert.equal(checks.find(c=>c.checkId==='plan_target_3').verdict,'conditional');
  const assessment=await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact:get});
  assert.equal(assessment.status,'review_required','a disclaimed nominated Plan target must not authorize the study');
  const ownerReturn=await rosterComparisonOwnerReturnV1({state,
    cycle:{...result.cycle,comparisonPreflightAccepted:false},readArtifact:get});
  assert.equal(ownerReturn?.reviewResultRef,preflight.resultRef);
  assert(ownerReturn.findings.some(c=>c.checkId==='plan_target_3'));
  assert.equal(ownerReturn.sourceRuleContext.previousReviewIsSourceAuthority,false);
  assert(ownerReturn.sourceRuleContext.definitions.some(d=>d.abilityName==='Medpack'&&d.phase==='movement'));
  report.checks.push('actual171 false approval rejected; same findings and frozen ability timing reach strategic owner');
  assert.equal(rosterComparisonGroundingCheckPassedV1(checks.find(c=>c.checkId==='bounded_executable_design')),true,
    'conditional method realization is not the same as an unsupported Plan target');
  const supported={...checks.find(c=>c.checkId==='plan_target_3'),verdict:'supported'};
  assert.equal(rosterComparisonGroundingCheckPassedV1(supported),true);
  report.checks.push('properly supported target and legitimate method delegation remain accepted');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);
  report.checks.push('historical approval, raw replies, draft and charges unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
