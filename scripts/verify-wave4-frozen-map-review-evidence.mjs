import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {selectRosterCurrentMapSourcesV1} from '../packages/roster-strategist/roster-map-evidence-sources-v1.mjs';
import {projectRosterWorkflowReviewContextV1} from '../packages/roster-strategist/roster-workflow-review-context-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const base=process.argv[2]??path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
const {seats}=JSON.parse(await readFile(path.join(base,'workflows.public.json'),'utf8'));
for(const [seat,id] of Object.entries(seats)){
  const directory=path.join(base,'workspace','decision-workflows',id);
  const state=JSON.parse(await readFile(path.join(directory,'workflow.json'),'utf8'));
  const readArtifact=async ref=>{
    assert.match(ref,/^[a-f0-9]{64}$/);
    const bytes=await readFile(path.join(directory,'artifacts',ref+'.json'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),ref);
    return JSON.parse(bytes);
  };
  const entries=state.evidence.filter(e=>e.title?.startsWith('map_deployment:'));
  const actual=await selectRosterCurrentMapSourcesV1({directory:entries,scope:state.scope,readArtifact});
  assert.ok(actual.length,'current frozen deployment receipt for '+seat);
  const wrong=await selectRosterCurrentMapSourcesV1({directory:entries,scope:{...state.scope,source:'another-scene'},readArtifact});
  assert.equal(wrong.length,0);
  const work=state.work.findLast(w=>w.reviewDomain==='map_and_arrival'&&w.draftRevision===state.draftRevision);
  assert.ok(work,'current map review for '+seat);
  const inputs=await projectRosterWorkflowReviewContextV1({assignment:{workId:work.id,inputs:work.inputs},state,readArtifact});
  assert.ok(actual.some(row=>Object.entries(inputs).some(([k,v])=>k.startsWith('currentMapGeometry')&&v.artifactRef===row.entry.artifactRef)));
  assert.deepEqual(inputs.currentPlan_deploymentConcept.value,(await readArtifact(state.draftRef)).plan.deploymentConcept);
  assert.equal(inputs.currentMapEvidenceBoundary.value.geometryProvesJointArrival,false);
  const receipt=actual.at(-1);
  console.log(JSON.stringify({seat,revision:state.draftRevision,source:state.scope.source,geometryReceipt:receipt.entry.artifactRef,
    deliveredTo:work.id,activationOrder:inputs.currentPlan_deploymentConcept.value.activationOrderStatus}));
}
