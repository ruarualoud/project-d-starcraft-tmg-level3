// B has an actual candidate_context with a Native reference-layout projection.
// The shared measurement consumer ignored it because it only accepted a flat
// project_scene envelope. No Native receipt or completed review is fabricated.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterMeasurementConfigurationInputsV1 as project} from '../packages/roster-strategist/roster-measurement-configuration-v1.mjs';
import {projectRosterEvidenceReferenceClosureV1 as resolveReferences} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),overrides=new Map();
const get=async ref=>structuredClone(overrides.has(ref)?overrides.get(ref):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')));
const ids=[503,551,569,571],assignment={inputs:{sourceDirectory:{source:'literal',value:{entries:ids.map(n=>({sourceEvidenceId:state.evidence[n-1].id}))}}}};
let pairs=[];
const run=()=>project({assignment,state,readArtifact:get,resolveReferences,compareSceneConditions:async pair=>{
  pairs.push(pair);throw Object.assign(Error('No Native query in this transport test'),{code:'TEST_ONLY_NO_NATIVE'});
}});
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const result=await run(),relations=result.measurementScenes?.value.relations;
  assert.ok(relations?.length,'The actual nested candidate projection must reach the shared measured-scene view');
  const relation=relations.find(r=>r.referenceMeasurement===569&&r.targetMeasurement===571);assert(relation);
  assert.equal(relation.source.pointer,'/receipt/sceneProjectionReceipt/sceneProjection');
  assert.equal(relation.source.evidenceNumber,551);
  assert.equal(relation.geometryStatus,'exact_participants_preserved');
  assert.equal(relation.terrainRelationship,'reference_terrain_copied');
  assert.equal(pairs.length,1,'The exact measured Native pair must reach the condition reader once');
  assert.equal(pairs[0].targetStateRef.contextRef,(await get(state.evidence[550].artifactRef)).receipt.contextRef);
  assert.equal(result.measurementConditions.value.comparisons[0].status,'unavailable','This transport test supplies no Native condition observation');
  assert.equal(result.measurementConditions.value.comparisons[0].factProven,false);
  report.checks.push('actual nested source is delivered with exact path, participant positions, copied terrain and exact Native condition-reader pair');
  const ref=state.evidence[550].artifactRef,original=await get(ref);
  for(const [label,mutate] of [
    ['wrong candidate context',v=>{v.receipt.contextRef='candidate:wrong';}],
    ['wrong source',v=>{v.receipt.laboratory.sourceStateHash='wrong';}],
    ['wrong Builder',v=>{v.receipt.laboratory.builderBundleHash='wrong';}],
    ['wrong reference',v=>{v.submittedArguments.comparisonScene.referenceStateRef.stateHash='wrong';}],
  ]){const invalid=structuredClone(original);mutate(invalid);overrides.set(ref,invalid);pairs=[];
    assert.equal((await run()).measurementScenes,undefined,label);assert.equal(pairs.length,0,label);}
  overrides.delete(ref);report.checks.push('candidate/context/source/Builder/reference mismatch cannot become matched geometry');
  const flat=structuredClone(original),nested=flat.receipt.sceneProjectionReceipt;
  flat.operation='project_scene';flat.contextRef=flat.receipt.contextRef;
  flat.submittedArguments={referenceStateRef:original.submittedArguments.comparisonScene.referenceStateRef,
    stateRef:{schema:'roster_workflow_state_ref_v1',contextRef:flat.contextRef,
      sourceStateHash:nested.sourceStateHash,stateHash:nested.parentStateHash}};
  flat.receipt=nested;overrides.set(ref,flat);pairs=[];
  const flatResult=await run();assert.equal(flatResult.measurementScenes.value.relations[0].source.pointer,'/receipt/sceneProjection');
  assert.equal(flatResult.measurementScenes.value.relations[0].targetStateRef.contextRef,flat.contextRef);
  report.checks.push('the other existing producer shape preserves its own source pointer; no fallback receipt');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-nested-measurement-scene-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
