import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-method-partitions-e155-');
const request=JSON.parse(await fs.readFile(source+'/artifacts/2a859fc13df8e39e049de75c7b008911b4b43efcad5b53fb0ae11a93fec226fc.json'));
const raw={...request,responseFormat:request.strategyRepairState.originalResponseFormat,promptNodes:request.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};delete raw.strategyRepairState;
const report={phase:'red',actualRequestRef:'2a859fc13df8e39e049de75c7b008911b4b43efcad5b53fb0ae11a93fec226fc',realProviderCalls:0,nativeActions:0,originalWrites:0};
try{const projected=prepareRosterWorkOrderEditCommandV1(raw);assert.ok(projected.responseFormat.schema.properties.comparisonPartitions,'Concrete bug: shared unexecuted order contains both approved arms, but correction cannot repartition it within the existing design');report.status='unexpected_pass';process.exitCode=1;}
catch(error){report.status='reproduced';report.error={code:error.code,message:error.message};}
await fs.writeFile(out+'/red.json',JSON.stringify(report,null,2));
await fs.writeFile(root+'/build/e155-current.json',JSON.stringify({out,phase:'red',status:report.status},null,2));
console.log(JSON.stringify({out,...report}));
