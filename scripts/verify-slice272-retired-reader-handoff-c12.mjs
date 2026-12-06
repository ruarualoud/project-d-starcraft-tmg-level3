// Reproduce actual165: an obsolete read-only v16 observation prevents the
// current authored design from reaching the ordinary product coordinator.
// Saved production data is read-only. All injected variants stay in memory.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(bytes);
const retained=JSON.parse(await fs.readFile(base+'/result-165.json','utf8'));
const get=ref=>fs.readFile(directory+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const draft=await get(state.draftRef),cycle=retained.cycle;
const old=state.work.find(w=>w.failure?.code==='ONLY_CURRENT_REVIEWED_STUDY_MAY_CALL_PROVIDER');
assert(old?.operationState?.pending&&old.operationState.calls.length===0);
const out=await fs.mkdtemp(root+'/build/slice272-retired-reader-handoff-c12-');
const report={sourceResult:'result-165.json',providerCalls:0,nativeActions:0,originalWrites:0,
  injectedSchedulingIsProductionEvidence:false,checks:[]};
try{
  const request=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:get});
  assert.equal(request?.authorWorkId,retained.ownerWorkId,
    'the accepted current author must reach design despite an obsolete non-running reader');
  assert.equal(request.authorResultRef,retained.ownerResultRef);
  assert.equal(request.designRevision,21);
  assert.equal(createRosterWorkflowGraphV1(state).canRun(old.id),false);
  report.checks.push('actual165 author resolves; obsolete reader stays unschedulable');
  const scheduled=[];
  const run={readArtifact:get,requestStrategicComparisonDesign:async input=>scheduled.push(input)};
  const result=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.deepEqual(result.scheduled,[cycle.id+':purpose:v21']);
  assert.equal(scheduled.length,1);assert.equal(scheduled[0].authorWorkId,retained.ownerWorkId);
  report.checks.push('same product coordinator schedules only current design, not an experiment');
  for(const [name,change] of [
    ['running old reader',w=>{w.status='running';}],
    ['possible Native operation',w=>{w.role='roster_workflow_tool';}],
    ['pending strategic writer',w=>{w.role='roster_workflow_strategy_decision';}],
  ]){
    const variant=structuredClone(state);change(variant.work.find(w=>w.id===old.id));
    assert.equal(await resolveRosterComparisonDesignRequestV1({state:variant,cycle,readArtifact:get}),null,name);
  }
  const active=structuredClone(state);active.work.push({id:'injected-current-unknown-reader',
    role:'roster_workflow_fact_summary',status:'needs_repair',bindings:structuredClone(state.scope),
    inputs:{},operationState:{pending:{requestRef:'unknown'},calls:[]}});
  assert.equal(await resolveRosterComparisonDesignRequestV1({state:active,cycle,readArtifact:get}),null);
  report.checks.push('running/current/Native/writer uncertainty remains blocking');
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),bytes);
  report.checks.push('original pending, costs, calls, draft and workflow unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
