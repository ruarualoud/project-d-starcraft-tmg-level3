import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterWorkOrderEditCommandV1,projectRosterEmptyCandidateRecoveryV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const root=process.cwd(),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const dir=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/'+id;
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const request=await read('a046a386e381a86bb6573745f471034e0b5c58b029e5e046e63f3b10fd2f2933'),reply=await read('e957dd871891c7fec5d38a108f5fbef160a85c786282fb8bc0dfd034d9e4e607');
const checkpoint=await fs.readFile(root+'/build/e197-local-result.json','utf8').then(JSON.parse).catch(()=>({checks:[]}));
if(!checkpoint.checks.includes('conflicting-source-rejected')){
const result=projectRosterWorkOrderEditCommandV1({request,output:reply.output});
assert.deepEqual(result.errors,[]);
const scene=result.output.workOrders[0].steps.find(s=>s.stepId==='alternative-scene');
assert.equal(scene.bindings.filter(b=>b.argumentPointer==='/stateRef').length,1);
assert.equal(scene.bindings.find(b=>b.argumentPointer==='/stateRef').fromStepId,'alternative-candidate');
const conflict=structuredClone(reply.output);
conflict.command.stepEdits.upsert.find(e=>e.step.stepId==='alternative-scene').step.bindings[0].fromStepId='different-candidate';
assert(projectRosterWorkOrderEditCommandV1({request,output:conflict}).errors.some(e=>e.code==='saved_scene_source_conflict'));
await fs.writeFile(root+'/build/e197-local-result.json',JSON.stringify({status:'partial',checks:['saved-paid-edit-compiles','single-derived-scene-binding','conflicting-source-rejected'],realProviderCalls:0,nativeCalls:0},null,2));
}
const state=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'));
const work=state.work.find(w=>w.id===request.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId);
const recovery=await projectRosterEmptyCandidateRecoveryV1({state,work,readArtifact:read});
assert(recovery,'actual stopped method must qualify without changing any choice');
assert.equal(recovery.replyRef,'e957dd871891c7fec5d38a108f5fbef160a85c786282fb8bc0dfd034d9e4e607');
await fs.writeFile(root+'/build/e197-local-result.json',JSON.stringify({status:'passed',checks:['saved-paid-edit-compiles','single-derived-scene-binding','conflicting-source-rejected','actual-recovery-qualified'],recovery,originalCalls:work.operationState.calls.length,realProviderCalls:0,nativeCalls:0},null,2));
console.log(JSON.stringify({status:'passed',recoveryKind:recovery.kind,replyRef:recovery.replyRef}));
