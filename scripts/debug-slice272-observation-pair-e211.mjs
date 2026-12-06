import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {prepareRosterWorkflowMethodCompilationV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const out=process.argv[2],root=process.cwd(),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id;
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:method:6023a97a7e28f8b1';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),readArtifact=ref=>read(source+'/artifacts/'+ref+'.json');
const state=await read(source+'/workflow.json'),work=state.work.find(w=>w.id===target),result=await readArtifact(work.resultRef);
assert.equal(result.value.failedWorkOrders.length,1);
const context=await prepareRosterWorkflowMethodCompilationV1({state,work,result,readArtifact});
const options={order:result.value.failedWorkOrders[0].order,scope:work.bindings,namespace:target+':order0',evidenceDirectory:state.evidence,...context};
await fs.writeFile(out+'/case.json',JSON.stringify({base,id,target,resultRef:work.resultRef,options}));
let error;try{compileRosterWorkflowExperimentV1(options);}catch(e){error=e;}
assert.equal(error?.code,'ROSTER_COMPARISON_BINDING_INVALID');
assert.equal(error.detail?.reason,'purpose_participant_configuration_mismatch');
assert.deepEqual(error.detail.differences.map(x=>x.unitInstanceId).sort(),['player1-branch-a778b39cffc2','player1-marine-5']);
await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',code:error.code,detail:error.detail,realProviderCalls:0,nativeCalls:0},null,2));
console.log(JSON.stringify({out,status:'reproduced',code:error.code,reason:error.detail.reason}));
