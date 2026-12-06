import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {projectActiveSandboxActionWindowV1} from '../packages/strategy-skills/active-sandbox-facts-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
const [source,stateFile,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const db=new DatabaseSync(source+'/exploration.sqlite',{readOnly:true});
const records=db.prepare('select record_json from sc_postgame_review_v2').all().map(r=>JSON.parse(r.record_json));db.close();
const original=records.find(r=>r.reviewId==='sandbox-agent-pilot');
const ops=records.filter(r=>r.schemaVersion==='active_sandbox_model_operation_v1');
const action=ops.find(r=>r.role==='action'&&r.trialIndex===0&&r.seat==='player1');
const reflection=ops.find(r=>r.role==='reflection'&&r.trialIndex===0);
const raw=JSON.parse(await fs.readFile(stateFile,'utf8'));
const before=JSON.parse(action.observation.content[0].text),after=JSON.parse(reflection.observation.content[0].text);
const report={status:'running',realModelCalls:0,newNativeActions:0,originalWrites:0,checks:[]};
let store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/handoff.sqlite'});
try{
  // Red evidence is the actual bad input/output, not a guessed reproduction.
  assert.equal(before.facts.actionWindow,undefined);
  assert(after.observedHistory.every(e=>e.executedAction===undefined));
  assert.equal(before.choices.find(c=>c.choice===action.providerResult.output.sandbox.decision.choice).action.actionType,'finish_activation');
  await fs.writeFile(out+'/red-evidence.json',JSON.stringify({decision:action.providerResult.output,
    actualChoice:before.choices[0],receipt:original.events[1].result.receipt,
    reflection:reflection.providerResult.output,missing:['actionWindow','executedAction']},null,2));
  const window=projectActiveSandboxActionWindowV1(raw,'player1');
  assert.equal(window.pending.stage,'defender_casualty_selection');
  assert.equal(window.pending.attackerPieceId,'medic_1');assert.equal(window.viewerOwnsCurrentChoice,false);
  assert(!JSON.stringify(window).includes('Rolls'));assert(!JSON.stringify(window).includes('chance'));
  const event=original.events[1],id='window-handoff';
  const state={...original,reviewId:id,revision:0,status:'applying',trialIndex:0,
    events:[original.events[0]],candidateMemories:{player1:[],player2:[]},
    pending:{turnId:event.turnId,compiled:{retainedNativeResult:event.result.resultIdentity},
      decision:action.providerResult.output.sandbox.decision,frame:event.frame,
      observation:{seat:'player1',stateRevision:event.sourceRevision,choices:before.choices}}};
  assert((await store.commit(id,null,state)).ok);
  const roomPort={async apply(){return structuredClone(event.result);},async observe(){return {
    branchId:original.branches[0].branchId,seat:'player1',stateRevision:event.result.stateRevision,
    stateHash:event.result.stateHash,facts:after.facts,choices:after.availableChoices,uncoveredDomains:after.uncoveredDomains};}};
  const framePort={async capture(o){return {stateHash:o.stateHash,seat:o.seat,mimeType:'image/png',ref:'saved-real-frame'};},
    async read(){return Buffer.from(reflection.observation.content[1].data,'base64');}};
  const sandbox=createActiveSandboxExplorationV1({store,roomPort,framePort});
  await sandbox.resume(id);
  let delivered;
  const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>({profile:{model:'injected'},
    compile:observation=>compileActiveSandboxProviderArtifactV1({observation,sessionId:'handoff-session',sessionBindingHash:'a'.repeat(64)}),
    async send(artifact){delivered=JSON.parse(artifact.nodes.find(n=>n.nodeType==='user-message').content.text);
      const ledger=artifact.nodes.find(n=>n.nodeType==='native-observation-ledger').content;
      const finished=ledger.actions.find(e=>e.action?.actionType==='finish_activation');
      assert(finished);assert.equal(finished.action.pieceId,'medic_1');
      assert(ledger.actions.every(e=>!Object.hasOwn(e,'ownDecision')));
      return {ok:true,output:{sandbox:{reflection:{condition:'原r270结算窗口',lesson:'本次只证明结束既有激活，未实测新开激活。',limitations:'注入回复仅验证新的事实交接。'}}}};
    }})});
  const next=await driver.step(id);assert.equal(next.status,'ready');
  const completed=await sandbox.read(id);assert.equal(completed.trialIndex,1);
  assert.equal(completed.candidateMemories.player1[0].evidence[1].executedAction.actionType,'finish_activation');
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/handoff.sqlite'});
  assert.deepEqual(await store.load(id),completed);
  await fs.writeFile(out+'/delivered-reflection.json',JSON.stringify(delivered,null,2));
  report.checks.push('Current pending casualty window projected from saved Native state without future dice.');
  report.checks.push('Saved Native outcome -> product consume -> selected semantic action in reflection -> outer driver memory -> next learner -> cold read.');
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;}
finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
