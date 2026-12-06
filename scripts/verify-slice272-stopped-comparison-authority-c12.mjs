// Actual173/174 attempts to call a rejected comparison "authorized" and send
// it through ordinary investigation. Verify the shared author contract, not
// a prose keyword or an unrelated schema/path error.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as redesign from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(raw);
const q=JSON.parse(await fs.readFile(base+'/request-174.json','utf8')).request;
const output=JSON.parse(await fs.readFile(base+'/reply-174.json','utf8')).output;
const assignment=q.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const work=state.work.find(w=>w.id===assignment.workId);
const out=await fs.mkdtemp(root+'/build/slice272-stopped-comparison-authority-c12-');
const report={sourceRequest:174,providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  const contract=redesign.rosterComparisonRedesignContractV1(assignment);
  const errors=redesign.rosterComparisonRedesignErrorsV1({contract,decision:output.decision});
  assert(errors.some(e=>e.code==='comparison_preflight_blocks_measurement'),
    'a new ordinary investigation cannot authorize the explicitly stopped comparison');
  assert.equal(contract.executionAuthority.status,'not_authorized');
  assert.equal(contract.executionAuthority.purposeWorkId,assignment.inputs.comparisonOwnerReturn.value.purposeWorkId);
  report.checks.push('actual174 paired measurement rejected using current author-return authority');
  const fact=structuredClone(output.decision);
  fact.nextInvestigation.proofContract.obligations[0].observation='source_rule';
  fact.nextInvestigation.proofContract.obligations[0].proofRequirement='source_definition';
  assert.equal(redesign.rosterComparisonRedesignErrorsV1({contract,decision:fact}).length,0);
  assert.equal(redesign.rosterComparisonRedesignErrorsV1({contract:{...contract,executionAuthority:null},decision:output.decision}).length,0);
  report.checks.push('rule-source investigation remains possible; historical replies are not retroactively changed');
  const recovery=redesign.projectRosterComparisonAuthorityRecoveryV1({work,request:q,output});
  assert(recovery);assert.equal(recovery.providerReplay,false);
  const already=structuredClone(work);already.failureHistory=[{reason:recovery.reason}];
  assert.equal(redesign.projectRosterComparisonAuthorityRecoveryV1({work:already,request:q,output}),null);
  report.checks.push('one new-contract correction only, no repeated recovery or paid-reply replay');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);
  report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
