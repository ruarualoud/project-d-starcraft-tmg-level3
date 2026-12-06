import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {endingEntries,endingOptions} from './poland-ending-menu.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {photonSourceVersion,photonSourceRoomId,isRequestedOpening,isOpeningReply} from './poland-release-profile.mjs';

export const photonFolder=new URL('equipped-revisions/'+photonSourceVersion+'/',directory);
const file=name=>new URL(name,photonFolder);
const read=url=>JSON.parse(fs.readFileSync(url));

function signedStep(proof,hand){
  const row=proof.steps[hand-1],r=read(file('steps/'+hand+'.json'));
  const {refereeSignature,journalHash,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.roomId,photonSourceRoomId);assert.equal(r.matchBindingHash,proof.binding);assert.equal(r.postStateRevision,hand);
  assert.equal(r.postStateHash,row.state);assert.equal(r.action.actionType,row.kind);assert.equal(journalHash,row.journal);
  if(hand>1){assert.equal(r.previousJournalHash,proof.steps[hand-2].journal);assert.equal(r.preStateHash,proof.steps[hand-2].state);}
  return r;
}
let cached;
export function verifiedPhotonLine(){
  const doc=file('verified.public.json'),st=fs.statSync(doc,{throwIfNoEntry:false});if(!st)return null;
  const stamp=[st.ino,st.size,st.mtimeMs].join('/');
  if(cached?.stamp===stamp)return cached.proof;
  const proof=read(doc);
  assert(proof.photonSettled&&proof.hand>=6&&proof.hand===proof.independentlyReplayed&&proof.hand===proof.steps.length);
  assert.equal(proof.candidateVersion,photonSourceVersion);assert.equal(proof.roomId,photonSourceRoomId);assert.notEqual(proof.binding,proof.sourceBinding);
  for(let i=1;i<=proof.hand;i++)signedStep(proof,i);
  assert.equal(proof.steps[4].source,proof.sourceReaction);assert.equal(proof.steps.at(-1).journal,proof.journal);
  cached={stamp,proof};return proof;
}
export function photonRevisionScene(name){
  const hit=typeof name==='string'&&/^q(pass|overcharge|ownentry|[dr][a-f0-9]{64}x)?(0|[1-9]\d*)(?:-[a-f0-9]{12})?$/.exec(name);
  if(!hit)return null;
  const label=hit[1]??null,revision=Number(hit[2]),proof=verifiedPhotonLine();
  if(!proof||!Number.isSafeInteger(revision))return null;
  const verifiedThrough=label?checkedPair(label,proof)?.status.hand:proof.hand;
  if(verifiedThrough==null||revision>verifiedThrough)return null;
  return {id:'poland-r1-photon-'+name,name,revision,photon:true,label,verifiedThrough,version:photonSourceVersion};
}
export function photonRevisionReceipt(hand,label=null){
  const proof=verifiedPhotonLine();
  if(!proof||!Number.isSafeInteger(hand)||hand<1)return null;
  if(!label)return hand<=proof.hand?signedStep(proof,hand):null;
  const line=checkedPair(label,proof);
  if(!line||hand>line.status.hand)return null;
  const r=receiptForPair(label,hand,proof);
  assert.equal(r.journalHash,line.points[hand-1].journal);
  assert.equal(r.postStateHash,line.points[hand-1].state);
  return r;
}
export function photonRevisionAnchor(room,scene){
  if(!scene.photon)throw Error('Missing revised match scene');
  const proof=verifiedPhotonLine();assert.equal(proof.binding,room.initial.matchBindingHash);
  if(!scene.revision)return room.initial;
  const r=photonRevisionReceipt(scene.revision,scene.label);
  if(isOpeningReply(scene.label)){
    const req=openingReplySpec(scene.label);
    if(scene.revision<=req.at)return photonRevisionAnchor(room,{...scene,label:req.sourceLabel});
  }
  const paired=scene.label&&scene.revision>sourcePrefix(scene.label,proof);
  const path=(paired?'paired-continuations/'+scene.label+'/':'')+'positions/'+scene.revision+'.deflate';
  const env=readVerifiedPosition(room.engine,room.initial,r,file(path));
  assert(env,'Missing independently replayed position');return env;
}
export function verifiedRefusalContinuation(s){
  const proof=verifiedPhotonLine();
  if(!proof||proof.sourceBinding!==s.binding||proof.sourceReaction!==s.journal||s.revision!==5)return null;
  return {version:proof.candidateVersion,from:s.revision,through:proof.hand,scene:'q'+s.revision,
    settled:proof.photonSettled,terminal:proof.terminal,proof:'/equipped-receipts/photon-source.json'};
}

