// Actual97 saved a valid method, then enqueue inferred a missing historical job
// from an already saved, current-scope tool receipt. No Native work is executed.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const wd=base+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(wd+'/workflow.json','utf8'),state=JSON.parse(before);
const request=(JSON.parse(await fs.readFile(base+'/request-97.json','utf8'))).request;
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const result=JSON.parse(await fs.readFile(wd+'/artifacts/0f33debb31390cebf995e3560a1ad04e14d38a4134ad4e72f6b9490d8a421c96.json','utf8'));
const order=result.value.workOrders[0],original=structuredClone(order);
// The model catalogue intentionally omits Host IDs/bindings; compilation uses
// the same numbered full store directory, not that display-only projection.
const directory=state.evidence.map((entry,index)=>({...entry,number:index+1}));
assert.equal(directory[828].id,assignment.inputs.comparisonPurpose.evidenceId);
assert.equal(directory[382].id,'tool:discovery:r2:context');
const options={order,scope:assignment.scope,namespace:assignment.workId+':order0',evidenceDirectory:directory,
  comparisonPurpose:assignment.inputs.comparisonPurpose};
const out=await fs.mkdtemp(root+'/build/slice272-saved-tool-binding-c12-');
const report={status:'running',actualRequest:97,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const jobs=compileRosterWorkflowExperimentV1(options);
  let memory=structuredClone(state);
  const store={load:async()=>structuredClone(memory),save:async value=>{memory=structuredClone(value);},
    get:async ref=>JSON.parse(await fs.readFile(wd+'/artifacts/'+ref+'.json','utf8')),
    put:async()=>{throw Error('No new result artifact authorized in dependency-only check');}};
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('Native/model execution forbidden');}});
  await workflow.dispatch({type:'enqueue',work:jobs});
  const first=jobs.find(w=>w.id.endsWith(':build-unengaged-scene'));
  const dependency=Object.values(first.inputs).find(v=>v.source==='evidence'&&v.id==='tool:discovery:r2:context');
  assert.ok(dependency,'Explicit saved source must remain an evidence reference, not an inferred historical work ID');
  assert.equal(dependency.pointer,'/stateRef');
  assert.equal(state.work.some(w=>w.id==='discovery:r2:context'),false);
  const published=state.evidence.find(e=>e.id===dependency.id);
  const receipt=await store.get(published.artifactRef);
  assert.equal(receipt.stateRef.stateHash,receipt.receipt.baseStateHash);
  const second=jobs.find(w=>w.id.endsWith(':inspect-unengaged-scene'));
  assert.ok(Object.values(second.inputs).some(v=>v.source==='work'&&v.id===first.id&&v.pointer==='/value/stateRef'));
  const seen=await workflow.inspect();assert.equal(seen.work.find(w=>w.id===first.id).status,'ready');
  assert.equal(seen.work.find(w=>w.id===second.id).status,'waiting_dependency');
  report.checks.push('actual97 compiles and enqueues without historical producer; saved pointer binds exact published source, new step still waits for its real predecessor');
  const badScope=structuredClone(options);
  badScope.evidenceDirectory.find(e=>e.id===dependency.id).bindings.source='0'.repeat(64);
  assert.throws(()=>compileRosterWorkflowExperimentV1(badScope),/ROSTER_WORKFLOW_TOOL_EVIDENCE_BINDING_INVALID/);
  const badType=structuredClone(options);
  badType.evidenceDirectory.find(e=>e.id===dependency.id).kind='proposal';
  assert.throws(()=>compileRosterWorkflowExperimentV1(badType),/ROSTER_WORKFLOW_TOOL_EVIDENCE_BINDING_INVALID/);
  assert.deepEqual(order,original);assert.equal(await fs.readFile(wd+'/workflow.json','utf8'),before);
  report.checks.push('scope mismatch and non-tool source still rejected; saved method/workflow unmodified; no old tool re-execution');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
