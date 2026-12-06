// Concrete K3 completed-non-JSON regression. ACP is injected; Adapter and
// workflow Provider boundary are production code. No credentials/model/Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {createRosterWorkflowProviderBoundaryV1} from '../packages/roster-planning-workspace/roster-workflow-provider-boundary-v1.mjs';
import {rosterRoleReplyCommunicationErrorsV1} from '../packages/roster-strategist/roster-role-communication-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=process.argv[2],phase=process.argv[3];
assert(out&&['red','green'].includes(phase));
const source=path.join(root,'build/slice272-resource-author-c28-9CK6an/kimi-call-JAHiLb/session');
const request=JSON.parse(await fs.readFile(source+'/turn-01.request.private.json','utf8'));
const rawText=await fs.readFile(source+'/turn-01.response.private.txt','utf8');
const terminal=JSON.parse(await fs.readFile(source+'/turn-01.terminal.private.json','utf8'));
assert.equal(terminal.failed,false);assert.equal(terminal.acpStopReason,'end_turn');
assert.equal(rawText.length,298);
const runDir=path.join(out,phase);await fs.mkdir(runDir,{recursive:true});
await fs.writeFile(runDir+'/fake-output.txt',rawText,{mode:0o600});
const executable=runDir+'/offline-kimi';
await fs.writeFile(executable,'#!'+process.execPath+'\nawait import('+JSON.stringify(pathToFileURL(root+'/scripts/fixture-slice272-kimi-acp-e152.mjs').href)+');\n',{mode:0o755});
const report={status:'running',source:'kimi-call-JAHiLb',checks:[],realProviderCalls:0,nativeCalls:0,offlineProtocolCalls:0};
let adapter;const events=[];
try{
 adapter=await createKimiCodeShadowDeliberationV1({directory:runDir+'/session',executable,
   instructions:'Offline reproduction of the saved completed public response.',maxCalls:1,timeoutMs:5000});
 const port=await createRosterWorkflowProviderBoundaryV1({factory:adapter.factory,
   sessionId:request.sessionId,runKind:'offline_e210',onEvent:e=>events.push(e)});
 let reply;
 try{reply=await port.deliberate(request);}
 catch(error){report.observedError={name:error.name,code:error.code??null,message:error.message,
   dispatchStatus:error.providerDispatch?.status??null};throw error;}
 report.offlineProtocolCalls=1;
 await fs.writeFile(runDir+'/reply.json',JSON.stringify(reply),{mode:0o600});
 assert.equal(reply.dispatchOutcome,'completed_invalid');assert.equal(reply.output,null);
 assert.equal(reply.providerFailure.rawText,rawText);
 assert.equal(reply.providerFailure.contextHash,request.contextHash);
 assert.deepEqual(reply.providerFailure.outputContractRef,request.responseFormat.outputContractRef);
 assert.deepEqual(rosterRoleReplyCommunicationErrorsV1(request,reply),[]);
 assert.deepEqual(reply.receipt.usage,{inputUnits:3,outputUnits:1,totalUnits:4});
 assert.equal(events.filter(e=>e.type==='round_failed').length,1);
 assert.equal(events.filter(e=>e.type==='round_completed').length,0);
 report.checks.push('Actual K3 ACP Adapter returns the exact completed malformed public response through the shared failed-output boundary; no accepted decision or network resend');
 report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
finally{await adapter?.close();
 report.events=events.map(e=>({type:e.type,code:e.code,status:e.dispatch?.status,
   hasFailedOutputRecord:Boolean(e.failedOutputRecord),usage:e.usage}));
 await fs.writeFile(path.join(out,phase+'.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));}