export function openingReplySpec(label){
  assert(isOpeningReply(label));
  const req=read(file('paired-continuations/'+label+'/request.public.json'));
  assert(req.sourceLabel===null||['ownentry','pass','overcharge'].includes(req.sourceLabel)||isRequestedOpening(req.sourceLabel)||isOpeningReply(req.sourceLabel));
  if(isOpeningReply(req.sourceLabel)){
    assert.notEqual(req.sourceLabel,label);
    const parentSpec=read(file('paired-continuations/'+req.sourceLabel+'/request.public.json'));
    assert(Number.isSafeInteger(parentSpec.at)&&parentSpec.at<req.at);
  }
  assert.equal(req.label,label);assert.equal(label,'r'+hash([req.binding,req.parent,req.action])+'x');
  assert.equal(hash(req.proposal),req.action);assert(Number.isSafeInteger(req.at)&&req.at>=3);
  assert(['player1','player2'].includes(req.side));
  return req;
}
function sourcePrefix(label,proof){if(isOpeningReply(label))return openingReplySpec(label).at;return (label==='ownentry'||isRequestedOpening(label))?2:label==='pass'?4:proof.hand;}
export function photonSourceAt(label,hand){
  const proof=verifiedPhotonLine();
  while(label&&hand<=sourcePrefix(label,proof)){
    label=isOpeningReply(label)?openingReplySpec(label).sourceLabel:null;
  }
  return label;
}
const firstArchive=new URL('signed-opening-replies/',photonFolder);
export function archiveFirstReply(r){
  const {refereeSignature,journalHash,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  const f=new URL(journalHash+'.json',firstArchive);fs.mkdirSync(firstArchive,{recursive:true});
  if(!fs.existsSync(f))writeJson(f,r,{flush:true});
  const {audit:storedAudit,...stored}=read(f);assert.deepEqual(stored,{...body,refereeSignature,journalHash});
}
export function archivedFirstReply(journal){
  assert(/^[a-f0-9]{64}$/.test(journal));const f=new URL(journal+'.json',firstArchive);
  if(!fs.existsSync(f))return null;
  const r=read(f),{refereeSignature,journalHash,audit,...body}=r;assert.equal(journalHash,journal);
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);assert(verifyPolandReceipt(body,refereeSignature));return r;
}
function receiptForPair(label, hand, proof){
  if(!label)return signedStep(proof,hand);
  if(hand<=sourcePrefix(label,proof))return isOpeningReply(label)?receiptForPair(openingReplySpec(label).sourceLabel,hand,proof):signedStep(proof,hand);
  const step=file('paired-continuations/'+label+'/steps/'+hand+'.json');
  const missingFirst=!fs.existsSync(step)&&isOpeningReply(label)&&hand===sourcePrefix(label,proof)+1;
  const r=missingFirst?archivedFirstReply(read(file('paired-continuations/'+label+'/status.public.json')).choice)??read(step):read(step);
  const {refereeSignature,journalHash,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.roomId,proof.roomId);assert.equal(r.matchBindingHash,proof.binding);
  assert.equal(r.postStateRevision,hand);
  return r;
}

