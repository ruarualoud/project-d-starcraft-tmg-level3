import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,paymentReference} from './poland-equipped-history.mjs';
import {certifyOnlyAction} from './poland-only-action.mjs';

// Start with one declared payment. Count a win only if every subsequent move
// is proved compulsory for both players and no new dice can intervene.
const budget=Number(process.argv[2]??3);
assert(Number.isSafeInteger(budget)&&budget>0);
const dir=fileURLToPath(new URL('equipped-match/payment-proofs/',directory));
const save=(name,body)=>atomicWrite(path.join(dir,name),JSON.stringify(body));
const load=name=>JSON.parse(fs.readFileSync(path.join(dir,name)));
const {room}=restoreEquippedPolandRoom();
const revision=290,env=createEquippedReplayReader(room).at(revision),reference=paymentReference(),observed=reference.witness;
assert.equal(env.stateHash,observed.preStateHash);assert.equal(env.journalHeadHash,observed.previousJournalHash);
const first=room.menu(env),domain=first.space.parameterDomains.find(d=>d.abilityName==='Path of Shadows');
const gateway=first.space.parameterDomains.find(d=>d.abilityName==='Quick Strikes')?.sourceInstanceId;
assert(domain&&gateway&&first.side==='player2'&&env.state.round===5);
const declared=domain.parameterSchema.paymentCardInstanceIds.enum;
assert(declared.every(p=>Array.isArray(p)&&p.length));
const options=declared.map(payment=>{
  const proposal={kind:'parameterized',domainId:domain.domainId,parameters:{activeUnitId:domain.pieceId,paymentCardInstanceIds:payment}};
  return {payment,proposal,action:hash(proposal)};
});
assert.equal(new Set(options.map(o=>o.action)).size,options.length);
const asc=(a,b)=>a.payment.length-b.payment.length||a.action.localeCompare(b.action);
const ordered=[...options].sort(asc),priority=[
  ordered.find(o=>o.payment.length===1&&o.payment.includes(gateway)),
  ordered.at(-1),ordered.find(o=>!o.payment.includes(gateway)),...ordered];
const header={revision,binding:env.matchBindingHash,state:env.stateHash,journal:env.journalHeadHash,observed:reference.observed,
  side:first.side,ability:domain.abilityName,definition:domain.definitionId,unit:domain.pieceId,gateway};
const manifest={...header,options:options.map(({action,payment})=>({action,payment})),trainingTruth:false};
if(fs.existsSync(path.join(dir,'manifest.public.json')))assert.deepEqual(load('manifest.public.json'),manifest);
else await save('manifest.public.json',manifest);
const cold=studyFor(env,{reuse:false});
const continuation=(d)=>{
  const {finiteActions,parameterDomains}=d.space;
  if(finiteActions.length+parameterDomains.length!==1)return null;
  if(finiteActions.length)return {kind:'finite',actionKey:finiteActions[0].actionKey};
  const domain=parameterDomains[0];
  return ['finish_activation','pass_reaction_family_window'].includes(domain.actionType)
    ?{kind:'parameterized',domainId:domain.domainId,parameters:{}}:null;
};
async function verify(option){
  const receipts=[],forced=[];
  let current=env,open=null;
  while(!current.state.gameOver){
    const d=receipts.length?room.menu(current):first;
    const proposal=receipts.length?continuation(d):option.proposal;
    if(!proposal||receipts.length>=16){
      open={journal:current.journalHeadHash,state:current.stateHash,side:d.side,
        finite:d.space.finiteActions.map(a=>a.action.actionType),
        domains:d.space.parameterDomains.map(a=>({kind:a.actionType,unit:a.pieceId,ability:a.abilityName}))};break;
    }
    const {receipt}=room.commit(current,d,proposal,'payment-proof-'+hash([current.journalHeadHash,proposal]));
    if(receipts.length){
      const proof=certifyOnlyAction(room,current,d,receipt);
      if(!proof||receipt.action.chance){
        open={journal:current.journalHeadHash,state:current.stateHash,side:d.side,
          uncertified:receipt.action.actionType,parameterKind:d.space.parameterDomains[0]?.parameterKind};break;
      }
      forced.push(proof);
    }
    assert.equal(receipt.matchBindingHash,header.binding);assert.equal(receipt.preStateHash,current.stateHash);
    assert.equal(receipt.previousJournalHash,current.journalHeadHash);assert.equal(receipt.proposalHash,hash(proposal));
    const checked=cold.engine.replay({initialEnvelope:current,journal:[receipt]});
    assert(checked.ok,JSON.stringify(checked.error));assert.equal(checked.envelope.stateHash,receipt.postStateHash);
    assert.equal(checked.envelope.journalHeadHash,receipt.journalHash);
    if(!receipts.length){
      assert.equal(receipt.proposalHash,option.action);assert.equal(receipt.action.abilityName,domain.abilityName);
      assert.deepEqual(receipt.proposal.parameters.paymentCardInstanceIds,option.payment);
      const paid=receipt.events.find(e=>e.type==='ability_resource_paid');assert(paid);
      assert.deepEqual([...paid.exhaustedCardInstanceIds].sort(),[...option.payment].sort());
    }
    receipts.push(receipt);current=checked.envelope;
    console.log(option.payment.length,receipt.postStateRevision,receipt.action.actionType);
    if(receipt.chanceReveal){open={journal:receipt.previousJournalHash,random:receipt.journalHash};break;}
  }
  const exact=!open&&current.state.gameOver===true;
  if(exact){assert.equal(forced.length,receipts.length-1);assert(['player1','player2','draw'].includes(current.state.winner));}
  const result={...header,action:option.action,ruleAction:hash(receipts[0].action),payment:option.payment,receipts,forced,open,
    exact,winner:exact?current.state.winner:null,scores:exact?current.state.scores:null,trainingTruth:false};
  await save(option.action+'.public.json',result);
  console.log('Payment result',option.payment,exact?result.winner:'open',forced.length,open?.domains?.length??'');
}
let newCases=0;
for(const option of new Set(priority.filter(Boolean))){
  if(fs.existsSync(path.join(dir,option.action+'.public.json'))){
    const prior=load(option.action+'.public.json');assert.equal(prior.journal,header.journal);assert.equal(prior.action,option.action);continue;
  }
  await verify(option);
  if(++newCases>=budget)break;
}
