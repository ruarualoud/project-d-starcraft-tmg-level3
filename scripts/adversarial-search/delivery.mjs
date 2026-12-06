import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHost} from './adapter.mjs';
import {write,read,hash,directory} from './native-context.mjs';

const h=createHost(),c=h.native;
const strong=process.argv.includes('--strong'),output=strong?'strong-delivery':'delivery';
if(fs.existsSync(new URL(output+'-replay.public.json',directory))){
  assert.equal(read(output+'.json').version,h.version);assert.ok(read(output+'-replay.public.json').replayAccepted);
  console.log('Using saved',output);process.exit(0);
}
let envelope=c.engine.createEnvelope({gameId:'starcraft-tmg',roomId:c.matchBinding.roomId,matchBinding:c.matchBinding,
  state:h.decode(h.openings()[0].state),stateRevision:h.decode(h.openings()[0].state).gameClock.transition});
const initialEnvelope=envelope,journal=[],trace=[];
const seats=Object.fromEntries(['player1','player2'].map(side=>[side,c.engine.issueSeatAuthority({
  roomId:envelope.roomId,matchBindingHash:envelope.matchBindingHash,seatKey:side,
  grantId:'search-engineering-'+side,roleMode:'player',principalType:'human',capabilities:['read_legal_space','preview','confirm','apply']})]));
const leases=Object.fromEntries(Object.entries(seats).map(([side,seatAuthority])=>[side,c.engine.issueControlLease({
  seatAuthority,sessionId:'search-isolated-engineering',leaseId:'search-lease-'+side,leaseFence:1})]));
for(let i=0;i<8&&h.terminal(h.encode(envelope.state))===null;i++){
  const state=h.encode(envelope.state),side=h.owner(state),seatAuthority=seats[side],m=h.entries(state);
  const entry=strong?(m.entries.find(e=>e.label.includes('shield-overcharge'))
    ||m.entries.filter(e=>e.action.actionType==='choose_ranged_tough_armour')
      .sort((a,b)=>b.parameters.convertedFailedArmourDieIndices.length-a.parameters.convertedFailedArmourDieIndices.length)[0]
    ||m.entries[0]):(m.entries.find(e=>e.action.actionType==='pass_reaction_family_window')||m.entries[0]);
  assert.ok(entry);
  const space=c.engine.legalSpace(envelope,{seatAuthority});
  let proposal;
  if(entry.domain){
    const domain=space.parameterDomains.find(d=>d.domainId===entry.domain.domainId);assert.ok(domain);
    proposal={kind:'parameterized',domainId:domain.domainId,parameters:entry.parameters};
  }else{
    const finite=space.finiteActions.find(row=>hash(row.action)===hash(entry.action));assert.ok(finite);
    proposal={kind:'finite',actionKey:finite.actionKey};
  }
  const preview=c.engine.preview({envelope,seatAuthority,proposal,expectedStateHash:envelope.stateHash,
    expectedStateRevision:envelope.stateRevision,expectedMatchBindingHash:envelope.matchBindingHash,expectedLegalSpaceHash:space.legalSpaceHash});
  assert.equal(preview.ok,true,JSON.stringify(preview));
  const confirmation=c.engine.confirmPreview({envelope,seatAuthority,preview:preview.preview});
  assert.equal(confirmation.ok,true);
  const accepted=c.engine.apply({envelope,seatAuthority,controlLease:leases[side],preview:preview.preview,
    confirmation:confirmation.confirmation,expectedStateRevision:envelope.stateRevision,idempotencyKey:'isolated-delivery-'+i});
  assert.equal(accepted.ok,true,JSON.stringify(accepted));
  // Observe rolls only AFTER actual Apply. No future outcome is taken from Preview or selected by search.
  const rolls=accepted.receipt.chanceReveal?.reveals.map(r=>r.outcome)||[];
  const branch=h.apply(state,entry.id,rolls.length?'dice:'+rolls.join(','):'deterministic');
  assert.equal(hash(h.decode(branch.state)),accepted.envelope.stateHash,'Native branch / Authority poststate mismatch');
  assert.equal(hash(branch.event),accepted.receipt.eventsHash);
  trace.push({sequence:['createEnvelope','legalSpace','preview','engineering_confirmation','apply'],side,action:entry.id,
    label:entry.label,previewHash:preview.preview.previewSeal.contentHash,receiptHash:accepted.receipt.journalHash,
    postStateHash:accepted.envelope.stateHash,nextOwner:h.terminal(branch.state)===null?h.owner(branch.state):null,
    outcome:rolls.length?'dice:'+rolls.join(','):'deterministic',branchMatched:true});
  journal.push(accepted.receipt);envelope=accepted.envelope;
  write(output+'.json',{version:h.version,mode:strong?'strongest_response':'decline_response',initialEnvelope,journal,trace,finalEnvelope:envelope,confirmation:'scripted isolated engineering; no claim of UI human click',modelCalls:0});
}
const replay=c.engine.replay({initialEnvelope,journal});assert.equal(replay.ok,true,JSON.stringify(replay));
write(output+'-replay.public.json',{acceptedSteps:journal.length,finalStateHash:envelope.stateHash,replayAccepted:true,
    localGoalValue:h.terminal(h.encode(envelope.state)),trainingTruth:false,modelCalls:0});
console.log(output,'Authority delivery accepted and branch matched:',journal.length);