// Old scene links remain tied to the original proposal. A missing leaf can
// be re-attested, but its original journal is never reported as replayed.
export function firstReplyReissue(label,previous,current){
  if(!isOpeningReply(label))return null;
  const path=file('paired-continuations/'+label+'/first-reissue.public.json');
  if(!fs.existsSync(path))return null;
  const {digest,...v}=read(path);assert.equal(hash(v),digest);
  const spec=openingReplySpec(label),old=v.historical,r=v.receipt;
  assert.equal(v.label,label);assert.equal(old.choice,old.journal);assert.equal(old.hand,spec.at+1);
  assert.equal(old.label,label);assert.equal(old.binding,spec.binding);assert.equal(old.sharedParent,spec.parent);
  assert.equal(r.matchBindingHash,spec.binding);assert.equal(r.previousJournalHash,spec.parent);assert.equal(r.preStateHash,spec.state);
  assert.equal(r.postStateRevision,old.hand);assert.equal(r.postStateHash,old.state);assert.equal(r.proposalHash,spec.action);
  assert.deepEqual(r.proposal,spec.proposal);assert(!r.chanceReveal&&!r.manualAdjudication);
  const {refereeSignature,journalHash,audit,...body}=r;assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  return old.choice===previous&&r.journalHash===current?v:null;
}
const pairChains=new Map();
function checkedPair(label,proof){
  if(!['pass','overcharge','ownentry'].includes(label)&&!isRequestedOpening(label)&&!isOpeningReply(label))return null;
  const f=file('paired-continuations/'+label+'/status.public.json');
  if(!fs.existsSync(f))return null;
  const status=read(f);if(!status.choice)return null;
  assert.equal(status.label,label);assert.equal(status.binding,proof.binding);assert(status.independentlyReplayed);
  const spec=isOpeningReply(label)?openingReplySpec(label):null;
  const start=sourcePrefix(label,proof),first=spec?start+1:start===2?3:5;
  assert(Number.isSafeInteger(status.hand)&&status.hand>=Math.max(first,start));
  const prefix=spec?.sourceLabel?checkedPair(spec.sourceLabel,proof)?.points:proof.steps;
  assert(prefix&&prefix.length>=start);
  assert.equal(status.sharedParent,prefix[first-2].journal);
  if(spec){
    assert.equal(spec.binding,proof.binding);assert.equal(spec.parent,prefix[start-1].journal);assert.equal(spec.state,prefix[start-1].state);
    assert.equal(spec.opening,prefix[2].journal);
  }
  const key=proof.binding+'/'+label;
  let points=pairChains.get(key);
  if(points?.[first-1]&&points[first-1].journal!==status.choice){
    assert(firstReplyReissue(label,points[first-1].journal,status.choice));points=null;
  }
  points??=prefix.slice(0,start).map(r=>({journal:r.journal,state:r.state}));
  for(let hand=points.length+1;hand<=status.hand;hand++){
    const r=receiptForPair(label,hand,proof),parent=points[hand-2];
    assert.equal(r.previousJournalHash,parent.journal);assert.equal(r.preStateHash,parent.state);
    if(hand===first&&spec){
      assert.equal(r.action.actionType,spec.kind);assert.equal(r.applyingSeatKey,spec.side);assert.equal(r.proposalHash,spec.action);
      assert.equal(r.legalSpaceHash,spec.legalSpace);assert.equal(r.action.pieceId??null,spec.unit);
      assert.deepEqual(r.proposal,spec.proposal);assert.equal(hash(r.action),spec.ruleAction);
    }else if(hand===first)assert.equal(r.action.actionType,first===3?'deploy':'pass_reaction_family_window');
    if(hand===first&&isRequestedOpening(label)){
      const req=read(file('paired-continuations/'+label+'/request.public.json'));
      assert.equal(label,'d'+hash([r.matchBindingHash,r.previousJournalHash,r.proposalHash])+'x');
      assert.equal(req.action,r.proposalHash);assert.deepEqual(req.proposal,r.proposal);assert.equal(req.ruleAction,hash(r.action));
      if(req.after)assert.equal(req.after,r.postStateHash);
    }
    points.push({journal:r.journalHash,state:r.postStateHash});
  }
  assert.equal(points[first-1].journal,status.choice);assert.equal(points[status.hand-1].journal,status.journal);
  assert.equal(points[status.hand-1].state,status.state);pairChains.set(key,points);
  return {points,status};
}

export function photonContinuationStatus(label){
  const proof=verifiedPhotonLine();return proof?checkedPair(label,proof)?.status??null:null;
}
let openingComparisonCache;
function checkedOpeningComparison(proof){
  const f=file('opening-comparison.public.json');
  const st=fs.statSync(f,{throwIfNoEntry:false});if(!st)return null;
  const stamp=proof.binding+'/'+st.ino+'/'+st.size+'/'+st.mtimeMs;
  if(openingComparisonCache?.stamp===stamp)return openingComparisonCache.doc;
  const doc=read(f);
  assert.equal(doc.binding,proof.binding);assert.equal(doc.sourceBinding,proof.sourceBinding);
  assert.equal(doc.before,proof.steps[1].journal);assert.equal(doc.state,proof.steps[1].state);
  assert.equal(doc.placements.length,2);assert.equal(doc.reaction.journal,proof.steps[3].journal);
  for(const [i,row] of doc.placements.entries()){
    assert.equal(row.label,i?'ownentry':'neutral');const r=photonRevisionReceipt(3,i?'ownentry':null);
    assert.equal(r.action.pieceId,'raven-8');assert.equal(r.previousJournalHash,doc.before);
    assert.deepEqual(row.input,r.proposal.parameters);assert.equal(row.action,r.proposalHash);
    assert.equal(row.journal,r.journalHash);assert.equal(row.state,r.postStateHash);
    assert.equal(row.nextMenu.journal,r.journalHash);assert.equal(row.nextMenu.binding,proof.binding);assert(row.nextMenu.complete);
  }
  for(const candidate of doc.reaction.candidates){
    const r=photonRevisionReceipt(5,candidate.label);assert.equal(r.previousJournalHash,doc.reaction.journal);
    assert.equal(r.journalHash,candidate.journal);assert.equal(r.proposalHash,candidate.action);
  }
  if(doc.reaction.concrete!=null){
    const saved=read(file('reaction-menu.public.json'));
    assert.equal(hash(saved.menu),saved.signature);assert(saved.menu.covered);
    assert.equal(hash(saved.spaces.active),doc.reaction.legalSpace);assert.equal(hash(saved.spaces.other),doc.reaction.otherLegalSpace);
    assert.equal(saved.menu.journal,doc.reaction.journal);assert.equal(saved.menu.binding,proof.binding);
    assert.equal(saved.spaces.other.finiteActions.length+saved.spaces.other.parameterDomains.length,0);
    const options=endingOptions(endingEntries(saved.spaces.active));
    assert.equal(options.length,doc.reaction.concrete);
    assert.deepEqual(options.map(o=>hash(o.proposal)).sort(),doc.reaction.candidates.map(c=>c.action).sort());
    assert.equal(doc.reaction.parameterCheck.accepted,false);
  }
  openingComparisonCache={stamp,doc};return doc;
}

