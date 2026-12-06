import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {select} from './poland-policy.mjs';

const revision=290;
const {room}=restoreEquippedPolandRoom();
const origin=createEquippedReplayReader(room).at(revision),recorded=verifiedEquippedStep(revision+1).receipt;
assert.equal(origin.stateHash,recorded.preStateHash);
assert.equal(origin.journalHeadHash,recorded.previousJournalHash);
assert.equal(origin.state.round,5);
const cold=studyFor(origin,{reuse:false});
const {side,space}=room.menu(origin);
assert.equal(side,'player2');
const file=fileURLToPath(new URL('equipped-match/ending-abilities.public.json',directory));
const evidence={revision,side,binding:origin.matchBindingHash,state:origin.stateHash,journal:origin.journalHeadHash,
  comparedWith:recorded.journalHash,options:[],lines:[],trainingTruth:false};
const names=['Quick Strikes','Path of Shadows'];
const abilities=space.parameterDomains.filter(d=>d.actionType==='resolve_characteristic_status_ability'&&names.includes(d.abilityName));
for(const d of abilities){
  const schema=d.parameterSchema;
  assert.deepEqual([...schema.required].sort(),['activeUnitId','paymentCardInstanceIds']);
  const payments=schema.paymentCardInstanceIds.enum;
  assert(Array.isArray(payments)&&payments.length&&payments.every(Array.isArray));
  evidence.options.push({unit:d.pieceId,ability:d.abilityName,definition:d.definitionId,domain:d.domainId,payments});
}
assert(names.every(name=>evidence.options.some(o=>o.ability===name)));
const verified=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
if(verified){
  for(const key of ['binding','state','journal','comparedWith','options'])assert.deepEqual(verified[key],evidence[key]);
}
console.log('Restored signed source',origin.stateRevision,'ability options',evidence.options.length);
for(const name of names){
  const option=evidence.options.find(o=>o.ability===name);
  const proposal={kind:'parameterized',domainId:option.domain,parameters:{activeUnitId:option.unit,paymentCardInstanceIds:option.payments[0]}};
  const previous=verified?.lines.find(line=>line.firstAction===hash(proposal));
  let env=origin;
  const receipts=[];
  while(!env.state.gameOver){
    assert(receipts.length<32,'Ending did not reach a decision within this line budget');
    const decision=room.menu(env),pass=decision.space.finiteActions.find(row=>row.action.actionType==='pass');
    const move=!receipts.length?proposal:pass?{kind:'finite',actionKey:pass.actionKey}:select(room,env,decision,receipts);
    const prior=previous?.receipts[receipts.length];
    if(prior)assert.equal(prior.proposalHash,hash(move));
    const receipt=prior??room.commit(env,decision,move,'ending-ability-'+hash([env.journalHeadHash,move])).receipt;
    assert.equal(receipt.matchBindingHash,evidence.binding);assert.equal(receipt.previousJournalHash,env.journalHeadHash);
    assert.equal(receipt.preStateHash,env.stateHash);assert.equal(receipt.proposalHash,hash(move));
    const checked=cold.engine.replay({initialEnvelope:env,journal:[receipt]});
    assert(checked.ok,JSON.stringify(checked.error));assert.equal(checked.envelope.stateHash,receipt.postStateHash);
    assert.equal(checked.envelope.journalHeadHash,receipt.journalHash);
    if(!receipts.length){
      assert.equal(receipt.action.actionType,'resolve_characteristic_status_ability');
      assert.equal(receipt.action.pieceId,option.unit);assert.equal(receipt.action.abilityName,name);
    }
    receipts.push(receipt);env=checked.envelope;
    console.log(name,option.unit,env.stateRevision,receipt.action.actionType);
  }
  if(previous)assert.equal(previous.receipts.length,receipts.length);
  assert(['player1','player2','draw'].includes(env.state.winner));
  const line={unit:option.unit,ability:name,firstAction:hash(proposal),payment:option.payments[0],scores:env.state.scores,
    winner:env.state.winner,final:env.stateHash,finalJournal:env.journalHeadHash,receipts};
  evidence.lines.push(line);
  if(!verified||evidence.lines.length>=verified.lines.length)await atomicWrite(file,JSON.stringify(evidence));
}
console.log(JSON.stringify(evidence.lines.map(({ability,unit,scores,winner,receipts})=>({ability,unit,scores,winner,steps:receipts.length}))));
