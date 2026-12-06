import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1,normalizeActiveSandboxReplyV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,live,configFile,previous,out,mode]=process.argv.slice(2),remaining=mode==='--remaining',id='sandbox-experience-generation-1';
const sha=async file=>{const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex');};
let store,roomStore,browser,sandbox,driver,captured=false;
const report={status:'running',realModelCalls:0,originalRoomWrites:0,newNativeActions:0,checks:[]};
await fs.mkdir(out,{recursive:true});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 if(remaining)await fs.copyFile(out+'/result.json',out+'/first-fixture-failure.json');
 const beforeHashes=await Promise.all(['room.sqlite','exploration.sqlite'].map(n=>sha(previous+'/'+n)));
 const failure=JSON.parse(await fs.readFile(previous+'/result.json','utf8'));assert.equal(failure.error.message,'SANDBOX_ONE_SEMANTIC_OPERATION_REQUIRED');
 await fs.writeFile(out+'/red.json',JSON.stringify({error:failure.error,paidReply:previous+'/reply-8.json'},null,2));
 if(!remaining){await fs.copyFile(previous+'/room.sqlite',out+'/room.sqlite');await fs.copyFile(previous+'/exploration.sqlite',out+'/exploration.sqlite');}
 // The copied pending observation owns an existing exact PNG; include its dependency.
 const savedFrames=(await fs.readdir(previous)).filter(n=>n.endsWith('.png'));
 for(const name of savedFrames)if(!await fs.access(out+'/'+name).then(()=>true,()=>false))await fs.copyFile(previous+'/'+name,out+'/'+name);
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const frames={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 const sessions=async()=>({profile:{model:'captured-before-dispatch'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:id,sessionBindingHash:'a'.repeat(64)}),async send(artifact){
   const state=await sandbox.read(id),p=JSON.parse(artifact.nodes.find(n=>n.nodeType==='user-message').content.text);
   assert.equal(p.role,'design');assert.equal(p.provisionalDesign.status,'provisional_not_committed');
   assert.deepEqual(p.provisionalDesign.hypothesis,originalReply.hypothesis);
   const delivered=artifact.nodes.find(n=>n.nodeType==='historical-conditional-experiences').content;
   assert.equal(delivered.length,1);assert.equal(delivered[0].result.ownerSeat,'player2');
   assert.equal(delivered[0].result.status,'unvalidated_candidate');assert(!state.hypotheses?.[1]);
   await fs.writeFile(out+'/next-design-request.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(v=>({...v,data:'[PNG saved separately]'}))},null,2));
   captured=true;throw Error('INJECTED_NEXT_DESIGN_BOUNDARY');
 }});
 function open(){store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort:frames});driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:sessions});}
 open();const initial=await sandbox.read(id),cursor=await driver.read(id);
 const originalPending=remaining?JSON.parse(await fs.readFile(previous+'/result.json','utf8')).requests.at(-1).ref:cursor.pending;
 const paid=await store.load(originalPending),originalReply=paid.providerResult.output.sandbox;
 if(!remaining){
 assert.equal(paid.status,'replied');assert(originalReply.hypothesis&&originalReply.query);
 assert.throws(()=>normalizeActiveSandboxReplyV1({sandbox:{hypothesis:originalReply.hypothesis,query:originalReply.query,decision:{choice:'ambiguous'}}}),/SANDBOX_ONE_SEMANTIC_OPERATION_REQUIRED/);
 await driver.step(id);const consumed=await sandbox.read(id);assert.equal(consumed.events.length,initial.events.length);
 assert.equal(consumed.designDrafts.length,1);assert.equal(consumed.experienceReads.length,1);assert(!consumed.hypotheses?.[1]);
 assert.deepEqual((await store.load(paid.reviewId)).providerResult,paid.providerResult);
 store.close();open();assert.deepEqual(await sandbox.read(id),consumed);
 }else report.checks.push('Reused already-consumed draft/read and passed cold equality; fixed fixture missing the saved PNG only.');
 await assert.rejects(()=>driver.step(id),/INJECTED_NEXT_DESIGN_BOUNDARY/);assert(captured);
 assert.deepEqual(await Promise.all(['room.sqlite','exploration.sqlite'].map(n=>sha(previous+'/'+n))),beforeHashes);
 report.status='passed';report.checks.push('Original paid design draft+query -> staged draft -> own historical read -> cold persistence -> actual next design Provider boundary; no premature hypothesis commit, Native action, model resend or source mutation; unrelated mixed actions still rejected.');
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await save();console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
