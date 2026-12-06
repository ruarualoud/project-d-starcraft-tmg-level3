import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1,normalizeActiveSandboxReplyV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,live,configFile,paid,out]=process.argv.slice(2),id='owned-design';
const report={status:'running',realModelCalls:0,originalRoomWrites:0,steps:[],checks:[]};
const sha=b=>createHash('sha256').update(b).digest('hex');const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));
let roomStore,store,browser,sandbox,driver,sendCount=0,crashOnce=true;const requests=[];
try{
 await fs.mkdir(out,{recursive:true});const sourceHash=sha(await fs.readFile(live+'/room.sqlite'));
 assert.equal((await json(out+'/red.json')).issue,'DESIGN_BEFORE_LEARNER_CHOICE');
 await fs.copyFile(live+'/room.sqlite',out+'/room.sqlite');
 const oldDb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});const old=JSON.parse(oldDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('sandbox-agent-pilot').record_json);oldDb.close();
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const framePort={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 async function sessionForSeat(){return {profile:{model:'recorded-or-injected-engineering'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:id,sessionBindingHash:'a'.repeat(64)}),async send(artifact){
   const st=await sandbox.read(id),obs=await sandbox.modelObservation(id),p=JSON.parse(obs.content[0].text);
   requests.push({role:obs.role,seat:obs.seat,trial:obs.trialIndex,revision:st.pending?.observation.stateRevision,choices:(p.availableChoices||p.choices||[]).length});
   await fs.writeFile(out+'/request-'+sendCount+'.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(x=>({...x,data:'[actual PNG saved separately]'}))},null,2));sendCount++;
   let n;
   if(obs.role==='design'){
     assert.equal(obs.seat,p.facts.activeSideKey);assert(p.availableChoices.length>0);assert.equal(p.experimentScope.controlledSeat,obs.seat);
     if(obs.trialIndex===1){assert(st.events.some(e=>e.trialIndex===1&&e.seat==='player1'));assert(p.availableChoices.every(c=>c.action.actionType==='select_casualties'));
       return {ok:true,output:{sandbox:{hypothesis:{goal:'工程注入：选择当前合法伤亡组合',hypothesis:'比较当前可选模型位置并选择保留方案',expectedObservation:'实际所选伤亡及剩余模型变化',disconfirmingObservation:'未执行或没有足够比较证据',limits:'只测试角色交接，不证明策略优越'}}}};
     }n=0;
   }else if(obs.role==='reflection')n=obs.trialIndex===0?3:7;
   else {if(obs.trialIndex===1&&obs.seat==='player1'){assert.equal(st.hypotheses?.[1],undefined);assert.equal(artifact.nodes.find(x=>x.nodeType==='prior-model-beliefs').content.hypothesis,null);}n=obs.trialIndex===0?(obs.seat==='player1'?1:2):(obs.seat==='player1'?5:6);}
   const saved=await json(paid+'/reply-'+n+'.json');return {ok:true,output:{sandbox:normalizeActiveSandboxReplyV1(saved.output)}};
 }};}
 function open(){store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat,onSavedReply:async op=>{if(crashOnce&&op.role==='design'&&op.trialIndex===1){crashOnce=false;throw Error('INJECTED_STOP_AFTER_SAVED_DESIGN_REPLY');}}});}
 open();await sandbox.create({id,source:old.source,branches:old.branches,bundlesBySeat:old.bundlesBySeat,maxActionsPerTrial:16,completionPolicy:{kind:'learner_action_resolved_v1',learnerActionTypes:['fight','select_casualties']},designTiming:'learner_decision_v1'});
 while((await sandbox.read(id)).status!=='complete'){
   try{const step=await driver.step(id);report.steps.push({role:step.role,seat:step.seat,trial:step.trialIndex,status:step.status});}
   catch(e){if(e.message!=='INJECTED_STOP_AFTER_SAVED_DESIGN_REPLY')throw e;const calls=sendCount;const before=await sandbox.read(id);const events=before.events.length;store.close();open();const resumed=await driver.step(id);assert.equal(sendCount,calls);assert.equal((await sandbox.read(id)).events.length,events);report.steps.push({role:resumed.role,seat:resumed.seat,trial:resumed.trialIndex,status:resumed.status,coldRecovered:true});report.checks.push('Saved design reply consumed after cold restart without provider/Native repetition.');}
   await fs.writeFile(out+'/progress.json',JSON.stringify(report,null,2));
 }
 const state=await sandbox.read(id);assert.equal(state.events.length,4);assert.equal(sendCount,8);
 assert.deepEqual(requests.map(x=>[x.role,x.seat,x.trial]),[['design','player1',0],['action','player1',0],['action','player2',0],['reflection','player1',0],['action','player1',1],['design','player2',1],['action','player2',1],['reflection','player2',1]]);
 const c=state.hypothesisContexts[1];assert.equal(c.seat,'player2');assert.equal(c.stateRevision,3);assert.equal(c.precedingOpponentActions,1);
 assert.deepEqual(state.candidateMemories.player2[0].experimentDesignContext,c);
 const actRequest=requests.find(x=>x.role==='action'&&x.seat==='player2'&&x.trial===1);assert.equal(actRequest.revision,c.stateRevision);
 store.close();open();assert.deepEqual(await sandbox.read(id),state);assert.equal(sha(await fs.readFile(live+'/room.sqlite')),sourceHash);
 await fs.writeFile(out+'/candidate-memories.json',JSON.stringify(state.candidateMemories,null,2));await fs.writeFile(out+'/events.json',JSON.stringify(state.events,null,2));
 report.checks.push('Current actual learner menu before design; frozen opponent acts first; design context reaches own action/reflection/candidate and cold read.');
 report.status='passed';report.injectedReplies=sendCount;report.newNativeActions=4;report.requests=requests;
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
