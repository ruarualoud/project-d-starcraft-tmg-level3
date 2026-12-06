// The real preflight source called valid draft-root addresses nonexistent.
// Exercise that source, not merely the value-review prompt added afterwards.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterComparisonGroundingV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const draft=await readArtifact(state.draftRef),work=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:purpose:v1');
const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef));
const params={purpose,designResultRef:work.resultRef,draft,catalogue:work.inputs.comparisonCapabilities.value,
  ownerRequest:work.inputs.redesignContract.value.source.request,valueApproval:work.inputs.decisionValueApproval.value};
const out=await fs.mkdtemp(path.join(root,'build/slice272-grounding-plan-address-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const actual=rosterComparisonGroundingV1(params);
  assert.ok(actual.planDecisionContext.targets.every(t=>t.status==='present'),'real grounding tells preflight that all three valid /plan paths are missing');
  assert.deepEqual(actual.planDecisionContext.targets.map(t=>t.value),[draft.plan.componentPurposes,draft.plan.scoreRoute,draft.plan.deploymentConcept]);
  assert.ok(actual.obligations.filter(o=>o.checkId.startsWith('plan_target_')).every(o=>!o.question.includes('此路径不存在')));
  const relative=structuredClone(purpose);
  relative.decisionTest.decisionUse.planPaths=purpose.decisionTest.decisionUse.planPaths.map(p=>p.slice(5));
  assert.deepEqual(rosterComparisonGroundingV1({...params,purpose:relative}).planDecisionContext.targets.map(t=>t.value),actual.planDecisionContext.targets.map(t=>t.value));
  const odd=structuredClone(purpose);odd.decisionTest.decisionUse.planPaths=['/plan/empty','/nullable','/plan/a~1b','/plan/nope','/plan/a~2b'];
  const result=rosterComparisonGroundingV1({...params,purpose:odd,draft:{plan:{empty:[],nullable:null,'a/b':3}}});
  assert.deepEqual(result.planDecisionContext.targets.map(t=>t.status),['present','present','present','missing','missing']);
  assert.deepEqual(result.planDecisionContext.targets.slice(0,3).map(t=>t.value),[[],null,3]);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.checks.push('actual preflight source resolves aliases with exact current values; both address bases equivalent; empty/null/escaped/missing/invalid stay distinct; no strategic approval');
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
