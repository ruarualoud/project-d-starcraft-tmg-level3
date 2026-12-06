import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1,normalizeActiveSandboxReplyV1 as normalize} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
const [source,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
await fs.copyFile(source+'/exploration.sqlite',out+'/exploration.sqlite');
let store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
const report={status:'running',newProviderCalls:0,originalWrites:0,checks:[]};
try{
  const id='sandbox-agent-pilot',cursor=await store.load(id+':driver'),op=await store.load(cursor.pending);
  assert.equal(op.status,'replied');const output=op.providerResult.output;
  assert(!output.channels);assert(output.sandbox.hypothesis);
  assert.deepEqual(normalize(output),normalize({channels:output}));
  assert.throws(()=>normalize({...output,channels:output}));
  assert.throws(()=>normalize({sandbox:{...output.sandbox,decision:{choice:'a'}}}));
  const sandbox=createActiveSandboxExplorationV1({store,roomPort:{},framePort:{}});
  const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:()=>{throw new Error('MUST_NOT_BUY_AGAIN');}});
  const next=await driver.step(id);assert.equal(next.role,'design');assert.equal(next.status,'ready');
  const state=await sandbox.read(id);assert.deepEqual(state.hypotheses[0],output.sandbox.hypothesis);
  const after=await store.load(op.reviewId);assert.equal(after.status,'consumed');assert.deepEqual(after.providerResult,op.providerResult);
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
  assert.deepEqual(await store.load(id),state);
  report.checks.push('Saved real root-channel reply -> exact semantic hypothesis -> outer driver successor -> SQLite cold read; no model request.');
  report.checks.push('Explicit legacy wrapper accepted; ambiguous dual-root and multiple operations rejected.');
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;}
finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
