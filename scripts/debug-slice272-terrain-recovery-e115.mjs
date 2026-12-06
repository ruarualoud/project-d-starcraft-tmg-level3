import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1,rosterWorkflowRepairRequestMatchesV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-terrain-recovery-e115-'),report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const bytes=await fs.readFile(dir+'/workflow.json');let state=JSON.parse(bytes);const memory=new Map();
const store={load:async()=>structuredClone(state),save:async s=>{state=structuredClone(s);},get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
try{
const original=state.work.find(w=>w.resultRef==='87cedbb023a81abcf912a6742febe94f5d3804ca239e034f0594f7e5bde51f8b');const old=structuredClone(original),draft=state.draftRef,revision=state.draftRevision;
const command={type:'recover_completed_temporal_invariant',workId:old.id,expectedResultRef:old.resultRef,reason:'E115 actual Native grass removal misclassified by v1.0.3; same-parameter bounded query after passed shared guard/Product gates'};
const kernel=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No tool/model dispatch in recovery gate');}});
const recovered=await kernel.dispatch(command);assert.ok(recovered.replacementWorkId,'Need an explicit same-product recovery, not model strategy repair');
const replacement=state.work.find(w=>w.id===recovered.replacementWorkId),prior=state.work.find(w=>w.id===old.id),retired=state.work.find(w=>w.repairOf===old.id);
assert.deepEqual(prior,old);assert.deepEqual(replacement.inputs,old.inputs);assert.deepEqual(replacement.bindings,old.bindings);assert.equal(replacement.repairFor,old.id);assert.equal(replacement.repairGeneration,old.repairGeneration);assert.equal(retired.status,'superseded');assert.equal(retired.supersededByWorkId,replacement.id);assert.equal(state.draftRef,draft);assert.equal(state.draftRevision,revision);
assert.equal(rosterWorkflowRepairRequestMatchesV1(prior.inputs.request.value,replacement.inputs.request.value,{explicitCompletion:true}),true);
report.checks.push('actual D context: same author parameters/bindings, retained original result/counters/Plan, unissued model repair retired, replacement uses existing repairFor contract');
const cold=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No dispatch');}});const again=await cold.dispatch(command);assert.equal(again.alreadyScheduled,true);assert.equal(again.replacementWorkId,replacement.id);assert.equal(state.work.filter(w=>w.nativeTemporalRecovery?.sourceResultRef===old.resultRef).length,1);
report.checks.push('serialized Product cold kernel finds the same replacement without duplicate query');
await assert.rejects(()=>cold.dispatch({...command,expectedResultRef:'wrong'}));
// Restore only the local fixture to the exact before-command version, then mark
// the actual repair as issued. This is explicitly a negative engineering case.
state=JSON.parse(bytes);const issued=state.work.find(w=>w.repairOf===old.id);issued.attempt=1;issued.inputRef='injected-issued-input';
const busy=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No dispatch');}});await assert.rejects(()=>busy.dispatch(command));
report.checks.push('wrong result identity and already-issued model repair cannot be superseded');
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,5);process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
