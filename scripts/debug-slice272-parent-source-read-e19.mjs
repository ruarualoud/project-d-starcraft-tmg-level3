import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-parent-source-read-e19-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:order0:deploy-marine-1:input-repair:order0:solve-deploy-formation:input-repair';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  let state=copy(original),stop=false,captured;state.events=[];
  const source=state.work.find(w=>w.id===id);assert(source);const descriptor=source.inputs.tools.value.laboratory;
  const artifacts=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),put:async v=>{const ref=hash(v);artifacts.set(ref,copy(v));return ref;}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e19-source-read-capture',
    shouldStopReadQuery:()=>stop,onRequest:request=>{captured=copy(request);stop=true;throw Error('E19_REQUEST_CAPTURE_ONLY');},
    laboratory:{labDescriptor:()=>copy(descriptor)},builderPort:{evaluateRosterCandidate(){assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  await run.advance({concurrency:1});assert(captured);
  const scenes=captured.promptNodes.find(n=>n.kind==='delegated_scene_identities').scenes;
  const selected=scenes.find(s=>s.selectedSourceEvidenceId);assert(selected);
  const sourceIndex=original.evidence.findIndex(e=>e.id===selected.selectedSourceEvidenceId);
  const entries=captured.promptNodes.find(n=>n.kind==='assigned_evidence_references').entries;
  const entry=entries.find(e=>e.evidenceId===selected.selectedSourceEvidenceId);
  assert(entry,'Delegated source ID has no readable numeric handle in the actual product request');
  assert.equal(entry.evidenceNumber,sourceIndex+1);assert.equal(entry.validity,'current');
  assert.equal(entry.bodyRead,false,'Navigation must not pretend the source body was read');
  const sourceBody=await get(original.evidence[sourceIndex].artifactRef);
  const body=sourceBody.value??sourceBody;
  assert(body.receipt.actionSpace.parameterDomains.some(d=>d.domainId===selected.selectedDomainId));
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  report.status='passed';report.source={evidenceNumber:entry.evidenceNumber,bodyRead:entry.bodyRead,domainId:selected.selectedDomainId};
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
