// Actual B stopped before dispatch although the executor supports this typed alias.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {normalizeRosterWorkflowStateReferenceArgumentsV1,resolveRosterWorkflowStateReferenceV1} from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterWorkflowChoiceContractV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=await get('454c7ce866c32a5371159e9921dd1539ecd6942cb636a420184660c251295ce7');
const reply=await get('19a3c890a2dd175cce3616d146b3bf8993e5db62e40959aa3fa92674c664de2c');
const work=state.work.find(w=>w.operationState?.correction?.originalReplyRef==='19a3c890a2dd175cce3616d146b3bf8993e5db62e40959aa3fa92674c664de2c');
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 const projected=projectRosterWorkOrderEditCommandV1({request,output:reply.output});assert.deepEqual(projected.errors,[]);
 const order=projected.output.workOrders[0],sent=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 const options={order,scope:work.bindings,namespace:work.id+':order0',evidenceDirectory:state.evidence,
   comparisonPurpose:sent.inputs.comparisonPurpose,choiceContract:rosterWorkflowChoiceContractV1({state,workId:work.id})};
 const compiled=compileRosterWorkflowExperimentV1(options);
 assert.equal(compiled.length,4);assert.equal(compiled[0].inputs.request.value.bindings[0].pointer,'/branchIdRef');
 const sourceNumber=order.steps[0].bindings[0].fromEvidenceNumber,entry=state.evidence[sourceNumber-1];
 const source=await get(entry.artifactRef),ref=source.value?.stateRef??source.stateRef;
 assert(ref,'Actual selected source must contain a complete typed state identity');
 const normalized=normalizeRosterWorkflowStateReferenceArgumentsV1({...compiled[0].inputs.request.value.args,branchIdRef:ref});
 assert.deepEqual(normalized.args.stateRef,ref);assert.equal(normalized.binding.sourceArgumentPointer,'/branchIdRef');
 const resolved=resolveRosterWorkflowStateReferenceV1(normalized.args,{sourceStateHash:ref.sourceStateHash});
 assert.equal(resolved.contextRef,ref.contextRef);assert.deepEqual(resolved.spec,JSON.parse(order.steps[0].argumentsJson).spec);
 const bad=structuredClone(order);bad.steps[0].bindings[0].resultPointer='/receipt/branchStateHash';
 assert.throws(()=>compileRosterWorkflowExperimentV1({...options,order:bad}),e=>e.code==='ROSTER_WORKFLOW_BINDING_TARGET_MISSING');
 assert.throws(()=>normalizeRosterWorkflowStateReferenceArgumentsV1({branchIdRef:'root'}),e=>e.code==='ROSTER_WORKFLOW_STATE_REF_INVALID');
 assert.throws(()=>normalizeRosterWorkflowStateReferenceArgumentsV1({branchIdRef:ref,stateRef:{...ref,stateHash:'0'.repeat(64)}}),e=>e.code==='ROSTER_WORKFLOW_STATE_REF_CONFLICT');
 const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply,request,directory:state.evidence.map((e,i)=>({...e,number:i+1}))});
 assert.equal(recovery?.repairKind,'unissued_method_compiler_contract');assert.equal(recovery.providerReplayed,false);
 const oldScope=structuredClone(state);oldScope.scope.map='not-current';
 assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:oldScope,work,reply,request,directory:state.evidence}),null);
 const alreadyIssued=structuredClone(state);alreadyIssued.work.push(compiled[0]);
 assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:alreadyIssued,work,reply,request,directory:state.evidence}),null);
 assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
 report.status='passed';report.sourceNumber=sourceNumber;report.originalReplyPreserved=true;report.nativeLegalityProven=false;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-bound-state-contract-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