export function photonSearchEvidence(){
  const proof=verifiedPhotonLine();
  if(!proof)return null;
  const lines=[];
  for(const label of ['pass','overcharge']){
    const pair=checkedPair(label,proof);
    if(!pair)continue;
    const s=pair.status;
    lines.push({label,hand:s.hand,round:s.round,terminal:s.terminal,winner:s.winner,scores:s.scores,
      choice:s.choice,parent:s.sharedParent,scene:'q'+label+'5',latestScene:'q'+label+s.hand});
  }
  const f=file('armour-outcomes.public.json');
  let armour=null;
  if(fs.existsSync(f)){
    const a=read(f),roll=photonRevisionReceipt(7),settled=photonRevisionReceipt(8);
    assert.equal(a.binding,proof.binding);assert.equal(a.parent,roll.previousJournalHash);assert.equal(a.state,roll.preStateHash);
    assert.equal(a.action,roll.proposalHash);assert.equal(a.signedRoll,roll.journalHash);assert.equal(a.signedSettlement,settled.journalHash);
    assert.deepEqual(a.spec,roll.chanceReveal.spec);assert.equal(a.spec.faces,6);assert.equal(a.spec.count,3);
    const stages=settled.events.find(e=>e.type==='automatic_hits_damage')?.stages;
    assert(stages&&stages.hits===3&&stages.armourThreshold===5&&stages.damagePerDie===1&&!stages.evadeEligible&&!stages.toughValue);
    const total=a.spec.faces**a.spec.count,seen=new Set(),damage={};let open=0,damageSum=0;
    for(const r of a.rows){
      assert(r.faces.length===3&&r.faces.every(n=>Number.isInteger(n)&&n>=1&&n<=6));
      const key=r.faces.join(',');assert(!seen.has(key));seen.add(key);
      if(r.open){open++;continue;}
      assert(Number.isInteger(r.damage)&&r.damage>=0&&r.damage<=3&&r.remainingWounds===8-r.damage);
      const saves=r.faces.filter(face=>face>=stages.armourThreshold).length;
      assert.equal(r.saves,saves);assert.equal(r.damage,(stages.hits-saves)*stages.damagePerDie);
      damageSum+=r.damage;damage[r.damage]=(damage[r.damage]??0)+1;
    }
    assert.equal(a.rows[0].events,roll.eventsHash);assert.equal(a.rows[0].settledEvents,settled.eventsHash);
    assert.deepEqual(a.rows[0].faces,roll.chanceReveal.reveals.map(r=>r.outcome));
    assert.equal(a.total,total);assert.equal(seen.size,a.covered);assert.equal(total-seen.size,a.remaining);
    assert.equal(open,a.openChoices);assert.deepEqual(a.byDamage,damage);
    const complete=seen.size===total&&!open;
    armour={covered:seen.size,total,byDamage:damage,openChoices:open,complete,
      expectedDamage:complete?damageSum/total:null,diceWithDamage:complete?total-(damage[0]??0):null};
  }
  return {version:proof.candidateVersion,binding:proof.binding,root:proof.steps[1].journal,sourceBinding:proof.sourceBinding,through:proof.hand,
    dice:photonRevisionReceipt(7).chanceReveal.reveals.map(r=>r.outcome),
    remainingWounds:proof.target.models[0].remainingWounds,armour,lines,opening:checkedOpeningComparison(proof),
    ownEntry:checkedPair('ownentry',proof)?.status??null};
}
