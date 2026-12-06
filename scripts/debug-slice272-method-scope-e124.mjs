import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const nav=JSON.parse(await fs.readFile('build/e123-live-current.json')),source=nav.workflowDirectory;
const state=JSON.parse(await fs.readFile(source+'/workflow.json'));
const get=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const request=await get('ad4f4cf58c20dc8167b768ea41cc7ea30cf3a803926caa7c110d2ffd268d0eac');
const inquiry=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question.value;
const original=(await get('592b4b9f9a58dc7e8d10d7ff1a31b751e4b7f6f5a45619291eca26ecf5658f50')).value.workOrders[0];
const options={scope:state.scope,namespace:'e124-scope',evidenceDirectory:state.evidence.map((e,i)=>({...e,number:i+1})),inquiryAuthorization:inquiry.authorization.proofContract};
const report={providerCalls:0,nativeCalls:0,checks:[]};
try{
 const changed=structuredClone(original),step=changed.steps.find(s=>s.operation==='bounded_joint_temporal'),args=JSON.parse(step.argumentsJson);
 args.participants[0].markerId='mission-marker-2';step.argumentsJson=JSON.stringify(args);
 assert.throws(()=>compileRosterWorkflowExperimentV1({...options,order:changed}),e=>e.code==='ROSTER_WORKFLOW_METHOD_SCOPE_REQUIRES_AUTHOR','Method can currently replace author-selected marker1/3 with marker2');
 report.checks.push('changed-target-requires-author');
 assert.ok(compileRosterWorkflowExperimentV1({...options,order:original}).length);
 const narrow=structuredClone(options.inquiryAuthorization);narrow.obligations[0].roundScope.throughRound=1;
 assert.throws(()=>compileRosterWorkflowExperimentV1({...options,inquiryAuthorization:narrow,order:original}),e=>e.code==='ROSTER_WORKFLOW_METHOD_SCOPE_REQUIRES_AUTHOR');
 assert.throws(()=>compileRosterWorkflowExperimentV1({...options,inquiryAuthorization:null,order:original}),e=>e.code==='ROSTER_WORKFLOW_METHOD_SCOPE_REQUIRES_AUTHOR');
 report.checks.push('authorized-original-preserved-horizon-expansion-and-missing-authority-return');report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,5);process.exitCode=1;}
console.log(JSON.stringify(report));
