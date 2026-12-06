// Actual rejected order 8f002f75 selected the saved post-resolution state via
// failed observation 464. Unknown measurement does not invalidate its input
// state identity. Keep output facts closed; allow only that saved input ref.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const bytes=await fs.readFile(path.join(dir,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const original=(await read('90bc38b584681e986969446e3b58bf458b79a4f0ad5ee677e942f924c13d461e')).inputs.task.value.failedOrder;
const out=await fs.mkdtemp(path.join(root,'build/slice272-failed-query-state-source-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const compile=(order=original,evidenceDirectory=state.evidence)=>compileRosterWorkflowExperimentV1({order,scope:state.scope,namespace:'c12-retained-input-source',evidenceDirectory});
try{
  const jobs=compile();assert.equal(jobs.length,1);
  const binding=Object.values(jobs[0].inputs).find(i=>i.source==='evidence'&&i.id===state.evidence[463].id);
  assert.equal(binding?.pointer,'/submittedArguments/stateRef');
  const selected=await read(state.evidence[463].artifactRef),native=await read(state.evidence[414].artifactRef);
  assert.deepEqual(selected.submittedArguments.stateRef,native.stateRef);
  assert.equal(selected.submittedArguments.stateRef.stateHash,'79e51458796c350d1db280a4dc8154021dfb14c349e520c2cb401fd9be706515');
  assert.equal(selected.receipt.resultStatus,'unknown');
  report.checks.push('original model-selected state binds unchanged to exact immutable input; not the setup root, no new fact or initialization');
  const output=structuredClone(original);output.steps[0].bindings[0].resultPointer='/receipt/witness';
  assert.throws(()=>compile(output),e=>e.code==='ROSTER_WORKFLOW_TOOL_EVIDENCE_BINDING_INVALID');
  const stale=structuredClone(state.evidence);stale[463].bindings.map='f'.repeat(64);
  assert.throws(()=>compile(original,stale),e=>e.code==='ROSTER_WORKFLOW_TOOL_EVIDENCE_BINDING_INVALID');
  assert.equal(await fs.readFile(path.join(dir,'workflow.json'),'utf8'),bytes);
  report.checks.push('unknown result fields and stale source still rejected; original production bytes unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,detail:error.detail};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
