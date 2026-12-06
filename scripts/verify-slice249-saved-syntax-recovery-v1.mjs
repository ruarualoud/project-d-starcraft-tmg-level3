import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {normalizeActiveSandboxReplyV1,createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
const [source,out]=process.argv.slice(2),id='sandbox-resolution-pilot';
const report={status:'running',realModelCalls:0,newNativeActions:0,checks:[]};let store;
try{
 await fs.mkdir(out,{recursive:true});
 const raw=JSON.parse(await fs.readFile(source+'/reply-7.json','utf8')).output;
 const expected=JSON.parse(raw.providerTurn.content.slice(0,-1));
 let recovery;
 assert.deepEqual(normalizeActiveSandboxReplyV1(raw,{onRecovery:r=>{recovery=r;}}),expected.sandbox);
 assert.equal(recovery.evidence.scalarContentUnchanged,true);
 for(const bad of [
  {providerTurn:{...raw.providerTurn,issue:'output_truncated'}},
  {providerTurn:{...raw.providerTurn,content:raw.providerTurn.content.slice(0,-2)}},
  {providerTurn:{...raw.providerTurn,content:JSON.stringify(expected)+JSON.stringify(expected)}}
 ])assert.throws(()=>normalizeActiveSandboxReplyV1(bad));
 report.checks.push('Saved paid reply scalar-exact; truncated and multiple-document replies rejected.');
 await fs.copyFile(source+'/exploration.sqlite',out+'/exploration.sqlite');
 store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
 const before=await store.load(id),cursor=await store.load(id+':driver'),op=await store.load(cursor.pending);
 assert.equal(before.status,'awaiting_reflection');assert.equal(op.status,'replied');
 const fail=async()=>{throw Error('Unexpected model, frame, or Native call');};
 const sandbox=createActiveSandboxExplorationV1({store,roomPort:new Proxy({},{get:()=>fail}),framePort:new Proxy({},{get:()=>fail})});
 const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:fail});
 const result=await driver.step(id);assert.equal(result.status,'complete');
 const after=await store.load(id),consumed=await store.load(op.reviewId);
 assert.deepEqual(consumed.providerResult,op.providerResult);assert(consumed.syntaxRecovery);
 assert.deepEqual(after.events,before.events);assert.deepEqual(after.candidateMemories.player1,before.candidateMemories.player1);
 const candidate=after.candidateMemories.player2[0];
 for(const key of ['condition','lesson','limitations'])assert.equal(candidate[key],expected.sandbox.reflection[key]);
 assert.equal(candidate.canAffectLiveStrategy,false);
 store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});assert.deepEqual(await store.load(id),after);
 report.checks.push('Outer driver consumes original paid reply → same product candidate → complete → cold read; original reply, usage, actions, previous candidate unchanged.');
 report.status='passed';report.recovery=recovery;
}catch(error){report.status='failed';report.error=error.stack;}
finally{store?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
