// Concrete failure: public requestDecision omits the whole Plan while the
// explicit redesign consumer requires the actual delivered draft. No Provider.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(source+'/workflow.json','utf8');let state=JSON.parse(original);
const memory=new Map(),get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):
  JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},get,
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const out=await fs.mkdtemp(root+'/build/slice272-owner-draft-c12-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injection:true};
try{
  const historical=state.work.find(w=>w.id.endsWith(':native-measurement-update:decision'));
  const last=await get(historical.operationState.calls.at(-1).requestRef);
  assert.equal(last.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft,undefined,
    'Original failure source must remain unchanged');
  const laboratory={labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',
    laboratoryId:'owner-draft-c12-no-native',sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
    describeQueryContext(){throw Error('NO_NATIVE');}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,laboratory,scope:state.scope,
    sessionId:'owner-draft-c12',deliberation:{deliberate:async()=>{throw Error('NO_PROVIDER');}}});
  const draft=await get(state.draftRef),question={goal:'Read the current Plan and choose whether to redesign the comparison.'};
  if(!process.argv.includes('--fixed-only')){
  await run.requestDecision({id:'injected:owner-draft:current',question});
  const input=state.work.find(w=>w.id==='injected:owner-draft:current').inputs.wholeDraft;
  assert.ok(input,'Public strategic owner did not receive the whole current Plan');
  assert.equal(input.source,'literal');assert.equal(input.value.revision,draft.revision);
  assert.deepEqual(input.value.plan,draft.plan);assert.deepEqual(input.value.candidateInput,draft.candidateInput);
  assert.equal(input.value.plan.planHash,state.scope.plan);
  assert.equal(input.value.rosterEditAuthority,'agent_may_reselect_after_evidence');
  assert.equal(input.value.history,undefined,'Do not resend the historical workflow');
  report.checks.push('actual public entry supplies exact current army/Plan, authority and revision, without history');
  const count=state.work.length;
  await assert.rejects(()=>run.requestDecision({id:'injected:owner-draft:stale',question,
    inputs:{wholeDraft:{source:'literal',value:{...input.value,revision:draft.revision-1}}}}),/DRAFT_INPUT_CONFLICT/);
  assert.equal(state.work.length,count);report.checks.push('conflicting caller draft rejected before enqueue');
  }
  const fixed={...draft,mode:'fixed'},fixedRef=await store.put(fixed);state.draftRef=fixedRef;
  // A fixed-army fixture is a separate opened workflow, not an out-of-band
  // mutation of the already opened Run's cached immutable state view.
  const fixedRun=await createRosterDecisionWorkspaceRunV1({workflowStore:store,laboratory,scope:state.scope,
    sessionId:'owner-draft-c12-fixed',deliberation:{deliberate:async()=>{throw Error('NO_PROVIDER');}}});
  await fixedRun.requestDecision({id:'injected:owner-draft:fixed',question});
  const fixedInput=state.work.find(w=>w.id==='injected:owner-draft:fixed').inputs.wholeDraft.value;
  assert.equal(fixedInput.rosterEditAuthority,'preset_immutable');assert.deepEqual(fixedInput.plan,draft.plan);
  report.checks.push('fixed roster owner receives the same Plan but cannot reselect army');
  assert.equal(await fs.readFile(source+'/workflow.json','utf8'),original);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
