import {firstReplyReissue} from './poland-photon-source-evidence.mjs';
import {revisedPositionReport} from './poland-revised-search-values.mjs';
import {nearbyPosition,proposalPointInches} from './poland-nearby-positions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {mapVerifiedPlayerDraft} from './poland-original-player-draft.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {isOpeningReply,isRequestedOpening} from './poland-release-profile.mjs';
import {photonFolder,photonRevisionReceipt,photonContinuationStatus,openingReplySpec,photonSourceAt,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';

const folder=new URL('paired-continuations/',photonFolder);
const path=(label,tail)=>new URL(label+'/'+tail,folder);
const read=file=>JSON.parse(fs.readFileSync(file));
export function persistedActionLabels(){
  return fs.readdirSync(folder).filter(label=>isOpeningReply(label)&&fs.existsSync(path(label,'request.public.json')));
}
export function isPlayerAction(label){return fs.existsSync(path(label,'player-request.public.json'));}

function markPlayerRequest(spec){
  const marker=path(spec.label,'player-request.public.json');
  const expected={label:spec.label,binding:spec.binding,parent:spec.parent,action:spec.action,through:spec.at+2,trainingTruth:false};
  if(fs.existsSync(marker))assert.deepEqual(read(marker),expected);
  else writeJson(marker,expected,{flush:true});
}
export function keepActionSpec(spec,player=false){
  const guard=new DatabaseSync(fileURLToPath(new URL('action-input-index.sqlite',folder)));
  try{
    guard.exec('PRAGMA busy_timeout=5000; BEGIN IMMEDIATE');
    const {label}=spec,request=path(label,'request.public.json');
    assert(isOpeningReply(label));assert.equal(label,'r'+hash([spec.binding,spec.parent,spec.action])+'x');
    if(fs.existsSync(request)){
      const saved=openingReplySpec(label);
      for(const key of ['binding','parent','at','state','side','kind','unit','opening','legalSpace','action','ruleAction'])assert.equal(saved[key],spec[key]);
      assert.deepEqual(saved.proposal,spec.proposal);spec=saved;
    }else{
      fs.mkdirSync(path(label,'steps/'),{recursive:true});fs.mkdirSync(path(label,'positions/'),{recursive:true});
      writeJson(request,spec,{flush:true});openingReplySpec(label);
    }
    if(player)markPlayerRequest(spec);return spec;
  }finally{guard.close();}
}

export function revisedInputStatus(ref){
  const {label,at,action,parent}=ref;
  const head=label?photonContinuationStatus(label):verifiedPhotonLine();
  const first=at+1,r=head&&head.hand>=first?photonRevisionReceipt(first,label):null;
  if(r){assert.equal(r.proposalHash,action);assert.equal(r.previousJournalHash,parent);}
  return {type:'revised_action',label,at,action,parent,first,status:r?'verified':'queued',
    unit:ref.unit??null,side:ref.side,receipt:r?.journalHash??null,hand:r?head.hand:null,
    scene:r?'q'+(label??'')+first:null,latestScene:r?'q'+(label??'')+head.hand:null,
    terminal:!!r&&head.terminal===true,trainingTruth:false};
}

function knownChild(label,at,original,action){
  const labels=new Set([label,null,'pass','overcharge','ownentry',...fs.readdirSync(folder).filter(isRequestedOpening)]);
  // Other forks share history only through their certified source. Inspect their first distinct action here.
  const fork='r'+hash([original.matchBindingHash,original.journalHeadHash,action])+'x';
  if(fs.existsSync(path(fork,'request.public.json')))labels.add(fork);
  for(const key of labels){
    const r=photonRevisionReceipt(at+1,key);
    if(r?.previousJournalHash===original.journalHeadHash&&r.proposalHash===action)return {label:key,r};
  }
  return null;
}

export function requestRevisedAction({scene,original,env,room,raw,ruleHash}){
  const at=scene.revision;
  assert(scene.photon&&at>=3&&at===original.stateRevision&&!original.state.gameOver);
  const sourceLabel=photonSourceAt(scene.label,at),from=photonRevisionReceipt(at,sourceLabel);
  assert.equal(from.journalHash,original.journalHeadHash);assert.equal(from.postStateHash,original.stateHash);
  const mapped=mapVerifiedPlayerDraft({original,env,room,raw,ruleHash});
  if(mapped.status!=='mapped')return mapped;
  const {core,target,action}=mapped,parent=original.journalHeadHash,binding=original.matchBindingHash;
  const unit=core.action.pieceId??null,ref={at,action,parent,side:target.side,unit};
  const known=knownChild(sourceLabel,at,original,action);
  if(known){
    assert.equal(known.r.preStateHash,original.stateHash);assert.equal(known.r.legalSpaceHash,target.space.legalSpaceHash);
    assert.equal(hash(known.r.action),mapped.ruleHash);assert.deepEqual(known.r.proposal,core.proposal);
    if(isOpeningReply(known.label)){
      const spec=openingReplySpec(known.label);
      if(spec.parent===parent&&spec.action===action)keepActionSpec(spec,true);
    }
    return revisedInputStatus({...ref,label:known.label});
  }
  const label='r'+hash([binding,parent,action])+'x';
  const spec=keepActionSpec({...ref,label,sourceLabel,binding,state:original.stateHash,kind:core.action.actionType,ability:core.action.abilityName??target.space.parameterDomains.find(d=>d.domainId===core.proposal.domainId)?.abilityName??null,
    opening:photonRevisionReceipt(3,sourceLabel).journalHash,legalSpace:target.space.legalSpaceHash,ruleAction:mapped.ruleHash,
    chancePending:!!core.result.chancePending,after:core.result.chancePending?null:core.result.postStateHash??null,
    proposal:core.proposal,trainingTruth:false},true);
  return revisedInputStatus(spec);
}

export const nearbyBudgetFile=label=>path(label,'nearby.public.json');
export function readNearbyBudget(spec){
  const file=nearbyBudgetFile(spec.label);
  if(!fs.existsSync(file))return {source:spec.label,parent:spec.parent,state:spec.state,binding:spec.binding,action:spec.action,attempts:[]};
  const data=read(file);
  for(const k of ['parent','state','binding','action'])assert.equal(data[k],spec[k]);
  assert.equal(data.source,spec.label);return data;
}
function nearbyCoverage(spec){
  const {attempts}=readNearbyBudget(spec);
  return attempts.map((trial,i)=>{
    assert.equal(trial.index,i+1);
    const proposal=nearbyPosition(spec.proposal,trial.index);
    assert.equal(trial.action,hash(proposal));assert.deepEqual(trial.parameters,proposal.parameters);
    const point=proposalPointInches(trial.parameters);
    if(trial.rejection){assert(!trial.receipt);return {point,reason:trial.rejection.detail??trial.rejection.reason};}
    const r=photonRevisionReceipt(spec.at+1,trial.label);
    const changed=r.journalHash!==trial.receipt;
    if(changed)assert(firstReplyReissue(trial.label,trial.receipt,r.journalHash));
    assert.equal(r.matchBindingHash,spec.binding);assert.equal(r.previousJournalHash,spec.parent);assert.equal(r.proposalHash,trial.action);
    assert.equal(r.preStateHash,spec.state);assert.equal(r.legalSpaceHash,spec.legalSpace);
    return {point,receipt:r.journalHash,...(changed?{unavailablePriorReceipt:trial.receipt}:{}),scene:'q'+trial.label+(spec.at+1)};
  });
}
export function revisedPlayerCoverage(){
  if(!fs.existsSync(folder))return [];
  return persistedActionLabels().filter(isPlayerAction).sort().map(label=>{
    const spec=openingReplySpec(label),s=revisedInputStatus(spec),p=spec.proposal.parameters;
    const next=s.hand>spec.at+1?photonRevisionReceipt(spec.at+2,label):null;
    const values=revisedPositionReport(spec.parent,spec.binding);
    const move=values?.verified?values.position.actions.find(a=>a.key===spec.action&&a.receipt===s.receipt):null;
    return {binding:spec.binding,opening:spec.opening,parent:spec.parent,sourceScene:'q'+(spec.sourceLabel??'')+spec.at,
      kind:spec.kind,ability:spec.ability??move?.detail?.ability??(s.receipt?photonRevisionReceipt(spec.at+1,label).action.abilityName:null)??null,
      nearby:nearbyCoverage(spec),point:proposalPointInches(p),payment:p?.paymentCardInstanceIds??null,
      formation:p?.placements??null,followUp:next?{receipt:next.journalHash,kind:next.action.actionType,side:next.applyingSeatKey}:null,...s};
  });
}
export function pendingPlayerActions(){
  return persistedActionLabels().filter(isPlayerAction).filter(label=>{
    const spec=openingReplySpec(label),f=path(label,'status.public.json'),s=fs.existsSync(f)?read(f):null;
    return !s?.terminal&&(!s?.choice||s.hand<spec.at+2);
  });
}
export function revisedPlayerQueueState(){
  if(!pendingPlayerActions().length)return 'idle';
  return availablePolandWriter(new URL('opening-replies-writer.sqlite',folder))?'ready':'busy';
}