// Two actual failures: request82 followed the object-shaped region descriptor;
// its omitted parent silently queried root instead of the delegated failed scene.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1} from '../packages/online-agent-session/spatial-query-contracts-v1.mjs';
import {prepareStaticFormationAnchorSpaceV1} from '../packages/online-agent-session/static-formation-anchor-space-v1.mjs';
import {projectRosterWorkflowDelegatedScenesV1,bindRosterWorkflowDelegatedSceneV1}
  from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const workflow=dir+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(workflow+'/workflow.json','utf8'),state=JSON.parse(before);
const readArtifact=ref=>fs.readFile(workflow+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const failed=await readArtifact('4ab524f40c41a3134266eb0bd5fba28b70ce79cc65def3a4da8fa117bb066db7');
const scene=await readArtifact('4326ac7f1b7292394945897060f160bbd0134cc5935e1fcad3a76bcfa673786a');
const target=state.work.find(w=>w.status==='ready'&&w.role==='roster_workflow_tool'
  &&w.id.endsWith(':solve-formation:input-repair:order0:solve-formation'));
assert.ok(target,'Exact queued actual84 operation required');
const out=await fs.mkdtemp(root+'/build/slice272-static-repair-parent-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],failures:[]};
async function check(name,fn){try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,message:e.message,code:e.code});}}
await check('discovery array shape agrees with actual Native parser; old malformed input remains rejected',()=>{
  const contract=STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1['space.solve_static_formation'].arguments;
  assert.ok(Array.isArray(contract.anchorRegions),'Public anchorRegions must describe an array of regions, not one region');
  assert.throws(()=>prepareStaticFormationAnchorSpaceV1(failed.value.submittedArguments.arguments),/anchorRegions_array_required/);
  const region=failed.value.submittedArguments.arguments.anchorRegions;
  assert.deepEqual(contract.anchorRegions[0].required,Object.keys(region).filter(k=>k!=='preferredAnchor'));
  const parsed=prepareStaticFormationAnchorSpaceV1({...failed.value.submittedArguments.arguments,anchorRegions:[region]});
  assert.equal(parsed.count,25);assert.equal(parsed.usesRegions,true);
});
await check('actual84 queued nested repair carries the actual failed scene without selecting new geometry',async()=>{
  const scenes=await projectRosterWorkflowDelegatedScenesV1({state,workId:target.id,readArtifact});
  const args=target.inputs.request.value.args,copy=structuredClone(args);
  const bound=bindRosterWorkflowDelegatedSceneV1({args,scenes});
  assert.deepEqual(bound.args.stateRef,scene.value.stateRef,'A same-scene static repair must not fall back to root');
  assert.deepEqual(args,copy);assert.deepEqual({...bound.args,stateRef:undefined},{...copy,stateRef:undefined});
  assert.equal(bound.binding.sourceResultRef,'4326ac7f1b7292394945897060f160bbd0134cc5935e1fcad3a76bcfa673786a');
  assert.equal(bound.binding.normalization,'delegated_static_geometry_parent_v1');
  assert.equal(bound.binding.proof,'delegated_failed_scene_identity_only');
  const noDelegation=bindRosterWorkflowDelegatedSceneV1({args,scenes:[]});assert.equal(noDelegation.binding,null);
  assert.equal(bindRosterWorkflowDelegatedSceneV1({args:{queryKind:'attack_probability'},scenes}).binding,null);
  const explicit={...args,stateRef:failed.value.stateRef};
  assert.deepEqual(bindRosterWorkflowDelegatedSceneV1({args:explicit,scenes}).args,explicit);
  const anchor=scenes.find(s=>s.staticGeometryRepairParent===true);assert.ok(anchor);
  assert.throws(()=>bindRosterWorkflowDelegatedSceneV1({args,scenes:[anchor,{...anchor,stateRef:failed.value.stateRef}]}),
    /ROSTER_WORKFLOW_DELEGATED_SCENE_AMBIGUOUS/);
  const isolated=structuredClone(state);
  isolated.work=isolated.work.filter(w=>w.id===target.id);isolated.work[0].experimentOwnerId=null;
  assert.deepEqual(await projectRosterWorkflowDelegatedScenesV1({state:isolated,workId:target.id,readArtifact}),[]);
});
assert.equal(await fs.readFile(workflow+'/workflow.json','utf8'),before);
report.status=report.failures.length?'failed':'passed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.failures.length)process.exitCode=1;
