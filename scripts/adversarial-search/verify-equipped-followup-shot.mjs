import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';

const folder=new URL('equipped-match/',directory);
const read=name=>JSON.parse(fs.readFileSync(new URL(name,folder)));
const env=read('verified/140.json'),original=read('steps/140.json').receipt;
assert.equal(hash(env.state),original.postStateHash);
assert.equal(env.journalHeadHash,original.journalHash);
const pending=env.state.pendingCurrentProductRangedSequence;
assert.equal(pending.pieceId,'jim_raynor-9');
assert.equal(pending.ordinaryModelIdsUsed.length,0);
assert.equal(pending.sidearmProfileKeysUsed.length,1);

const {room}=restoreEquippedPolandRoom({reuse:false});
const study=studyFor(env,{},room),decision=study.menu(env);
assert.equal(decision.side,pending.sideKey);
const domain=decision.space.parameterDomains.find(row=>row.weaponName==='C-14 Rifle'&&row.pieceId===pending.pieceId);
const finish=decision.space.finiteActions.find(row=>row.action.actionType==='finish_ranged_attack_sequence');
assert(domain&&finish);
function preview(proposal) {
  return study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal,
    expectedLegalSpaceHash:decision.space.legalSpaceHash,expectedStateHash:env.stateHash,
    expectedMatchBindingHash:env.matchBindingHash,expectedStateRevision:env.stateRevision});
}
const shot=targetUnitId=>({kind:'parameterized',domainId:domain.domainId,parameters:{targetUnitId}});
const proposal=shot('immortal-3');
assert.equal(preview(shot('jim_raynor-9')).ok,false);
assert.equal(preview({kind:'finite',actionKey:finish.actionKey}).ok,true);
const committed=study.commit(env,decision,proposal,'poland-followup-shot-check');
const receipt=committed.receipt;
assert.equal(receipt.action.actionType,'declare_ranged_attack_before_target_reaction');
assert(committed.envelope.state.pendingOfficialReactionWindow);
const again=study.engine.replay({initialEnvelope:env,journal:[receipt]});
assert(again.ok,again.message);
assert.equal(again.envelope.stateHash,receipt.postStateHash);
assert.equal(again.envelope.journalHeadHash,receipt.journalHash);
assert.equal(hash(env.state),env.stateHash);
const report={binding:env.matchBindingHash,revision:env.stateRevision,source:env.stateHash,
  prior:env.journalHeadHash,attacker:domain.pieceId,weapon:domain.weaponName,target:proposal.parameters.targetUnitId,
  sidearmAlreadyUsed:pending.sidearmProfileKeysUsed,alternate:finish.action.actionType,friendlyTargetRejected:true,
  executed:receipt.action.actionType,events:receipt.events.map(e=>e.type),journal:receipt.journalHash,
  verifiedPostState:again.envelope.stateHash,trainingTruth:false};
writeJson(new URL('followup-shot-140.public.json',folder),report);
console.log(report);
