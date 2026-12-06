import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {restorePhotonRevisionRoom} from './poland-equipped-room.mjs';
import {nearbyPosition} from './poland-nearby-positions.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {isPlayerAction,keepActionSpec,nearbyBudgetFile,persistedActionLabels,readNearbyBudget} from './poland-revised-action-inputs.mjs';
import {advanceRevisedReplyThrough} from './poland-revised-opening-replies.mjs';
import {openingReplySpec,photonContinuationStatus,photonFolder,photonRevisionAnchor,photonRevisionReceipt,photonRevisionScene} from './poland-photon-source-evidence.mjs';

const folder=new URL('paired-continuations/',photonFolder);
const writer=new URL('opening-replies-writer.sqlite',folder);
export function nextRevisedNearbyTarget(){
  if(!fs.existsSync(folder)||!availablePolandWriter(writer))return null;
  const eligible=[];
  for(const label of persistedActionLabels().filter(isPlayerAction)){
    const spec=openingReplySpec(label),p=spec.proposal.parameters;
    if(!p?.coordinate&&(!p?.path?.length||!Array.isArray(p.placements)))continue;
    const head=photonContinuationStatus(label);if(!head)continue;
    if(!availablePolandWriter(new URL(label+'/nearby-writer.sqlite',folder)))continue;
    eligible.push({label,count:readNearbyBudget(spec).attempts.length});
  }
  return eligible.sort((a,b)=>a.count-b.count||a.label.localeCompare(b.label))[0]??null;
}

export async function searchNearbyRevised(label,budget,wait){
  assert(Number.isSafeInteger(budget)&&budget>0);
  const spec=openingReplySpec(label);
  assert(isPlayerAction(label));
  const first=photonRevisionReceipt(spec.at+1,label);assert(first,'Missing signed player action');
  assert.equal(first.proposalHash,spec.action);assert.equal(first.previousJournalHash,spec.parent);
  assert.deepEqual(first.proposal,spec.proposal);
  const guard=new DatabaseSync(fileURLToPath(new URL(label+'/nearby-writer.sqlite',folder)));
  try{
    try{guard.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return;throw e;}
    const room=restorePhotonRevisionRoom();
    const scene=photonRevisionScene('q'+(spec.sourceLabel??'')+spec.at),env=photonRevisionAnchor(room,scene);
    assert.equal(env.journalHeadHash,spec.parent);assert.equal(env.stateHash,spec.state);assert.equal(env.matchBindingHash,spec.binding);
    const study=studyFor(env,{},room),d=study.menu(env),record=readNearbyBudget(spec);
    assert.equal(d.side,spec.side);assert.equal(d.space.legalSpaceHash,spec.legalSpace);
    let cold;
    for(let i=0;i<budget;i++){
      const index=record.attempts.length+1,proposal=nearbyPosition(spec.proposal,index);
      assert(proposal,'The player action has no position to vary');
      assert.equal(proposal.domainId,spec.proposal.domainId);
      assert.deepEqual(proposal.parameters.paymentCardInstanceIds,spec.proposal.parameters.paymentCardInstanceIds);
      const action=hash(proposal),trial=study.engine.preview({envelope:env,seatAuthority:study.auth[d.side],proposal});
      const attempt={index,action,parameters:proposal.parameters};
      if(!trial.ok){
        const reason=trial.error?.code??trial.reason;
        assert(['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(reason),JSON.stringify(trial));
        attempt.rejection={reason,detail:trial.error?.message??trial.message??null};
      }else{
        const core=trial.preview.core;assert.equal(core.proposalHash,action);
        assert.equal(core.action.actionType,first.action.actionType);assert.equal(core.action.pieceId,first.action.pieceId);
        assert.equal(core.action.abilityName,first.action.abilityName);
        const fork=keepActionSpec({...spec,label:'r'+hash([spec.binding,spec.parent,action])+'x',action,
          ability:core.action.abilityName??null,ruleAction:hash(core.action),proposal:core.proposal,chancePending:!!core.result.chancePending,
          after:core.result.chancePending?null:core.result.postStateHash??null});
        cold??=restorePhotonRevisionRoom(false);
        while(!advanceRevisedReplyThrough(room,cold,fork,spec.at+1)){
          if(!wait)return;
          await new Promise(ok=>setTimeout(ok,3000));
        }
        const r=photonRevisionReceipt(spec.at+1,fork.label);
        assert.equal(r.previousJournalHash,spec.parent);assert.equal(r.preStateHash,spec.state);
        assert.equal(r.legalSpaceHash,spec.legalSpace);assert.equal(r.proposalHash,action);assert.deepEqual(r.proposal,proposal);
        attempt.label=fork.label;attempt.receipt=r.journalHash;
      }
      record.attempts.push(attempt);writeJson(nearbyBudgetFile(label),record,{flush:true});
      console.log('nearby',spec.parent.slice(0,12),index,attempt.receipt??attempt.rejection.reason);
    }
  }finally{guard.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [label,amount]=process.argv.slice(2);
  await searchNearbyRevised(label,Number(amount??1),process.argv.includes('--wait-for-writer'));
}
