import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {select} from './poland-policy.mjs';
import {frame} from './poland-runtime.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const revision=Number(process.argv[2]);
assert(Number.isSafeInteger(revision)&&revision>0);
const {room}=restoreEquippedPolandRoom();
const origin=createEquippedReplayReader(room).at(revision),cold=studyFor(origin,{reuse:false});
const observed=verifiedEquippedStep(revision+1).receipt;
const decision=room.menu(origin),packet=endingMenu(room,origin,decision);
assert(packet.menu.covered&&packet.proposals?.length&&packet.menu.domains.length===1&&!packet.menu.finite.length);
assert.equal(packet.menu.domains[0].truth,'official_defender_owned_ranged_casualty_selection');
assert.equal(observed.previousJournalHash,origin.journalHeadHash);
assert.equal(observed.legalSpaceHash,packet.menu.legalSpace);
assert(packet.proposals.some(o=>hash(o.proposal)===observed.proposalHash));
const models=env=>frame(env).pieces.find(p=>p.id===packet.menu.domains[0].piece).models;
const prefix=[];
for(let r=revision;r>0;r--){
  const row=verifiedEquippedStep(r).public;
  if(row.round!==origin.state.round)break;
  prefix.unshift(row);
}
const match=new URL('equipped-match/',directory);
const folder=new URL('casualties-'+revision+'/',match);
fs.mkdirSync(folder,{recursive:true});
const rows=[];
for(const option of packet.proposals){
  const id=hash(option.proposal),trace=[...prefix],receipts=[];
  const file='casualties-'+revision+'/'+id+'.json',target=new URL(file,match);
  const prior=fs.existsSync(target)?JSON.parse(fs.readFileSync(target)):null;
  if(prior)assert.equal(prior.root,origin.journalHeadHash);
  let current=origin,firstModels=null;
  while(!current.state.gameOver){
    assert(current.stateRevision<380);
    const d=receipts.length?room.menu(current):decision;
    const proposal=receipts.length?select(room,current,d,trace):option.proposal;
    const kind=proposal.kind==='finite'?d.space.finiteActions.find(a=>a.actionKey===proposal.actionKey).action.actionType:
      d.space.parameterDomains.find(a=>a.domainId===proposal.domainId).actionType;
    const receipt=prior?prior.receipts[receipts.length]:!receipts.length&&id===observed.proposalHash?observed:
      room.commit(current,d,proposal,'casualty-policy-'+hash([current.journalHeadHash,proposal])).receipt;
    assert.equal(receipt.proposalHash,hash(proposal));assert.equal(receipt.legalSpaceHash,d.space.legalSpaceHash);
    if(!receipts.length&&id===observed.proposalHash)assert.equal(receipt.journalHash,observed.journalHash);
    const replay=cold.engine.replay({initialEnvelope:current,journal:[receipt]});
    assert(replay.ok,JSON.stringify(replay.error));
    assert.equal(replay.envelope.stateHash,receipt.postStateHash);
    assert.equal(replay.envelope.journalHeadHash,receipt.journalHash);
    trace.push({round:current.state.round,side:d.side,type:kind,events:receipt.events});
    receipts.push(receipt);
    current=replay.envelope;
    if(receipts.length===1)firstModels=models(current);
  }
  if(prior)assert.equal(receipts.length,prior.receipts.length);
  else writeJson(target,{root:origin.journalHeadHash,receipts});
  rows.push({...option,action:id,recorded:id===observed.proposalHash,models:firstModels,
    firstState:receipts[0].postStateHash,firstJournal:receipts[0].journalHash,
    steps:receipts.length,terminal:{winner:current.state.winner,scores:current.state.scores,
    round:current.state.round,state:current.stateHash,journal:current.journalHeadHash},
    bestPlay:{player1:['0/1','1/1'],player2:['0/1','1/1']},file});
  console.log(id.slice(0,10),receipts.length,current.state.scores);
}
assert.equal(new Set(rows.map(m=>m.firstState)).size,rows.length);
writeJson(new URL('casualty-choices-'+revision+'.public.json',match),{revision,root:packet.menu,menuHash:packet.signature,
  unit:packet.menu.domains[0].piece,modelsBefore:models(origin),moves:rows,
  policy:'poland-policy/select',observedJournal:observed.journalHash,modelCalls:0,trainingTruth:false});
