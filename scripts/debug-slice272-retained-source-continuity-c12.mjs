// Reproduce the actual r4 source-discovery regression without mutating B.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=await read('206bf3a76df536ef2ea351d6c3f60b18d284a1c553f231bfe4c09354c40c1003');
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const retainedWork=state.work.find(w=>w.resultRef==='9fbc7fa20b08280b728171e8149724b43aa5397a42be4c0ebc5bfdfbd85cb3a5');
const retainedEntry=state.evidence.find(e=>e.id==='role:'+retainedWork.id);
const expected=[666,668,670,672,674,676,678,680,699,713];
const out=await fs.mkdtemp(root+'/build/slice272-retained-source-continuity-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],sourceRequestRef:'206bf3a76df536ef2ea351d6c3f60b18d284a1c553f231bfe4c09354c40c1003'};
const project=async(s=state,reader=read,a=assignment)=>(await projectRosterWorkflowRoleSourceInputsV1({assignment:a,state:s,readArtifact:reader})).retainedDecisionEvidenceDirectory?.value;
try{
  assert.equal(state.draftRevision,4);assert.equal(retainedWork.status,'superseded');
  assert.equal(assignment.inputs.retainedDecisionEvidenceDirectory,undefined);
  const directory=await project();
  assert.ok(directory,'r4 must retain discoverability of completed r3 geometry sources');
  const oldRoot=directory.roots.find(r=>r.workId===retainedWork.id);
  assert.ok(oldRoot);assert.equal(oldRoot.draftRevision,3);assert.equal(oldRoot.validity,'historical');
  assert.equal(directory.acceptanceGranted,false);assert.equal(directory.directoryIsNotARead,true);
  const cited=directory.entries.find(e=>e.sourceEvidenceId===retainedEntry.id);
  assert.equal(cited.validity,'historical');
  for(const number of expected){
    const entry=directory.entries.find(e=>e.evidenceNumber===number);
    assert.ok(entry,'missing actual saved source '+number);assert.equal(entry.validity,'current');
    const view=await read(state.evidence[number-1].artifactRef);
    assert.equal(view.schema,'roster_workflow_receipt_view_v1');
    assert.ok(directory.entries.some(e=>e.sourceEvidenceId===view.evidenceId),'must reach original Native receipt, not only its view');
  }
  report.checks.push('actual reviewer gets all 10 saved source views and original receipts; old author remains historical, facts current, no approval or read granted');
  const next=state.work.find(w=>w.id==='review-resolution:r4:map_and_arrival');
  const nextDirectory=await project(state,read,{...next,workId:next.id,scope:state.scope});
  assert.ok(expected.every(n=>nextDirectory.entries.some(e=>e.evidenceNumber===n)),'pending product planner needs the same source closure');
  report.checks.push('actual pending product resolution planner receives same source navigation');
  const hasRoot=d=>Boolean(d?.roots.some(r=>r.workId===retainedWork.id));
  for(const key of ['army','rules','map','source']){
    const changed={...state,work:state.work.map(w=>w.id===retainedWork.id?{...w,bindings:{...w.bindings,[key]:'different'}}:w)};
    assert.equal(hasRoot(await project(changed)),false,'changed '+key+' must not inherit retain root');
  }
  const pending={...state,work:state.work.map(w=>w.id===retainedWork.id?{...w,operationState:{...w.operationState,pending:{requestRef:'not-complete'}}}:w)};
  assert.equal(hasRoot(await project(pending)),false);
  const missing={...state,work:state.work.map(w=>w.id===retainedWork.id?{...w,bindings:{plan:w.bindings.plan}}:w)};
  assert.equal(hasRoot(await project(missing)),false);
  const altered=async ref=>ref===retainedEntry.artifactRef?{...(await read(ref)),injectedUnpublishedValue:true}:read(ref);
  assert.equal(hasRoot(await project(state,altered)),false);
  report.checks.push('changed or missing factual context, pending request, and mismatched publication cannot inherit root');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.expectedSourceNumbers=expected;report.inheritedRoot=oldRoot;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
