import {proposalPointInches} from './poland-nearby-positions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {originalGraph,indexedOriginalPath} from './poland-original-graph-replay.mjs';
import {photonFolder,photonRevisionReceipt,photonRevisionAnchor,photonRevisionScene,photonContinuationStatus,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';
import {photonSourceVersion} from './poland-release-profile.mjs';
import {matchingProposal} from './poland-photon-source-line.mjs';
import {keepRevisedOpening} from './poland-photon-opening-inputs.mjs';
import {revisedPositionReport} from './poland-revised-search-values.mjs';
import {keepActionSpec} from './poland-revised-action-inputs.mjs';

const folder=new URL('source-entry-reactions/',photonFolder);
const file=leaf=>new URL(leaf+'.json',folder);
const read=url=>JSON.parse(fs.readFileSync(url));

export function refusedEntrySource(leaf){
  assert(/^[a-f0-9]{64}$/.test(leaf));
  const graph=originalGraph(),source=indexedOriginalPath(graph.data.root,leaf)?.receipts;
  assert.deepEqual(source?.map(r=>r.action.actionType),['deploy','pass_reaction_family_window','resolve_reaction_family_ability']);
  const [entry,,reaction]=source;
  assert.equal(entry.action.pieceId,'raven-8');assert.equal(reaction.action.abilityName,'Photon Overcharge');
  const ledger=read(new URL('equipped-match/opening-reaction-search/'+entry.journalHash+'.json',directory));
  assert.equal(ledger.root,graph.data.root);assert.equal(ledger.binding,graph.data.binding);
  const failure=ledger.menus.find(m=>m.parent===leaf&&m.hand===6)?.refusal;
  assert(failure?.independentReplay&&failure.failures.some(f=>f.detail==='ARMOUR_ROLL_ACTIVATION_REQUIRED'));
  assert.equal(failure.state,reaction.postStateHash);assert.equal(failure.binding,reaction.matchBindingHash);
  const revision=verifiedPhotonLine();assert.equal(revision.sourceBinding,entry.matchBindingHash);
  assert.equal(revision.steps[1].source,graph.data.root);
  return source;
}

function recordedInput(room,env,r){
  const study=studyFor(env,{},room),decision=study.menu(env),proposal=matchingProposal(decision,r);
  const preview=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
  assert(preview.ok,JSON.stringify(preview.error));const core=preview.preview.core;
  assert.equal(core.action.actionType,r.action.actionType);assert.equal(core.action.abilityName,r.action.abilityName);
  assert.deepEqual(core.proposal.parameters,r.proposal.parameters);assert(!core.result.chancePending);
  return {decision,core};
}
export function revisedEntryOpening(room,source){
  const env=photonRevisionAnchor(room,photonRevisionScene('q2'));
  const {decision,core}=recordedInput(room,env,source[0]);return keepRevisedOpening(env,decision,core);
}
function matchedStep(source,receipt){
  assert(receipt);assert.equal(receipt.postStateRevision,source.postStateRevision);
  assert.equal(receipt.applyingSeatKey,source.applyingSeatKey);assert.equal(receipt.action.actionType,source.action.actionType);
  assert.equal(receipt.action.pieceId,source.action.pieceId);assert.equal(receipt.action.abilityName,source.action.abilityName);
  assert.deepEqual(receipt.proposal.parameters,source.proposal.parameters);
}
export function revisedEntryReply(room,source,opening){
  for(const hand of [3,4])matchedStep(source[hand-3],photonRevisionReceipt(hand,opening));
  const env=photonRevisionAnchor(room,photonRevisionScene('q'+(opening??'')+'4'));
  const {decision,core}=recordedInput(room,env,source[2]),action=core.proposalHash;
  const label='r'+hash([env.matchBindingHash,env.journalHeadHash,action])+'x';
  return keepActionSpec({label,sourceLabel:opening,at:4,parent:env.journalHeadHash,state:env.stateHash,binding:env.matchBindingHash,
    opening:photonRevisionReceipt(3,opening).journalHash,side:decision.side,kind:core.action.actionType,unit:core.action.pieceId??null,
    legalSpace:decision.space.legalSpaceHash,action,ruleAction:hash(core.action),proposal:core.proposal,
    chancePending:false,after:core.result.postStateHash??null,trainingTruth:false});
}

function settlement(source,label){
  const corrected=[3,4,5,6,7,8].map(hand=>photonRevisionReceipt(hand,label));
  for(let i=0;i<3;i++)matchedStep(source[i],corrected[i]);
  const payment=r=>r.events.filter(e=>e.type==='reaction_source_card_exhausted').map(e=>e.cardInstanceId);
  assert.deepEqual(payment(corrected[2]),payment(source[2]));assert.deepEqual(payment(source[2]),['player2-tactical-5']);
  assert.deepEqual(corrected.slice(3).map(r=>r.action.actionType),['prepare_automatic_hits_armour_pool','roll_automatic_hits_armour_pool','resolve_automatic_hits_evade_pool']);
  const roll=corrected[4],end=corrected[5],damage=end.events.find(e=>e.type==='automatic_hits_damage'&&e.targetId===source[0].action.pieceId);
  assert(damage&&end.events.some(e=>e.type==='automatic_hits_complete'));
  const dice=roll.chanceReveal.reveals.map(v=>v.outcome);
  assert.equal(roll.chanceReveal.spec.faces,6);assert.equal(roll.chanceReveal.spec.count,3);
  assert.equal(dice.length,3);assert.deepEqual(dice,damage.stages.armourRolls);
  const scene='q'+(label??'');
  return {version:photonSourceVersion,sourceBinding:source[2].matchBindingHash,sourceJournal:source[2].journalHash,
    binding:end.matchBindingHash,openingScene:scene+'3',reactionScene:scene+'5',scene:scene+'8',journal:end.journalHash,
    dice,damage:damage.stages.totalDamage,weight:1,total:216,trainingTruth:false};
}
export function publishEntrySettlement(source,label){
  const result=settlement(source,label);fs.mkdirSync(folder,{recursive:true});
  writeJson(file(result.sourceJournal),{label,...result},{flush:true});return result;
}
function revisedLabel(result){
  return result.sourceJournal===verifiedPhotonLine().sourceReaction?null:read(file(result.sourceJournal)).label;
}
export function entryReplyIdentity(r){
  const spent=r.events.filter(e=>e.type==='reaction_source_card_exhausted').map(e=>e.cardInstanceId);
  return hash([r.applyingSeatKey,r.action.actionType,r.action.pieceId??null,r.action.abilityName??null,r.proposal.parameters??null,spent]);
}
export function revisedEntryOpponentMenu(result){
  const label=revisedLabel(result),reaction=photonRevisionReceipt(5,label),parent=photonRevisionReceipt(4,label);
  assert.equal(reaction.previousJournalHash,parent.journalHash);
  const value=revisedPositionReport(parent.journalHash,result.binding);
  if(!value?.verified)return null;
  const p=value.position;assert.equal(p.state,parent.postStateHash);assert.equal(p.side,'player2');
  const actions=p.actions.map(move=>{
    const s=photonRevisionScene(move.scene);assert.equal(s.revision,5);
    const r=photonRevisionReceipt(5,s.label);
    assert.equal(r.matchBindingHash,result.binding);assert.equal(r.previousJournalHash,parent.journalHash);
    assert.equal(r.journalHash,move.receipt);assert.equal(r.preStateHash,p.state);assert.equal(r.proposalHash,move.key);
    const branchLabel=s.label??(r.action.abilityName==='Photon Overcharge'?'overcharge':null);
    const head=branchLabel?photonContinuationStatus(branchLabel):null;
    const line=head&&photonRevisionReceipt(5,branchLabel).journalHash===r.journalHash?
      {label:branchLabel,hand:head.hand,scene:'q'+branchLabel+head.hand,journal:head.journal,round:head.round,terminal:head.terminal,scores:head.scores}:null;
    const child=revisedPositionReport(r.journalHash,result.binding);
    let next=null;
    if(child?.verified&&child.digest===value.digest){
      const after=child.position;assert.equal(after.state,r.postStateHash);
      const coordinates=after.actions.filter(a=>a.detail?.point).map(a=>{
        const target=photonRevisionScene(a.scene);assert.equal(target.revision,r.postStateRevision+1);
        const receipt=photonRevisionReceipt(target.revision,target.label);
        assert.equal(receipt.matchBindingHash,result.binding);assert.equal(receipt.preStateHash,after.state);
        assert.equal(receipt.previousJournalHash,r.journalHash);assert.equal(receipt.proposalHash,a.key);assert.equal(receipt.journalHash,a.receipt);
        assert.deepEqual(proposalPointInches(receipt.proposal.parameters),a.detail.point);
        const asset=receipt.events.find(event=>event.type==='battlefield_asset_created'&&event.coordinate);
        const placed=asset?{kind:asset.assetKind,point:[asset.coordinate.x,asset.coordinate.y],
          exhausted:receipt.events.filter(event=>event.type==='tactical_card_exhausted').map(event=>event.cardInstanceId)}:null;
        return {action:a.key,kind:a.kind,ability:a.detail.ability,unit:a.unit,point:a.detail.point,payment:a.detail.payment,placed,
          receipt:a.receipt,scene:a.scene,bounds:{player1:a.player1,player2:a.player2},bestFor:a.provedBestFor};
      });
      next={hand:r.postStateRevision+1,side:after.side,signed:after.actions.length,coordinates,
        domains:after.menu?.domains.length??null,coordinateDomains:after.menu?.domains.every(d=>typeof d.coordinate==='boolean')?
          after.menu.domains.filter(d=>d.coordinate).length:null,legal:after.menu?.concrete??null};
    }
    return {identity:entryReplyIdentity(r),action:move.key,kind:r.action.actionType,ability:r.action.abilityName??null,
      receipt:r.journalHash,scene:move.scene,line,next,bounds:{player1:move.player1,player2:move.player2},bestFor:move.provedBestFor};
  });
  assert.equal(new Set(actions.map(a=>a.identity)).size,actions.length);
  const opening=photonRevisionReceipt(3,label);
  assert.equal(parent.previousJournalHash,opening.journalHash);
  const start=revisedPositionReport(opening.journalHash,result.binding);
  const at=start?.verified&&start.digest===value.digest?start.position:null;
  const only=at?.menu?.covered&&at.menu.concrete===1&&!at.openActions&&at.actions.length===1?at.actions[0]:null;
  const forced=only?.receipt===parent.journalHash&&only.key===parent.proposalHash&&only.knownWeight===1&&only.totalWeight===1;
  const legal=p.menu?.covered?p.menu.concrete:null;
  return {version:result.version,binding:result.binding,digest:value.digest,originalParent:refusedEntrySource(result.sourceJournal)[2].previousJournalHash,
    opening:opening.journalHash,forcedHandoff:forced,parent:parent.journalHash,state:p.state,scene:p.scene,
    inspected:!!p.menu,legal:legal??null,signed:actions.length,complete:legal!=null&&!p.openActions&&legal===actions.length,
    before:{player1:p.player1,player2:p.player2},actions};
}

export function revisedEntryBounds(result){
  const label=revisedLabel(result);
  const moves=[3,5].map(hand=>{
    const r=photonRevisionReceipt(hand,label),v=revisedPositionReport(r.previousJournalHash,result.binding);
    if(!v?.verified||v.position.state!==r.preStateHash)return null;
    const a=v.position.actions.find(a=>a.key===r.proposalHash);
    if(!a||a.receipt!==r.journalHash)return null;
    return {hand,owner:r.applyingSeatKey,digest:v.digest,before:{player1:v.position.player1,player2:v.position.player2},
      after:{player1:a.player1,player2:a.player2},bestFor:a.provedBestFor};
  });
  return moves.every(Boolean)&&moves[0].digest===moves[1].digest?{digest:moves[0].digest,deployment:moves[0],response:moves[1]}:null;
}

export function revisedEntryProgress(result){
  const label=result.sourceJournal===verifiedPhotonLine().sourceReaction?'overcharge':read(file(result.sourceJournal)).label;
  const h=photonContinuationStatus(label);
  if(!h||h.hand<8)return null;
  assert.equal(h.binding,result.binding);assert.equal(photonRevisionReceipt(8,label).journalHash,result.journal);
  return {label,hand:h.hand,round:h.round,scores:h.scores,terminal:h.terminal,winner:h.winner,scene:'q'+label+h.hand,journal:h.journal};
}

export function entryArmourFiles(journal){
  assert(/^[a-f0-9]{64}$/.test(journal));const original=verifiedPhotonLine();
  const prefix=original.sourceReaction===journal?'armour-outcomes':'source-entry-reactions/'+journal+'-armour';
  return {report:new URL(prefix+'.public.json',photonFolder),lock:new URL(prefix+'.sqlite',photonFolder)};
}

export function entryArmourEvidence(result){
  const {report}=entryArmourFiles(result.sourceJournal);if(!fs.existsSync(report))return null;
  const data=read(report);
  const label=revisedLabel(result);
  const roll=photonRevisionReceipt(7,label);
  assert.equal(data.binding,result.binding);assert.equal(data.parent,roll.previousJournalHash);assert.equal(data.state,roll.preStateHash);
  assert.equal(data.signedRoll,roll.journalHash);assert.equal(data.action,roll.proposalHash);
  assert.equal(data.signedSettlement,result.journal);assert.equal(data.total,216);
  assert.equal(data.covered,data.rows.length);assert.equal(data.remaining,216-data.covered);
  const faces=new Set(),byDamage={},rows=[];
  for(const row of data.rows){
    const key=row.faces.join('');assert(/^[1-6]{3}$/.test(key)&&!faces.has(key));faces.add(key);
    if(!row.open){byDamage[row.damage]=(byDamage[row.damage]??0)+1;rows.push([key,row.damage,row.remainingWounds]);}
  }
  assert.deepEqual(byDamage,data.byDamage);assert.equal(data.openChoices,data.covered-rows.length);
  return {covered:data.covered,total:data.total,open:data.openChoices,byDamage,rows};
}

const cached=new Map();
export function revisedEntrySettlement(root,journal){
  const graph=originalGraph();if(root!==graph?.data.root||!graph.rows.has(journal))return null;
  const canonical=verifiedPhotonLine();if(!canonical||canonical.sourceBinding!==graph.data.binding)return null;
  const label=journal===canonical.sourceReaction?null:fs.existsSync(file(journal))?read(file(journal)).label:undefined;
  if(label===undefined)return null;
  const key=root+'/'+journal+'/'+label;if(cached.has(key))return cached.get(key);
  const result=settlement(refusedEntrySource(journal),label);
  if(label!==null)assert.deepEqual(read(file(journal)),{label,...result});
  cached.set(key,result);return result;
}
