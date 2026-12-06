// Actual design53 attributed an explicitly rejected 9/7 formula to its CURRENT
// owner. Probe the shared request presentation, not a forged strategy verdict.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterIncomingAuthorContextV1} from '../packages/roster-strategist/roster-workflow-strategy-owner-context-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(bytes);
const request=JSON.parse(await fs.readFile(base+'/request-53.json','utf8')).request;
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const saved=JSON.stringify(assignment),evidenceDirectory=state.evidence.map((e,i)=>({...e,number:i+1}));
const out=await fs.mkdtemp(root+'/build/slice272-design-context-c12-');
const report={status:'running',sourceRequest:state.work.find(w=>w.strategyComparisonDesignCycleId&&w.designRevision===14)?.operationState.calls.at(-1).requestRef,
  providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const result=projectRosterIncomingAuthorContextV1({...assignment,evidenceDirectory});
  assert.equal(result?.node?.kind,'comparison_design_assignment','Current source-bound owner choice needs distinct design authority, not coequal historical proposals');
  const source=assignment.inputs.redesignContract.value.source;
  assert.deepEqual(result.inputs.redesignContract,assignment.inputs.redesignContract);
  assert.deepEqual(result.node.choiceBinding,source.choiceBinding);
  assert.equal(result.node.currentRequest.proposedChange,source.request.proposedChange);
  assert.ok(result.node.currentRequest.proposedChange.includes('not hard-coded 9/7'));
  for(const key of ['previousDesign','originalTeach','authorRedesignRequest']){
    assert.equal(result.inputs[key],undefined);
    const ref=result.history[key];assert.ok(ref.evidenceNumber);
    const entry=evidenceDirectory[ref.evidenceNumber-1];assert.equal(entry.id,ref.evidenceId);
    assert.equal(entry.id,assignment.inputs[key].evidenceId??assignment.inputs[key].id);
    assert.equal(ref.pointer,assignment.inputs[key].pointer??'');assert.equal(ref.value,undefined);
    const raw=JSON.parse(await fs.readFile(directory+'/artifacts/'+entry.artifactRef+'.json','utf8'));
    assert.ok(raw); // Original body exists; navigation is not a read/approval.
  }
  for(const key of ['comparisonCapabilities','frozenParticipantSource','frozenTaskAuthority','currentArmyConfiguration'])
    assert.deepEqual(result.inputs[key],assignment.inputs[key]);
  assert.equal(JSON.stringify(assignment),saved);
  report.checks.push('real owner51 choice, correction, authority and all tool/frozen inputs preserved exactly; obsolete proposals are navigable history, not current method instructions');
  const unresolved=projectRosterIncomingAuthorContextV1({...assignment,evidenceDirectory:[]});
  for(const key of ['previousDesign','originalTeach','authorRedesignRequest'])assert.deepEqual(unresolved.inputs[key],assignment.inputs[key]);
  const wrong=structuredClone(assignment);wrong.inputs.redesignContract.value.source.choiceBinding.sourceStateHash='bad';
  assert.equal(projectRosterIncomingAuthorContextV1({...wrong,evidenceDirectory}),null);
  const missing=structuredClone(assignment);delete missing.inputs.redesignContract.value.source.choiceBinding;
  assert.equal(projectRosterIncomingAuthorContextV1({...missing,evidenceDirectory}),null);
  report.checks.push('missing navigation retains full data; stale/missing choice source cannot acquire current-owner authority');
  report.beforeCharacters=JSON.stringify(assignment.inputs).length;
  report.afterCharacters=JSON.stringify(result).length;
  assert.ok(report.afterCharacters<report.beforeCharacters);
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
