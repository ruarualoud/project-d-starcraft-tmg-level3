import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {canonicalFinishActivation,canonicalReactionPass} from './poland-only-action.mjs';

const folder=new URL('equipped-match/payment-proofs/',directory);
const key=/^[a-f0-9]{64}$/;
const files=new Map();
function readFile(name){
  const url=new URL(name,folder),stat=fs.statSync(url,{throwIfNoEntry:false});
  if(!stat)return null;
  const stamp=[stat.ino,stat.size,stat.mtimeMs].join('.');
  if(files.get(name)?.stamp!==stamp)files.set(name,{stamp,body:JSON.parse(fs.readFileSync(url))});
  return files.get(name).body;
}
export function checkPaymentCase(proof,manifest,origin,observed=origin.journalHash){
  assert.equal(manifest.binding,origin.matchBindingHash);assert.equal(manifest.state,origin.preStateHash);
  assert.equal(manifest.journal,origin.previousJournalHash);assert.equal(manifest.observed,observed);
  for(const field of ['binding','revision','side','state','journal','observed','unit','definition','ability'])assert.equal(proof[field],manifest[field]);
  const option=manifest.options.find(o=>o.action===proof.action);assert(option);
  assert.deepEqual(proof.payment,option.payment);
  const [first]=proof.receipts;
  assert.equal(first.proposalHash,proof.action);assert.equal(hash(first.action),proof.ruleAction);
  assert.equal(first.action.actionType,'resolve_characteristic_status_ability');
  assert.equal(first.action.abilityName,proof.ability);assert.equal(first.action.pieceId,proof.unit);
  assert.equal(first.applyingSeatKey,origin.applyingSeatKey);assert.deepEqual(first.proposal.parameters.paymentCardInstanceIds,option.payment);
  let journal=manifest.journal,state=manifest.state;
  for(const receipt of proof.receipts){
    assert.equal(receipt.previousJournalHash,journal);assert.equal(receipt.preStateHash,state);
    assert.equal(receipt.matchBindingHash,manifest.binding);assert.equal(receipt.proposalHash,hash(receipt.proposal));
    const {refereeSignature,journalHash,audit,...content}=receipt;
    assert.equal(refereeSignature.contentHash,hash(content));assert.equal(journalHash,hash({receipt:content,refereeSignature}));
    journal=journalHash;state=receipt.postStateHash;
  }
  if(proof.exact){
    assert.equal(proof.open,null);assert.equal(proof.forced.length,proof.receipts.length-1);
    assert(proof.receipts.every(r=>!r.chanceReveal&&!r.action.chance&&!r.manualAdjudication));
    for(const [i,only] of proof.forced.entries()){
      const r=proof.receipts[i+1];
      assert.equal(only.state,r.preStateHash);assert.equal(only.side,r.applyingSeatKey);assert.equal(only.legalSpace,r.legalSpaceHash);
      assert.equal(only.binding,manifest.binding);assert.equal(only.proposal,r.proposalHash);assert.equal(only.action,r.action.actionType);
      assert.equal(only.otherSeatActions,0);assert.equal(only.finiteActions+only.parameterDomains,1);
      if(only.parameterDomains){
        assert.equal(only.domain,r.proposal.domainId);
        assert(only.nativeSingleton==='official_finish_activation_v1'&&canonicalFinishActivation(r)||
          only.nativeSingleton==='official_reaction_pass_v1'&&canonicalReactionPass(r));
      }else assert.equal(r.proposal.kind,'finite');
    }
    const last=proof.receipts.at(-1).events.find(e=>e.type==='mission_end_game_checked');
    assert(last?.terminal&&last.winnerSideKey===proof.winner);
    assert(['player1','player2','draw'].includes(proof.winner));
    const score=proof.receipts.flatMap(r=>r.events).findLast(e=>e.type==='mission_victory_points_scored');
    assert.deepEqual(score?.resultingScores,proof.scores);
  }else{
    assert(proof.open);assert.equal(proof.winner,null);
  }
  return {action:proof.action,ruleAction:proof.ruleAction,payment:proof.payment,exact:proof.exact,
    first:first.journalHash,final:journal,steps:proof.receipts.length,winner:proof.winner,scores:proof.scores,
    forced:proof.forced.length,open:proof.open};
}
let cached;
export function paymentEvidence(origin,observed=origin?.journalHash){
  if(!origin||origin.preStateRevision!==290)return null;
  if(cached&&cached.origin===origin.journalHash&&cached.observed===observed&&cached.until>Date.now())return cached.value;
  const manifest=readFile('manifest.public.json');
  if(!manifest||origin.previousJournalHash!==manifest.journal||origin.preStateHash!==manifest.state||
    observed!==manifest.observed||origin.matchBindingHash!==manifest.binding)return null;
  const cases=[];
  for(const name of fs.readdirSync(folder)){
    const action=name.slice(0,64);
    if(!key.test(action)||name!==action+'.public.json')continue;
    const proof=readFile(name);assert.equal(action,proof.action);
    cases.push(checkPaymentCase(proof,manifest,origin,observed));
  }
  cases.sort((a,b)=>Number(b.exact)-Number(a.exact)||a.payment.length-b.payment.length||a.action.localeCompare(b.action));
  const value={ability:manifest.ability,unit:manifest.unit,total:manifest.options.length,cases};
  cached={origin:origin.journalHash,observed,value,until:Date.now()+15000};return value;
}
export function paymentReceipt(action,origin,observed=origin?.journalHash){
  if(!key.test(action)||!paymentEvidence(origin,observed)?.cases.some(c=>c.action===action))return null;
  const proof=readFile(action+'.public.json');
  checkPaymentCase(proof,readFile('manifest.public.json'),origin,observed);return proof;
}
