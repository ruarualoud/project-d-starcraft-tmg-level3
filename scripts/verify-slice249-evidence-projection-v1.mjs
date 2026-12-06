import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {projectActiveSandboxEvidenceForModelV1,readActiveSandboxTrialEvidenceV1} from '../packages/strategy-skills/active-sandbox-evidence-projection-v1.mjs';
const [source,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const digest=async f=>createHash('sha256').update(await fs.readFile(f)).digest('hex');
const sourceHash=await digest(source+'/exploration.sqlite');
const db=new DatabaseSync(source+'/exploration.sqlite',{readOnly:true});
const rows=db.prepare('select record_json from sc_postgame_review_v2').all().map(x=>JSON.parse(x.record_json));db.close();
const old=rows.find(x=>x.schemaVersion==='starcraft_active_sandbox_v1');
const reply=rows.find(x=>x.role==='reflection'&&x.trialIndex===0);
const raw=JSON.parse(reply.observation.content[0].text);
const projection=projectActiveSandboxEvidenceForModelV1(raw.observationLedger);
const report={status:'running',realModelCalls:0,newNativeActions:0,sourceWrites:0,checks:[]};
let store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/gate.sqlite'});
const id='evidence-projection-gate';let sends=0,first,readQuery;
const roomPort={async observe(){return {seat:'player1',stateRevision:raw.observationLedger.actions.at(-1).afterRevision,
  stateHash:old.events.filter(x=>x.trialIndex===0).at(-1).result.stateHash,
  facts:raw.facts,choices:raw.availableChoices,availableQueries:raw.availableQueries,uncoveredDomains:raw.uncoveredDomains};},
  async queryFacts(){throw Error('NO_REMEASUREMENT');},async apply(){throw Error('NO_NEW_NATIVE_ACTION');}};
const framePort={async capture(o){return {stateHash:o.stateHash,seat:o.seat,mimeType:'image/png',ref:'saved-real-frame'};},
 async read(){return Buffer.from(reply.observation.content[1].data,'base64');}};
try{
  // Reconstruct the exact old ledger, proving no relationship, precision label
  // or raw value was lost by the transport change.
  const restored=structuredClone(projection.ledger);
  for(const ref of projection.deferredEvidence){
    let original=raw.observationLedger;for(const k of ref.sourcePath)original=original[k];
    let cursor=restored;for(const k of ref.sourcePath.slice(0,-1))cursor=cursor[k];
    cursor[ref.sourcePath.at(-1)]=original;
    const selected=readActiveSandboxTrialEvidenceV1({ledger:raw.observationLedger,request:{kind:'read_trial_evidence',evidenceRef:ref.evidenceRef,part:'node',nodeId:original[0].nodeId}});
    assert.deepEqual(selected.node,original[0]);
    const page=readActiveSandboxTrialEvidenceV1({ledger:raw.observationLedger,request:{kind:'read_trial_evidence',evidenceRef:ref.evidenceRef,part:'catalogue'}});
    assert.equal(page.total,1804);assert.equal(page.nextOffset,64);
  }
  assert.deepEqual(restored,raw.observationLedger);
  assert.equal(projection.measurementInventory.measurements.filter(m=>m.query.kind==='attack_probability').length,0);
  assert.throws(()=>readActiveSandboxTrialEvidenceV1({ledger:raw.observationLedger,request:{kind:'read_trial_evidence',evidenceRef:'other-seat',part:'catalogue'}}),/REFERENCE_NOT_VISIBLE/);
  report.checks.push('lossless_reconstruction_and_exact_node_read','explicit_paging_and_unknown_refs_rejected','current_inventory_has_no_probability_query');
  assert((await store.commit(id,null,{...old,reviewId:id,revision:0,trialIndex:0,status:'awaiting_reflection',pending:null,
    candidateMemories:{player1:[],player2:[]},trialEvidenceReads:[]})).ok);
  for(const binding of Object.values(old.experienceCollectionsBySeat||{})){
    const collection=rows.find(r=>r.reviewId===binding.collectionId);
    assert(collection);assert((await store.commit(collection.reviewId,null,collection)).ok);
  }
  let sandbox=createActiveSandboxExplorationV1({store,roomPort,framePort});
  const session={compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:'offline-gate',sessionBindingHash:'f'.repeat(64)}),
    profile:{model:'injected-evidence-selection'},async send(artifact){
      sends++;if(sends===1){first=artifact;
        const refs=artifact.nodes.find(n=>n.nodeType==='deferred-current-trial-evidence').content;
        assert.equal(refs.length,2);
        const index=artifact.nodes.find(n=>n.nodeType==='current-trial-measurement-inventory').content;
        assert.deepEqual(index,projection.measurementInventory);
        readQuery={kind:'read_trial_evidence',evidenceRef:refs[0].evidenceRef,part:'node',
          nodeId:raw.observationLedger.experiment.measurements[1].result.receipt.result.nodes.terrain[0].nodeId};
        return {ok:true,output:{sandbox:{query:readQuery}}};
      }
      assert.equal(sends,2);
      const delivered=artifact.nodes.find(n=>n.nodeType==='delivered-current-trial-evidence').content;
      assert.equal(delivered.length,1);assert.deepEqual(delivered[0].request,readQuery);
      assert.equal(delivered[0].result.node.nodeId,readQuery.nodeId);
      // Preserve the real mistaken interpretation; never convert it to truth.
      return {ok:true,output:reply.providerResult.output};
    }};
  let driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>session,onSavedReply:async()=>{throw Error('INJECTED_EXIT_AFTER_SAVED_QUERY');}});
  await assert.rejects(()=>driver.step(id),/INJECTED_EXIT_AFTER_SAVED_QUERY/);
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/gate.sqlite'});
  sandbox=createActiveSandboxExplorationV1({store,roomPort,framePort});
  driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>{throw Error('MUST_REUSE_SAVED_REPLY');}});
  const consumed=await driver.step(id);assert.equal(consumed.status,'awaiting_reflection');assert.equal(sends,1);
  const observed=await sandbox.modelObservation(id);
  assert.equal(observed.queryCount,1);
  await assert.rejects(()=>sandbox.readTrialEvidence(id,id+':trial1:reflection',readQuery),/TURN_NOT_CURRENT/);
  driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>session});
  const successor=await driver.step(id);assert.equal(successor.status,'ready');assert.equal(successor.result.nextLearner,'player2');
  const saved=await sandbox.read(id),candidate=saved.candidateMemories.player1[0];
  assert.equal(candidate.interpretation.status,'unverified_model_interpretation');
  assert.equal(candidate.canAffectLiveStrategy,false);
  assert.equal(candidate.observationLedger.experiment.measurements[1].result.receipt.result.nodes.terrain.length,1804);
  assert.equal(candidate.lesson,reply.providerResult.output.sandbox.reflection.lesson);
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/gate.sqlite'});
  assert.deepEqual(await store.load(id),saved);
  assert.equal(await digest(source+'/exploration.sqlite'),sourceHash);
  report.checks.push('saved_query_reply_cold_consumption_without_new_request','actual_successor_reflection_receives_exact_evidence','stale_trial_rejected','candidate_keeps_original_evidence_and_unverified_interpretation','cold_read_and_original_unchanged');
  report.promptBytes=Buffer.byteLength(JSON.stringify(first.nodes));
  report.oldPromptBytes=JSON.parse(await fs.readFile(out+'/red.json','utf8')).promptBytes;
  report.reductionFraction=1-report.promptBytes/report.oldPromptBytes;
  assert(report.reductionFraction>0.85);
  await fs.writeFile(out+'/delivered-prompt.json',JSON.stringify({...first,visualInputs:first.visualInputs.map(x=>({...x,data:'<unchanged saved real PNG>'}))},null,2));
  report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
