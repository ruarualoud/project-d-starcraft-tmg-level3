import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {photonRevisionRoom} from './poland-equipped-room.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {photonFolder,photonRevisionAnchor,photonRevisionScene,photonRevisionReceipt,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';

const source=verifiedPhotonLine();
const old=JSON.parse(fs.readFileSync(new URL('equipped-match/opening-menu-scans/raven-entry-comparison.public.json',directory)));
assert.equal(old.binding,source.sourceBinding);
const {room}=photonRevisionRoom(false);
const before=photonRevisionAnchor(room,photonRevisionScene('q2'));
const position=id=>photonRevisionAnchor(room,photonRevisionScene(id));
function applyReceipt(start,r){
  assert.equal(r.previousJournalHash,start.journalHeadHash);assert.equal(r.preStateHash,start.stateHash);
  const out=room.engine.replay({initialEnvelope:start,journal:[r]});
  assert(out.ok,JSON.stringify(out.error));assert.equal(out.appliedCount,1);
  assert.equal(out.envelope.stateHash,r.postStateHash);assert.equal(out.envelope.journalHeadHash,r.journalHash);
  return out.envelope;
}
function legal(env){
  const study=studyFor(env,{},room),decision=study.menu(env);
  const plan=endingMenu(study,env,decision);
  assert(plan.menu.covered);assert.equal(hash(plan.menu),plan.signature);
  return {study,decision,plan};
}
function menuSummary(plan){
  return {journal:plan.menu.journal,binding:plan.menu.binding,seat:plan.menu.side,legalSpace:plan.menu.legalSpace,
    otherLegalSpace:plan.menu.otherLegalSpace,complete:plan.menu.covered,finite:plan.menu.finite.length,
    domains:plan.menu.domains.map(d=>({kind:d.kind,ability:d.ability??null})),concrete:plan.proposals?.length??null};
}
const placementMenu=legal(before),placements=[];
for(const [i,label] of [null,'ownentry'].entries()){
  const receipt=photonRevisionReceipt(3,label),next=applyReceipt(before,receipt),saved=position(label?'qownentry3':'q3');
  assert.equal(next.stateHash,saved.stateHash);assert.equal(receipt.action.actionType,'deploy');assert.equal(receipt.action.pieceId,'raven-8');
  const oldPlacement=old.deployments[i];assert.deepEqual(receipt.proposal.parameters,oldPlacement.geometry);
  const preview=placementMenu.study.engine.preview({envelope:before,seatAuthority:placementMenu.study.auth.player1,proposal:receipt.proposal});
  assert(preview.ok);assert.deepEqual(preview.preview.core.action,receipt.action);
  const roster=next.state.pieces.find(p=>p.id==='raven-8'),q=receipt.proposal.parameters.path.at(-1),m=roster.models.find(m=>m.id===receipt.proposal.parameters.leadingModelId);
  assert.deepEqual([m.xInches*1000,m.yInches*1000],[q.xMilliInches,q.yMilliInches]);
  const {plan}=legal(next),window=next.state.pendingOfficialReactionWindow;
  const nextStep=photonRevisionReceipt(4,label);
  let forcedNoDice=false;
  if(plan.proposals?.length===1&&nextStep){
    assert.deepEqual(plan.proposals[0].proposal,nextStep.proposal);
    applyReceipt(next,nextStep);
    forcedNoDice=!nextStep.chanceReveal&&!nextStep.action.chance;
  }
  const nextMenu=menuSummary(plan);
  placements.push({label:label??'neutral',scene:label?'qownentry3':'q3',journal:receipt.journalHash,
    sourceReceipt:oldPlacement.receipt,state:next.stateHash,action:receipt.proposalHash,input:receipt.proposal.parameters,
    models:roster.models.map(m=>({id:m.id,x:m.xInches,y:m.yInches,hp:m.remainingWounds})),
    trigger:window?.triggerKind??null,nextMenu,forcedNoDice});
}
assert.equal(placements[0].trigger,'reserve_entered_non_entry');assert(placements[0].forcedNoDice);
assert.equal(placements[1].trigger,null);assert(!placements[1].forcedNoDice);
const at=position('q4'),{study,decision,plan}=legal(at);
assert.equal(plan.proposals.length,2);
assert.equal(decision.side,'player2');
writeJson(new URL('reaction-menu.public.json',photonFolder),{menu:plan.menu,signature:plan.signature,spaces:plan.spaces,trainingTruth:false},{flush:true});
const candidates=[];
for(const label of ['pass','overcharge']){
  const r=photonRevisionReceipt(5,label),next=applyReceipt(at,r);
  const v=study.engine.preview({envelope:at,seatAuthority:study.auth.player2,proposal:r.proposal});
  assert(v.ok);assert.deepEqual(v.preview.core.action,r.action);
  const hit=next.state.pendingOfficialAutomaticHits?.automaticHits??null;
  const spent=r.events.filter(e=>e.type==='reaction_source_card_exhausted').map(e=>e.cardInstanceId);
  if(label==='pass'){assert(!hit);assert.equal(spent.length,0);}
  else{assert.deepEqual(hit,{hits:3,damagePerHit:1,targetUnitIds:['raven-8']});assert.deepEqual(spent,['player2-tactical-5']);}
  candidates.push({label,journal:r.journalHash,state:r.postStateHash,action:r.proposalHash,spent,hits:hit,scene:'q'+label+'5'});
}
assert.deepEqual(plan.proposals.map(p=>hash(p.proposal)).sort(),candidates.map(c=>c.action).sort());
const ability=photonRevisionReceipt(5,'overcharge'),extra={...ability.proposal,parameters:{...ability.proposal.parameters,followupTargetUnitId:'raven-8'}};
const variant=study.engine.preview({envelope:at,seatAuthority:study.auth.player2,proposal:extra});
const parameterCheck={printedTarget:plan.menu.domains.find(d=>d.kind==='resolve_reaction_family_ability').schema.followupTargetUnitId,
  testedTarget:extra.parameters.followupTargetUnitId,accepted:variant.ok,reason:variant.ok?null:(variant.error?.code??variant.reason),
  differentAction:variant.ok?hash(variant.preview.core.action)!==hash(ability.action):null};
assert.equal(parameterCheck.accepted,false);
const result={version:source.candidateVersion,binding:source.binding,sourceBinding:source.sourceBinding,
  before:before.journalHeadHash,state:before.stateHash,deployMenu:menuSummary(placementMenu.plan),placements,
  reaction:{...menuSummary(plan),candidates,parameterCheck},optimalPlayProved:false,trainingTruth:false};
writeJson(new URL('opening-comparison.public.json',photonFolder),result,{flush:true});
console.log(JSON.stringify({points:placements.map(p=>[p.models,p.nextMenu.domains.length,p.forcedNoDice]),parameterCheck}));
