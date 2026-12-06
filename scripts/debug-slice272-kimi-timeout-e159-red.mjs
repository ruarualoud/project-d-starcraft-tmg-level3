import fs from 'node:fs/promises';
import path from 'node:path';
import {isExplicitlyRecoverableProviderDispatchV1,isExplicitlyRecoverableProviderFailureV1} from '../packages/secure-provider-runtime/provider-dispatch-recovery-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),source=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi/report.json';
const run=JSON.parse(await fs.readFile(source)),failure=run.turns[0].after.failure;
const report={source,originalCode:failure.code,originalStatus:failure.providerDispatch.status,
  dispatchRecoverable:isExplicitlyRecoverableProviderDispatchV1(failure.providerDispatch),
  failureRecoverable:isExplicitlyRecoverableProviderFailureV1(failure),
  actualProductRefusal:run.failure,realProviderCalls:0,originalWrites:0};
report.status=!report.dispatchRecoverable&&!report.failureRecoverable&&run.failure?.code==='ROSTER_WORKFLOW_TRANSPORT_RESUME_INVALID'?'reproduced':'unexpected';
const out=await fs.mkdtemp(root+'/build/slice272-kimi-timeout-e159-');
await fs.writeFile(out+'/red.json',JSON.stringify(report,null,2));
await fs.writeFile(root+'/build/e159-current.json',JSON.stringify({out,phase:'red',status:report.status},null,2));
console.log(JSON.stringify({out,...report}));if(report.status!=='reproduced')process.exitCode=1;
