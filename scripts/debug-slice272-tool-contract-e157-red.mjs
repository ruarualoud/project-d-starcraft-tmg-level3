import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assertPregameScenarioIntentV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {assertRosterLocalScenarioPlacementsV1} from '../packages/roster-strategist/roster-experiment-scope-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=await fs.mkdtemp(root+'/build/slice272-tool-contract-e157-');
const source=root+'/build/slice272-provider-convergence-e156-y4JqGe/deepseek/turn-2-result.json';
const failed=JSON.parse(await fs.readFile(source)).value.failedWorkOrders[0];
const order=failed.order,args=JSON.parse(order.steps[0].argumentsJson);
const report={out,status:'running',source,providerCalls:0,nativeCalls:0,originalWrites:0};
try{let actual;try{assertPregameScenarioIntentV1(args.spec);assertRosterLocalScenarioPlacementsV1({scope:order.experimentScope,args});}catch(e){actual={code:e.code,detail:e.detail??null,queryRepair:e.queryRepair};}
report.actual=actual;assert.equal(actual?.code,'PREGAME_LAB_PLACEMENT_INPUT_INVALID');report.status='unexpected_pass';}
catch(e){report.status='reproduced';report.assertion=e.message;}
await fs.writeFile(out+'/red.json',JSON.stringify(report,null,2));await fs.writeFile(root+'/build/e157-current.json',JSON.stringify({out,phase:'red',status:report.status},null,2));console.log(JSON.stringify({out,status:report.status,actualCode:report.actual?.code}));
