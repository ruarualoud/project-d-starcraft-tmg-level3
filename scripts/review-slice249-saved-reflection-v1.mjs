// Re-read an immutable real sandbox trial. No action or new game simulation.
// Same reflection input/compiler/driver; only saved public observations are
// mounted. Old memory remains intact and the new candidate is a separate asset.
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {projectActiveSandboxActionWindowV1} from '../packages/strategy-skills/active-sandbox-facts-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1,normalizeActiveSandboxReplyV1 as normalize} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {createActiveSandboxProviderSessionV1} from '../packages/strategy-skills/active-sandbox-provider-session-v1.mjs';
import {readStarcraftTmgDeepSeekCredentialFromKeychainV1} from '../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs';
const [source,stateFile,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true,mode:0o700});
const db=new DatabaseSync(source+'/exploration.sqlite',{readOnly:true});
const records=db.prepare('select record_json from sc_postgame_review_v2').all().map(r=>JSON.parse(r.record_json));db.close();
const old=records.find(r=>r.reviewId==='sandbox-agent-pilot');
const ops=records.filter(r=>r.schemaVersion==='active_sandbox_model_operation_v1');
const priorReflection=ops.find(r=>r.role==='reflection'&&r.trialIndex===0);
const after=JSON.parse(priorReflection.observation.content[0].text),raw=JSON.parse(await fs.readFile(stateFile,'utf8'));
assert.equal(hash(raw),old.source.stateHash);
const roomStore=createSqliteStarcraftTmgRoomStore({filename:source+'/room.sqlite',encryption:{key:await fs.readFile(source+'/room-key.private')}});
const branch=old.branches[0],aggregate=await roomStore.loadRoom(branch.branchId);roomStore.close();
assert.equal(aggregate.envelope.stateHash,old.events.filter(e=>e.trialIndex===0).at(-1).result.stateHash);
const events=old.events.map(e=>{
  const op=ops.find(o=>o.role==='action'&&o.observation.turnId===e.turnId);
  assert(op);const payload=JSON.parse(op.observation.content[0].text);
  const choice=payload.choices.find(c=>c.choice===normalize(op.providerResult.output).decision.choice);
  assert(choice);return {...e,executedAction:choice.action};
});
let store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/reflection.sqlite'}),session;
const report={status:'running',newNativeActions:0,originalWorkflowWrites:0,scope:'one saved-trial reflection reassessment; not a fresh exploration or promotion'};
try{
  const id='saved-trial-reflection-reassessment';
  if(!await store.load(id))assert((await store.commit(id,null,{...old,reviewId:id,revision:0,
    status:'awaiting_reflection',trialIndex:0,events,pending:null,
    reassessmentSource:{originalReviewId:old.reviewId,priorCandidateHash:hash(old.candidateMemories.player1[0])}})).ok);
  const framePort={async capture(o){return {stateHash:o.stateHash,seat:o.seat,mimeType:'image/png',ref:'original-post-trial-frame'};},
    async read(){return Buffer.from(priorReflection.observation.content[1].data,'base64');}};
  const roomPort={async observe(branchId,seat){assert.equal(branchId,branch.branchId);assert.equal(seat,'player1');
    return {branchId,seat,stateRevision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
      facts:{...after.facts,initialObservedWindow:projectActiveSandboxActionWindowV1(raw,seat),
        actionWindow:projectActiveSandboxActionWindowV1(aggregate.envelope.state,seat)},
      choices:after.availableChoices,uncoveredDomains:after.uncoveredDomains};},
    async apply(){throw new Error('READ_ONLY_REASSESSMENT_NO_ACTION');}};
  const sandbox=createActiveSandboxExplorationV1({store,roomPort,framePort});
  const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async(seat)=>{
    assert.equal(seat,'player1');
    session=await createActiveSandboxProviderSessionV1({roomId:branch.branchId,seatKey:seat,
      matchBinding:aggregate.envelope.matchBinding,dataDirectory:out+'/provider',
      credentialIngress:readStarcraftTmgDeepSeekCredentialFromKeychainV1,
      experimentQuotaStopFile:path.resolve('build/r1-battle-matrix-e242-AcuVPu/ds-quota-stop.json')});
    return session;
  }});
  const next=await driver.step(id);assert.equal(next.role,'reflection');
  const state=await sandbox.read(id);report.status='completed';report.candidate=state.candidateMemories.player1.at(-1);
  report.operationId=next.operationId;const op=await store.load(next.operationId);
  report.usage=op.providerResult.usageReceipt;
  await fs.writeFile(out+'/new-candidate.json',JSON.stringify(report.candidate,null,2));
  // Public request, including the original frame. No credentials or private CoT.
  await fs.writeFile(out+'/request.json',JSON.stringify({...op.artifact,
    visualInputs:op.artifact.visualInputs.map(i=>({...i,data:'<original real PNG stored separately>'}))},null,2));
  await fs.writeFile(out+'/frame.png',Buffer.from(priorReflection.observation.content[1].data,'base64'));
  await fs.writeFile(out+'/response.json',JSON.stringify(op.providerResult,null,2));
}catch(error){report.status='failed';report.error=error.stack;}
finally{await session?.close();store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));process.exitCode=report.status==='completed'?0:1;}
