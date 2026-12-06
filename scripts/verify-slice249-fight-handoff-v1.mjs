// Concrete missing-fight regression. Reuses passed spatial/PNG/room evidence.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,live,configFile,out]=process.argv.slice(2),id='fight-handoff';
await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,originalRoomWrites:0};
const sha=b=>createHash('sha256').update(b).digest('hex');
let roomStore,store,browser;
try{
 const sourceHash=sha(await fs.readFile(live+'/room.sqlite'));
 // Red run already saved this exact untouched snapshot. Never replay its prefix.
 const red=JSON.parse(await fs.readFile(out+'/red.json','utf8'));
 assert.equal(red.error,'MISSING_CURRENT_NATIVE_FIGHT_CHOICE');
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 const initial=await port.observe('s249-agent-player1');assert.equal(initial.stateRevision,2);
 const choice=initial.choices.find(c=>c.action.actionType==='fight'&&c.nativeConstraints.declineCloseRanksAttackDice>0);
 assert(choice,'Native fight must be selectable');
 assert(!Object.hasOwn(choice.parameterContract,'domainId'));
 const domain=initial.proposals.find(p=>p.choice===choice.choice).domain;
 const target=domain.parameterSchema.targetUnitIds[0];
 const parameters={closeRanksMode:'decline',allocations:[{targetUnitId:target,dice:domain.constraints.declineCloseRanksAttackDice}]};
 for(const field of ['surgeTargetUnitId','criticalTargetUnitId'])if(choice.parameterContract.requiredFields.includes(field))parameters[field]=target;
 await fs.writeFile(out+'/menu-and-parameters.json',JSON.stringify({choice,parameters},null,2));
 report.checks.push('Saved Native r2 fight is exposed through the shared parameter contract; Host domain IDs remain private.');
 const oldDb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});
 const old=JSON.parse(oldDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('sandbox-agent-pilot').record_json);oldDb.close();
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const framePort={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);
  const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});
  return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
 let sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
 await sandbox.create({id,source:{...old.source,engineeringContinuationAfterSavedActions:2},branches:old.branches,bundlesBySeat:old.bundlesBySeat,maxActionsPerTrial:1});
 await sandbox.propose(id,0,{goal:'验证查询→分配→近战后继',hypothesis:'所选攻击分配经同一Native执行',expectedObservation:'原生近战回执并保留查询结果',disconfirmingObservation:'无回执或证据丢失',limits:'只验证一次动作，不证明伤亡期望或胜率'});
 let sends=0,crashOnce=true;const outputs=[
  {query:{kind:'spatial',queryKind:'mission_marker_control',arguments:{}}},
  {decision:{choice:choice.choice,parameters:{...parameters,allocations:[{targetUnitId:target,dice:domain.constraints.declineCloseRanksAttackDice+1}]},purpose:'工程注入错误分配',expectedConsequence:'应返回原合同且不移动状态'}},
  {decision:{choice:choice.choice,parameters,purpose:'工程注入正确分配',expectedConsequence:'Native确定真实后继，不预写伤亡'}},
  {reflection:{condition:'真实r270后继r2隔离副本，单次fight',lesson:'按当前可选目标和原生攻击总数提交分配；本段仅记录Native实际结果',limitations:'注入回复，不证明模型策略提升或完整交战结果'}},
 ];
 const sessionForSeat=async()=>({profile:{model:'injected'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:'fight-handoff',sessionBindingHash:'f'.repeat(64)}),async send(a){
  await fs.writeFile(out+'/request-'+sends+'.json',JSON.stringify({...a,visualInputs:a.visualInputs.map(v=>({...v,data:'[PNG saved separately]'}))},null,2));
  if(sends===1)assert.equal(a.nodes.find(n=>n.nodeType==='native-query-results').content.length,1);
  if(sends===2){const feedback=a.nodes.find(n=>n.nodeType==='native-action-feedback').content;assert.equal(feedback.length,1);assert(feedback[0].feedback.fieldIssues.some(i=>i.code==='allocation_dice_total_or_target_invalid'));}
  if(sends===3){const ledger=a.nodes.find(n=>n.nodeType==='native-observation-ledger').content;assert.equal(ledger.actions[0].action.actionType,'fight');assert.equal(ledger.toolResults.length,1);}
  return {ok:true,output:{sandbox:outputs[sends++]}};}});
 const makeDriver=()=>createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat,onSavedReply:async op=>{if(crashOnce&&sends===3){crashOnce=false;throw Error('INJECTED_SAVED_FIGHT_REPLY');}}});
 let driver=makeDriver();
 const query=await driver.step(id);assert.equal(query.result.source,'shared_native_spatial_runtime');
 const invalid=await driver.step(id);assert.equal(invalid.status,'awaiting_reply');assert(invalid.result.feedback);
 assert.equal((await port.observe(initial.branchId)).stateHash,initial.stateHash);
 report.checks.push('Outer driver query delivered; invalid dice allocation returns exact contract and preserves Native state.');
 await assert.rejects(()=>driver.step(id),/INJECTED_SAVED_FIGHT_REPLY/);
 store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
 sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});driver=makeDriver();
 const action=await driver.step(id);assert.equal(sends,3);assert.equal(action.status,'awaiting_reflection');
 assert.equal(action.result.event.result.stateRevision,3);assert(action.result.event.result.replayMatchesCurrent);
 report.newNativeActions=1;
 await fs.writeFile(out+'/applied.json',JSON.stringify(action,null,2));
 const reflected=await driver.step(id);assert.equal(reflected.status,'ready');assert.equal(reflected.result.nextLearner,'player2');
 const candidate=reflected.result.candidate;assert.equal(candidate.status,'unvalidated_candidate');
 assert.equal(candidate.observationLedger.toolResults.length,1);assert.equal(candidate.canAffectLiveStrategy,false);
 const next=await sandbox.modelObservation(id);assert.equal(next.role,'design');assert.equal(next.seat,'player2');
 assert(!next.content[0].text.includes('工程注入正确分配'));
 const saved=await sandbox.read(id);store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});assert.deepEqual(await store.load(id),saved);
 assert.equal(sha(await fs.readFile(live+'/room.sqlite')),sourceHash);
 report.checks.push('Saved answer cold-consumed once → real Preview/Confirm/Apply/Replay r3 → queries retained in reflection → next learner isolated → cold state equal.');
 report.injectedReplies=sends;report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
