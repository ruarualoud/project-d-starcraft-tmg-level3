// Concrete B bug: a complete selected candidate reference under branchIdRef
// reached inspect as an ignored field and returned the unrelated setup source.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {normalizeRosterWorkflowStateReferenceArgumentsV1,resolveRosterWorkflowStateReferenceV1}
  from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {projectRosterCalculationRecoveryV1} from '../packages/roster-strategist/roster-calculation-recovery-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const badRef='9e8b68149a63f421e512a3f62bcc361019d65d5662540017174c3bebf6bcc3da';
const bad=await read(badRef),args=bad.value.submittedArguments,wanted=args.branchIdRef;
const work=state.work.find(w=>w.resultRef===badRef),report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  assert.notEqual(bad.value.receipt.baseStateHash,wanted.stateHash,'saved actual wrong-scene result');
  const projected=normalizeRosterWorkflowStateReferenceArgumentsV1(args);
  assert.deepEqual(projected.args.stateRef,wanted,'typed branchIdRef must not be silently ignored');
  assert(!Object.hasOwn(projected.args,'branchIdRef'));
  const resolved=resolveRosterWorkflowStateReferenceV1(projected.args,{sourceStateHash:wanted.sourceStateHash});
  assert.deepEqual(resolved,{contextRef:wanted.contextRef,base:{kind:'branch',branchStateHash:wanted.stateHash}});
  assert.equal(projected.binding.sourceArgumentPointer,'/branchIdRef');
  for(const invalid of [null,'','old-scene-name',{...wanted,stateHash:'bad'}])
    assert.throws(()=>normalizeRosterWorkflowStateReferenceArgumentsV1({branchIdRef:invalid}),e=>e.queryRepair?.correctable===true);
  assert.throws(()=>normalizeRosterWorkflowStateReferenceArgumentsV1({branchIdRef:wanted,stateRef:{...wanted,stateHash:wanted.sourceStateHash}}),/CONFLICT/);
  assert.throws(()=>resolveRosterWorkflowStateReferenceV1(normalizeRosterWorkflowStateReferenceArgumentsV1({branchIdRef:wanted,base:{kind:'source'}}).args,{sourceStateHash:wanted.sourceStateHash}),/CONFLICT/);
  report.checks.push('actual wrong scene reproduced; complete identity transported; malformed/ambiguous aliases rejected');
  // Instrumented real executor. A missing candidate must return a diagnostic,
  // never invoke the root laboratory. This is not a fabricated Native proof.
  let rootCalls=0;const memory=new Map(),descriptor={sourceStateHash:bad.value.receipt.sourceStateHash};
  const store={load:async()=>({work:[],events:[],evidence:[]}),put:async v=>{let k=hash(v);memory.set(k,structuredClone(v));return k;},get:async k=>memory.get(k)};
  const executor=createRosterWorkflowLaboratoryExecutorV1({store,laboratory:{labDescriptor:()=>descriptor,
    describeQueryContext:()=>{rootCalls++;return bad.value.receipt;}}});
  const result=await executor.execute({workId:'state-selection-injected-missing-candidate',scope:state.scope,
    inputs:{request:{value:{operation:'inspect',args:structuredClone(args),bindings:[],guards:[]}}}},
    {operationState:{},checkpointOperation:async()=>{}});
  assert.equal(rootCalls,0);assert.equal(result.continuation,true);
  assert.equal(result.value.code,'ROSTER_WORKFLOW_CANDIDATE_CONTEXT_UNKNOWN');
  report.checks.push('actual executor never falls back to root when selected candidate is unavailable');
  const recovery=await projectRosterCalculationRecoveryV1({state,readArtifact:read});
  assert.equal(recovery?.report.recoveryKind,'selected_state_identity');
  assert(recovery.report.obsolete.some(x=>x.resultRef===badRef));
  assert(recovery.report.invalidEvidenceIds.includes('tool:'+work.id));
  assert(recovery.report.affectedInterpretationIds.some(id=>id.endsWith(':order0:summary')));
  assert.equal(recovery.queries.length,1);assert.equal(recovery.queries[0].inputs.request.value.operation,'inspect');
  assert.deepEqual(recovery.queries[0].inputs.request.value.args,args);
  assert(recovery.author?.inputs.correctedFacts0);assert.equal(recovery.author.inputs.previousStrategicDecision.scopeUsage,'historical_reference');
  const repaired=structuredClone(state);for(const w of repaired.work)if(recovery.report.obsolete.some(x=>x.workId===w.id))w.calculationInvalidation={reportRef:'injected-already-reconciled'};
  assert.equal(await projectRosterCalculationRecoveryV1({state:repaired,readArtifact:read}),null,'no duplicate recovery');
  report.checks.push('real product recovery projection retires wrong facts/summary, preserves owner, reuses exact query once');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);assert.deepEqual(await read(badRef),bad);
  report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'/build/slice272-inspect-state-selection-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
