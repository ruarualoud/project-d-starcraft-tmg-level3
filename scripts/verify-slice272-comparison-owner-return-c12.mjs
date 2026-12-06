// Real request46 says the delegated choice itself needs the strategic owner.
// Verify product scheduling, not a sidecar decision or reset of the design loop.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const result=JSON.parse(await fs.readFile(base+'/result-46.json','utf8'));
const cycle=result.cycle,draft=await readArtifact(state.draftRef),calls=[];
const run={readArtifact,requestDecision:async a=>calls.push(a),
  requestStrategicComparisonDesign:async()=>assert.fail('Owner-scope failure must not trigger another design'),
  requestExperiment:async()=>assert.fail('Rejected design must not execute')};
const out=await fs.mkdtemp(root+'/build/slice272-comparison-owner-return-c12-');
const report={status:'running',sourceReview:result.reviewResultRef,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const progress=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(calls.length,1,'Actual delegated-choice rejection must return once to the strategic owner, not only remain a stopped design');
  assert.deepEqual(progress.scheduled,[calls[0].id]);
  assert.equal(calls[0].inputs.rejectedDesignReview.id,'role:'+cycle.comparisonPreflightWorkId);
  assert.equal(calls[0].inputs.comparisonPurpose.id,'role:'+cycle.comparisonPurposeWorkId);
  const duplicate=structuredClone(state);duplicate.work.push({id:calls[0].id,status:'evidence_ready'});
  await progressRosterProductComparisonV1({run,state:duplicate,draft,cycle,allowDecision:true});
  assert.equal(calls.length,1,'No repeated owner return without new design/review');
  const pending=structuredClone(state);pending.work.push({id:'injected-live',status:'running'});
  await progressRosterProductComparisonV1({run,state:pending,draft,cycle,allowDecision:true});
  assert.equal(calls.length,1,'Do not spawn a concurrent strategic writer');
  await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:false});assert.equal(calls.length,1);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);
  report.checks.push('actual scoped rejection returns once through public decision entry; no design/Native/Plan automatic mutation',
    'idempotent at cold state, respects running-work and decision-enable boundaries; original checkpoint unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
