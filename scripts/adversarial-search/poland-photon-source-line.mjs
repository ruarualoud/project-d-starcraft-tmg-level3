import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {photonRevisionRoom} from './poland-equipped-room.mjs';
import {photonSourceVersion as version,photonSourceRoomId as roomId} from './poland-release-profile.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {indexedOriginalPath} from './poland-original-graph-replay.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {select} from './poland-policy.mjs';

const folder=new URL('equipped-revisions/'+version+'/',directory);
const match=new URL('equipped-match/',directory);
const file=name=>new URL(name,folder);
const readJson=url=>JSON.parse(fs.readFileSync(url));
const record=n=>file('steps/'+n+'.json');
function sourceLine(){
  const caseFile=readJson(new URL('opening-menu-scans/raven-entry-comparison.public.json',match));
  const root=verifiedEquippedStep(2).receipt;
  assert.equal(root.journalHash,caseFile.root);
  const original=[verifiedEquippedStep(1).receipt,root,...indexedOriginalPath(root.journalHash,caseFile.reaction.ability.journal).receipts];
  assert.deepEqual(original.map(r=>r.action.actionType),['resolve_mission_start_of_round','choose_first_actor','deploy','pass_reaction_family_window','resolve_reaction_family_ability']);
  for(const [i,r] of original.entries()){
    const {journalHash,refereeSignature,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.postStateRevision,i+1);assert.equal(r.matchBindingHash,caseFile.binding);
    if(i)assert.equal(r.previousJournalHash,original[i-1].journalHash);
  }
  return original;
}
export function matchingProposal(decision,r){
  const a=r.action,match=x=>x.actionType===a.actionType&&x.pieceId===a.pieceId&&x.abilityName===a.abilityName;
  assert.equal(decision.side,r.applyingSeatKey);
  if(r.proposal.kind==='finite'){
    const list=decision.space.finiteActions.filter(f=>match(f.action)&&f.action.chosenFirstActorSideKey===a.chosenFirstActorSideKey);
    assert.equal(list.length,1,'Ambiguous finite input at '+r.postStateRevision);
    return {kind:'finite',actionKey:list[0].actionKey};
  }
  const list=decision.space.parameterDomains.filter(match);
  assert.equal(list.length,1,'Ambiguous parameter domain at '+r.postStateRevision);
  return {kind:'parameterized',domainId:list[0].domainId,parameters:r.proposal.parameters};
}
function checkStep(env,r,original){
  assert.equal(r.matchBindingHash,env.matchBindingHash);assert.equal(r.roomId,roomId);
  assert.equal(r.postStateHash,env.stateHash);assert.equal(r.journalHash,env.journalHeadHash);assert(!r.manualAdjudication);
  if(original){
    assert.equal(r.action.actionType,original.action.actionType);assert.equal(r.applyingSeatKey,original.applyingSeatKey);
    assert.equal(r.action.chosenFirstActorSideKey,original.action.chosenFirstActorSideKey);
    assert.equal(r.action.pieceId,original.action.pieceId);assert.equal(r.action.abilityName,original.action.abilityName);
    assert.deepEqual(r.proposal.parameters,original.proposal.parameters);
  }
  if(env.stateRevision===5){
    const st=env.state,h=st.pendingOfficialAutomaticHits,p=st.pendingOfficialPhotonOvercharge;
    assert.equal(h.definitionId,'card:overcharged_nexus/photon-overcharge-any@1');assert.equal(h.pieceId,'player2-tactical-5');
    assert.deepEqual(h.automaticHits,{hits:3,damagePerHit:1,targetUnitIds:['raven-8']});
    assert.equal(p.activationId,'1:movement:player1:raven-8');assert.equal(h.reactionTiming,'inside_activation');
    assert.deepEqual(h.reactionActivationContext,{activeSideKey:p.side,activationId:p.activationId});
  }
  if(env.stateRevision===6)assert.equal(r.action.actionType,'prepare_automatic_hits_armour_pool');
}
const history=r=>({round:r.preGameClock.round,side:r.applyingSeatKey,type:r.action.actionType,events:r.events});
function summary(env,steps,original,coverage){
  const p=env.state.pieces.find(p=>p.id==='raven-8');
  const done=env.stateRevision>5&&!env.state.pendingOfficialPhotonOvercharge&&!env.state.pendingOfficialAutomaticHits;
  return {candidateVersion:version,roomId,binding:env.matchBindingHash,sourceBinding:original[0].matchBindingHash,
    sourceReaction:original.at(-1).journalHash,sourceOpening:original[2].journalHash,rosterRegistry:coverage.rosterRegistryHash,
    definitions:coverage.definitions.length,units:env.state.pieces.length,hand:env.stateRevision,journal:env.journalHeadHash,state:env.stateHash,
    round:env.state.round,phase:env.state.phase,scores:env.state.scores,terminal:!!env.state.gameOver,photonSettled:done,
    target:{id:p.id,damage:p.damageMarker,models:p.models.map(m=>({id:m.id,damage:m.damage,remainingWounds:m.remainingWounds,destroyed:!!m.isDestroyed}))},
    steps,optimalPlayProved:false,trainingTruth:false};
}
function run(cold){
  const original=sourceLine(),{room,human,manifest,authority,coverage}=photonRevisionRoom(!cold);
  assert.notEqual(room.initial.matchBindingHash,original[0].matchBindingHash);
  const oldAuthority=readJson(new URL('equipped-release/player-authority.json',directory));
  const units=s=>s.pieces.map(p=>[p.id,p.sideKey,p.officialUnitRecordKey,p.selectedUpgradeNames,p.models.map(m=>m.id)]);
  assert.deepEqual(units(room.initial.state),units(oldAuthority.state));
  if(!cold){
    writeJson(file('runtime.json'),human,{flush:true});writeJson(file('manifest.json'),manifest,{flush:true});
    writeJson(file('authority.json'),authority,{flush:true});
  }else assert.equal(manifest.manifestHash,readJson(file('manifest.json')).manifestHash);
  let env=room.initial;const steps=[],trace=[];
  for(let hand=1;hand<=48;hand++){
    const source=original[hand-1],saved=fs.existsSync(record(hand));
    if(cold)assert(saved,'Missing signed step '+hand);
    let r;
    if(saved){
      r=readJson(record(hand));const replay=room.engine.replay({initialEnvelope:env,journal:[r]});
      assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);env=replay.envelope;
    }else{
      const d=room.menu(env),p=source?matchingProposal(d,source):select(room,env,d,trace);
      const applied=room.commit(env,d,p,'photon-source-'+env.journalHeadHash+'-'+hash(p));
      r=applied.receipt;env=applied.envelope;
    }
    checkStep(env,r,source);
    if(cold)saveVerifiedPosition(room.engine,env,file('positions/'+hand+'.deflate'));
    if(!saved)writeJson(record(hand),r,{flush:true});
    trace.push(history(r));steps.push({hand,journal:r.journalHash,state:r.postStateHash,side:r.applyingSeatKey,kind:r.action.actionType,
      source:source?.journalHash??null,receipt:'steps/'+hand+'.json',dice:r.chanceReveal?.reveals?.map(e=>e.outcome)??[],
      events:r.events.map(e=>e.type)});
    const result=summary(env,steps,original,coverage);
    if(!cold)writeJson(file('progress.public.json'),result,{flush:true});
    console.log(cold?'replay':'signed',hand,r.action.actionType,env.journalHeadHash.slice(0,12));
    if(result.photonSettled){
      const window=env.state.selectedRosterActivationWindow;
      assert.equal(env.state.activeSideKey,'player1');assert.equal(window?.sideKey,'player1');
      assert.equal(window?.pieceId,'raven-8');assert.equal(window?.stage,'after_action');
      if(cold){
        const published=readJson(file('progress.public.json'));assert.deepEqual(result,published);
        writeJson(file('verified.public.json'),{...result,independentlyReplayed:steps.length},{flush:true});
      }
      return result;
    }
  }
  throw Error('Photon settlement remains open after 48 actions');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const mode=process.argv[2];assert(['--run','--verify'].includes(mode));
  fs.mkdirSync(file('steps/'),{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(file('writer.sqlite')));
  try{lock.exec('BEGIN IMMEDIATE');run(mode==='--verify');}finally{lock.close();}
}
