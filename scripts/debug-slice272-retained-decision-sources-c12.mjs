import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const readArtifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const work=state.work.find(w=>w.id==='final-review:r2:map_and_arrival');
const assignment={...work,workId:work.id,scope:state.scope};
const ownerId='product:after-teach:r2:subject-v1:investigation:decision';
const out=await fs.mkdtemp(path.join(root,'build/slice272-retained-decision-sources-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const inputs=await projectRosterWorkflowRoleSourceInputsV1({assignment,state,readArtifact});
  const navigation=inputs.retainedDecisionEvidenceDirectory?.value;
  assert.ok(navigation,'reviewer has no navigation to sources used by the completed retain decision');
  assert.ok(navigation.roots.some(r=>r.workId===ownerId));
  for(const number of [513,515,517,526])assert.ok(navigation.entries.some(e=>e.evidenceNumber===number),'saved map evidence '+number+' must remain discoverable');
  assert.equal(navigation.directoryIsNotARead,true);assert.equal(navigation.acceptanceGranted,false);
  const changed=structuredClone(state);
  changed.work.find(w=>w.id===ownerId).bindings.map='different-map';
  const stale=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:changed,readArtifact});
  assert.ok(!stale.retainedDecisionEvidenceDirectory?.value.roots.some(r=>r.workId===ownerId),'different map cannot be current retained context');
  const pending=structuredClone(state);
  pending.work.find(w=>w.id===ownerId).operationState.pending={requestRef:'not-completed'};
  const incomplete=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:pending,readArtifact});
  assert.ok(!incomplete.retainedDecisionEvidenceDirectory?.value.roots.some(r=>r.workId===ownerId));
  const mismatch=structuredClone(state);
  mismatch.work.find(w=>w.id===ownerId).resultRef=work.resultRef;
  const wrong=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:mismatch,readArtifact});
  assert.ok(!wrong.retainedDecisionEvidenceDirectory?.value.roots.some(r=>r.workId===ownerId));
  const fact=await projectRosterWorkflowRoleSourceInputsV1({assignment:{...assignment,role:'roster_workflow_fact_summary'},state,readArtifact});
  assert.equal(fact.retainedDecisionEvidenceDirectory,undefined,'local fact summarizer does not receive global strategy');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual completed B retain citations and their originals reach final-review navigation',
    'stale, pending and mismatched result excluded; local fact summary stays scoped',
    'navigation only: original evidence/read requirements/Plan and prior verdicts unchanged');
  report.roots=navigation.roots;report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
