// Concrete stopped B paid reply: ordinary restart has no eligibility path for
// the repaired participant gate. Re-enter it once, not a new model correction.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as participant from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:purpose:v1');
const out=await fs.mkdtemp(path.join(root,'build/slice272-arm-revalidation-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const project=participant.projectRosterComparisonParticipantRevalidationV1;
  const actual=await project?.({state,work,readArtifact});
  assert.ok(actual,'stopped actual paid reply has no product revalidation path after the concrete gate repair');
  assert.equal(actual.originalReplyRef,work.operationState.correction.originalReplyRef);
  assert.equal(actual.repairKind,'comparison_participant_arm_scope');
  assert.equal(actual.providerReplayed,false);assert.equal(actual.finalApprovalGranted,false);
  assert.equal(actual.revalidationKey,(await project({state,work,readArtifact})).revalidationKey);
  report.checks.push('actual stopped paid reply gets a stable once-only product key, not approval');
  for(const [name,mutate]of [
    ['pending call',w=>w.operationState.pending={requestRef:'pending'}],
    ['new diagnostic already used',w=>w.operationState.correction.errors[0].diagnostic.version=3],
    ['mixed unrelated semantic error',w=>w.operationState.correction.errors.push({code:'other_error'})],
    ['wrong frozen source',w=>w.operationState.correction.errors[0].diagnostic.sourceRef='not-the-same-source'],
    ['not a stopped work',w=>w.status='running'],
  ]){const changed=structuredClone(work);mutate(changed);assert.equal(await project({state,work:changed,readArtifact}),null,name);report.checks.push(name+' does not receive recovery');}
  const stale=structuredClone(state);stale.scope.army='other';
  assert.equal(await project({state:stale,work,readArtifact}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('stale state excluded; source checkpoint unchanged');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
