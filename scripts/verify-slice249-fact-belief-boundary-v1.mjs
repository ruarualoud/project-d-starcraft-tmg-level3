import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1,normalizeActiveSandboxReplyV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
const [source,out]=process.argv.slice(2);
await fs.mkdir(out,{recursive:true});
const db=new DatabaseSync(source+'/exploration.sqlite',{readOnly:true});
const records=db.prepare('select record_json from sc_postgame_review_v2').all().map(r=>JSON.parse(r.record_json));db.close();
const old=records.find(r=>r.reviewId==='sandbox-agent-pilot');
const ops=records.filter(r=>r.schemaVersion==='active_sandbox_model_operation_v1');
const reflection=ops.find(r=>r.role==='reflection'&&r.trialIndex===0);
const after=JSON.parse(reflection.observation.content[0].text);
const events=old.events.map(e=>{
  const op=ops.find(o=>o.role==='action'&&o.observation.turnId===e.turnId);
  const payload=JSON.parse(op.observation.content[0].text);
  const choice=payload.choices.find(c=>c.choice===normalizeActiveSandboxReplyV1(op.providerResult.output).decision.choice);
  assert(choice);return {...e,executedAction:choice.action};
});
const id='fact-belief-handoff';
let store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/boundary.sqlite'});
const report={status:'running',realModelCalls:0,newNativeActions:0,sourceWrites:0,checks:[]};
let sends=0,delivered;
const roomPort={async observe(){return {seat:'player1',stateHash:events[1].result.stateHash,
  stateRevision:events[1].result.stateRevision,facts:after.facts,
  choices:after.availableChoices,uncoveredDomains:after.uncoveredDomains};},
  async apply(){throw Error('SAVED_TRANSITIONS_ONLY');}};
const framePort={async capture(o){return {stateHash:o.stateHash,seat:o.seat,mimeType:'image/png',ref:'saved-post-trial-frame'};},
  async read(){return Buffer.from(reflection.observation.content[1].data,'base64');}};
try{
  assert((await store.commit(id,null,{...old,reviewId:id,revision:0,events,trialIndex:0,
    status:'awaiting_reflection',pending:null,candidateMemories:{player1:[],player2:[]}})).ok);
  let sandbox=createActiveSandboxExplorationV1({store,roomPort,framePort});
  const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>({profile:{model:'injected-original-public-reply'},
    compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:'boundary-session',sessionBindingHash:'b'.repeat(64)}),
    async send(artifact){
      sends++;delivered=artifact;
      await fs.writeFile(out+'/delivered-prompt.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(x=>({...x,data:'<saved image>'}))},null,2));
      const native=artifact.nodes.find(n=>n.nodeType==='native-observation-ledger');
      assert(native,'Native observations must be separate from prior model beliefs');
      assert.equal(native.authority,'native_evidence');
      const belief=artifact.nodes.find(n=>n.nodeType==='prior-model-beliefs');assert(belief);
      assert.equal(belief.authority,'unverified_model_belief');
      assert(!JSON.stringify(native).includes('expectedConsequence'));
      assert(!JSON.stringify(native).includes('ownDecision'));
      assert.deepEqual(native.content.actions.map(a=>a.action.actionType),['select_casualties','finish_activation']);
      assert.equal(native.content.eventCounts.find(e=>e.eventType==='unit_activation_finished').count,1);
      assert.deepEqual(native.content.provenStrategyClaims,[]);
      assert(!artifact.nodes.some(n=>n.nodeType==='frozen-strategy-assets'));
      assert.equal(artifact.nodes.find(n=>n.nodeType==='frozen-strategy-asset-manifest').content.skillRefs.length,3);
      // Preserve the exact real, erroneous prose. It must not become a fact.
      return {ok:true,output:reflection.providerResult.output};
    }}),onSavedReply:async()=>{throw Error('INJECTED_EXIT_AFTER_REPLY_SAVE');}});
  await assert.rejects(()=>driver.step(id),/INJECTED_EXIT_AFTER_REPLY_SAVE/);
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/boundary.sqlite'});
  sandbox=createActiveSandboxExplorationV1({store,roomPort,framePort});
  const resumed=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>{throw Error('NO_NEW_PROVIDER_REQUEST');}});
  const next=await resumed.step(id);assert.equal(next.status,'ready');
  const current=await sandbox.read(id);assert.equal(current.trialIndex,1);
  const candidate=current.candidateMemories.player1[0];
  assert.equal(candidate.interpretation.status,'unverified_model_interpretation');
  assert.equal(candidate.interpretation.lesson,reflection.providerResult.output.sandbox.reflection.lesson);
  assert.deepEqual(candidate.observationLedger,delivered.nodes.find(n=>n.nodeType==='native-observation-ledger').content);
  assert.deepEqual(candidate.observationLedger.provenStrategyClaims,[]);
  assert.equal(candidate.canAffectLiveStrategy,false);assert.equal(sends,1);
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/boundary.sqlite'});
  assert.deepEqual(await store.load(id),current);
  report.checks.push('Exact saved erroneous reflection is unverified interpretation; Native actions/events remain independent.');
  report.checks.push('Outer driver saves reply -> cold resume consumes once -> next learner -> cold readable candidate.');
  report.checks.push('Reflection has no full strategy text; frozen version manifest and actual image remain.');
  report.promptTextBytes=Buffer.byteLength(JSON.stringify(delivered.nodes));
  report.priorPromptTextBytes=Buffer.byteLength(JSON.stringify(reflection.artifact.nodes));
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;}
finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
