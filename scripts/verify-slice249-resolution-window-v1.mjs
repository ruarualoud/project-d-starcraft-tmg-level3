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
import {evaluateActiveSandboxTrialBoundaryV1,buildActiveSandboxTransitionEvidenceV1} from '../packages/strategy-skills/active-sandbox-evidence-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,live,configFile,out,checkpoint]=process.argv.slice(2),id='resolution-window';
const report={status:'running',realModelCalls:0,originalRoomWrites:0,steps:[],checks:[]};
const sha=b=>createHash('sha256').update(b).digest('hex');
let roomStore,store,browser,sandbox,port,driver,sends=0,loseApply=!checkpoint;
await fs.mkdir(out,{recursive:true});
try{
 const sourceHash=sha(await fs.readFile(live+'/room.sqlite'));
 const red=JSON.parse(await fs.readFile(out+'/red.json','utf8'));
 assert(red.failures.includes('REFLECTION_BEFORE_ANY_LEARNER_ACTION'));
 await fs.copyFile((checkpoint||live)+'/room.sqlite',out+'/room.sqlite');
 if(checkpoint)await fs.copyFile(checkpoint+'/exploration.sqlite',out+'/exploration.sqlite');
 const oldDb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});
 const old=JSON.parse(oldDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('sandbox-agent-pilot').record_json);oldDb.close();
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const framePort={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);
   const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});
   return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 async function sessionForSeat(){return {profile:{model:'injected-engineering'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:id,sessionBindingHash:'e'.repeat(64)}),
   async send(artifact){
     const state=await sandbox.read(id),o=await sandbox.modelObservation(id),payload=JSON.parse(o.content[0].text);
     await fs.writeFile(out+'/request-'+sends+'.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(v=>({...v,data:'[PNG saved separately]'}))},null,2));
     let output;
     if(o.role==='design')output={hypothesis:{goal:'工程验证本人近战及完整结算窗口',hypothesis:'实际本人fight后结算才进入反思',expectedObservation:'原生状态差异及窗口闭合',disconfirmingObservation:'本人未行动或尚有pending却宣称完整',limits:'注入工程，不证明策略改善'}};
     else if(o.role==='reflection'){
       assert(['learner_action_resolved','no_player_action_window'].includes(payload.observationLedger.trialBoundary.reason));
       assert(payload.observationLedger.actions.some(a=>a.realizedStateChange.realizedChanges.some(x=>x.field==='currentModels'&&x.after<x.before)));
       output={reflection:{condition:'同一保存前缀的有限近战及结算',lesson:'只将投影中的模型与Supply变化作为已实现事实；候选未发布',limitations:'注入回复，不能证明真实模型理解或策略优越'}};
     }else{
       const observed=state.pending.observation;
       // The recorded failure used the three-die Medic. The two-die alternative
       // resolves immediately with no casualties under this saved chance state.
       let choice=observed.choices.filter(c=>c.action.actionType==='fight'&&c.nativeConstraints.declineCloseRanksAttackDice>0)
         .sort((a,b)=>b.nativeConstraints.declineCloseRanksAttackDice-a.nativeConstraints.declineCloseRanksAttackDice)[0],parameters;
       if(choice){const d=observed.proposals.find(p=>p.choice===choice.choice).domain;const target=d.parameterSchema.targetUnitIds[0];
         parameters={closeRanksMode:'decline',allocations:[{targetUnitId:target,dice:d.constraints.declineCloseRanksAttackDice}]};
         for(const f of ['surgeTargetUnitId','criticalTargetUnitId'])if(choice.parameterContract.requiredFields.includes(f))parameters[f]=target;
       }else choice=observed.choices.find(c=>c.action.actionType==='select_casualties')||observed.choices.find(c=>c.action.actionType==='finish_activation')||observed.choices[0];
       assert(choice,'Current Native action must be supported to finish the window');
       output={decision:{choice:choice.choice,...(parameters?{parameters}:{}),purpose:'工程注入当前合法动作',expectedConsequence:'读取实际Native变化，不预写伤亡'}};
     }
     sends++;return {ok:true,output:{sandbox:output}};
   }};}
 async function open(){
   const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
   const base=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
   port={...base,async apply(c){const result=await base.apply(c);if(loseApply){loseApply=false;throw Error('INJECTED_APPLY_REPLY_LOST');}return result;}};
   store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
   sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
   driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat});
 }
 await open();
 const beforeRevisions=await Promise.all(old.branches.map(async b=>(await roomStore.loadRoom(b.branchId)).stateRevision));
 if(!checkpoint){
 await sandbox.create({id,source:{...old.source,continuationAfterSavedActions:2},branches:old.branches,bundlesBySeat:old.bundlesBySeat,
   maxActionsPerTrial:16,completionPolicy:{kind:'learner_action_resolved_v1',learnerActionTypes:['fight']}});
 await driver.step(id);
 await assert.rejects(()=>driver.step(id),/INJECTED_APPLY_REPLY_LOST/);
 const callsAtCrash=sends;store.close();roomStore.close();await open();
 const resumed=await driver.step(id);assert.equal(sends,callsAtCrash);assert.equal(resumed.status,'ready');
 const first=resumed.result.event;
 assert.equal(first.result.stateRevision,3);assert(first.result.replayMatchesCurrent);
 assert(first.afterStateFacts.actionWindow.pending);
 assert.equal(first.realizedStateChange.realizedChanges.filter(x=>['currentModels','isDestroyed'].includes(x.field)).length,0);
 const p2Boundary=evaluateActiveSandboxTrialBoundaryV1({...await sandbox.read(id),branches:[{learnerSeat:'player2'}]},0);
 assert.equal(p2Boundary.shouldReflect,false);assert.equal(p2Boundary.learnerActionObserved,false);
 report.checks.push('Lost Apply reply → outer driver cold recovery once; pending casualties create no realized removal; rival action alone cannot complete learner trial.');
 await fs.writeFile(out+'/first-pending-event.json',JSON.stringify(first,null,2));
 }else if((await sandbox.read(id)).status==='applying'){
   assert.equal((await sandbox.read(id)).status,'applying');
   const consumed=await driver.step(id);assert.equal(sends,0);
   assert.equal(consumed.result.event.choiceAction.actionType,'select_casualties');
   assert.equal(consumed.status,'ready');
   assert.equal(evaluateActiveSandboxTrialBoundaryV1(await sandbox.read(id),1).learnerActionObserved,false);
   report.checks.push('Saved defender casualty reply cold-consumed; Native fight executor is not counted as the learner choosing to attack.');
 }
 const candidateBefore=checkpoint?structuredClone((await sandbox.read(id)).candidateMemories.player1):null;
 while((await sandbox.read(id)).status!=='complete'){
   const step=await driver.step(id);report.steps.push({status:step.status,role:step.role,seat:step.seat,trial:step.trialIndex,action:step.result?.event?.executedAction?.actionType});
   await fs.writeFile(out+'/progress.json',JSON.stringify(report,null,2));
 }
 const state=await sandbox.read(id);
 for(const seat of checkpoint?['player2']:['player1','player2']){
   const c=state.candidateMemories[seat][0];assert.equal(c.canAffectLiveStrategy,false);
   assert(['learner_action_resolved','no_player_action_window'].includes(c.trialBoundary.reason));
   if(c.trialBoundary.reason==='learner_action_resolved')assert(c.observationLedger.actions.some(a=>a.seat===seat&&a.action?.actionType==='fight'));
   else {assert.equal(c.trialBoundary.learnerActionObserved,false);assert.equal(c.trialBoundary.hypothesisProven,false);}
 }
 if(candidateBefore)assert.deepEqual(state.candidateMemories.player1,candidateBefore);
 const exhausted=evaluateActiveSandboxTrialBoundaryV1({...state,maxActionsPerTrial:1,events:[state.events[0]],branches:[{learnerSeat:'player2'}]},0);
 assert.equal(exhausted.reason,'action_budget_exhausted');assert.equal(exhausted.learnerActionObserved,false);assert.equal(exhausted.hypothesisProven,false);
 const missing=buildActiveSandboxTransitionEvidenceV1({pieces:[{id:'u',models:[{id:'m',isOnField:true}]}]},{pieces:[],actionWindow:{pending:null}});
 assert.equal(missing.realizedChanges.length,0);assert.equal(missing.visibilityChanges[0].status,'not_in_after_projection');
 const legacy=evaluateActiveSandboxTrialBoundaryV1({...state,completionPolicy:undefined,maxActionsPerTrial:1},0);assert.equal(legacy.policy,'fixed_action_budget_v1');assert(legacy.shouldReflect);
 await fs.writeFile(out+'/candidate-memories.json',JSON.stringify(state.candidateMemories,null,2));
 await fs.writeFile(out+'/native-events.json',JSON.stringify(state.events,null,2));
 store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});assert.deepEqual(await store.load(id),state);
 assert.equal(sha(await fs.readFile(live+'/room.sqlite')),sourceHash);
 report.checks.push('Current trial closes at its actual Native boundary; absence of learner attack stays untested; passed prior candidate remains unchanged; reflection/cold store preserve deltas.');
 report.checks.push('Finite budget marks untested endpoint, visibility loss never implies death, legacy fixed budget remains unchanged.');
 const afterRevisions=await Promise.all(old.branches.map(async b=>(await roomStore.loadRoom(b.branchId)).stateRevision));
 report.injectedReplies=sends;report.totalRecordedNativeActions=state.events.length;
 report.newNativeActions=afterRevisions.reduce((n,r,i)=>n+r-beforeRevisions[i],0);report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
