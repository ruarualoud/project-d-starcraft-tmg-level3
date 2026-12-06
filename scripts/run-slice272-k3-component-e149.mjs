import fs from 'node:fs/promises';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const out=await fs.mkdtemp(root+'build/slice272-k3-component-e149-');
const ref=JSON.parse(await fs.readFile(root+'build/e149-k3-review-input-ref.json'));
const source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const request=JSON.parse(await fs.readFile(source+'/artifacts/'+ref.requestRef+'.json'));
const report={status:'initializing',pid:process.pid,source:ref,originalWrites:0,nativeCalls:0,deepSeekCalls:0,
 provider:'kimi_code/k3',scope:'one isolated same-component-review request; no production acceptance',events:[]};
const save=()=>fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));
await fs.writeFile(root+'build/e149-k3-current.json',JSON.stringify({out,pid:process.pid,source:ref},null,2));
await save();let adapter;
try{
 adapter=await createKimiCodeShadowDeliberationV1({directory:out+'/kimi',maxCalls:1,timeoutMs:600000,
  instructions:projectRosterProviderInstructionsV1({request,runKind:'teach-framework'}),
  onProgress:async e=>{report.events.push(e);report.status=e.type;await save();console.log(JSON.stringify(e));}});
 const port=await adapter.factory.createForRun({sessionId:'isolated-k3-D-component-e149',runKind:'teach-framework',
  planHash:'unplanned',onEvent:async e=>{if(e.type==='provider_dispatch')report.dispatch=e.dispatch;await save();}});
 const result=await port.deliberate(request);
 await fs.writeFile(out+'/reply.json',JSON.stringify(result,null,2));
 report.status='completed_unapplied';report.receipt=result.receipt;report.outputAction=result.output.action;
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message};process.exitCode=1;}
finally{await adapter?.close();await save();console.log(JSON.stringify({out,status:report.status,failure:report.failure}));}
