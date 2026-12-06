import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {mapVerifiedPlayerDraft} from './poland-original-player-draft.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {isRequestedOpening} from './poland-release-profile.mjs';
import {photonFolder,photonRevisionReceipt,photonContinuationStatus} from './poland-photon-source-evidence.mjs';

const folder=new URL('paired-continuations/',photonFolder);
const file=(label,name)=>new URL(label+'/'+name,folder);
const read=f=>JSON.parse(fs.readFileSync(f));
export function readOpeningInput(label){
  assert(isRequestedOpening(label));
  const r=read(file(label,'request.public.json'));
  assert.equal(label,r.label);assert.equal(label,'d'+hash([r.binding,r.parent,r.action])+'x');assert.equal(r.action,hash(r.proposal));
  assert.equal(r.kind,'deploy');return {...r,chancePending:r.chancePending??false};
}
export function requestOpeningInput({original,env,room,raw,ruleHash}){
  const before=photonRevisionReceipt(2);assert(before);
  assert.equal(original.matchBindingHash,before.matchBindingHash);assert.equal(original.journalHeadHash,before.journalHash);
  const mapped=mapVerifiedPlayerDraft({original,env,room,raw,ruleHash});
  if(mapped.status!=='mapped')return mapped;
  return keepRevisedOpening(original,mapped.target,mapped.core);
}

export function keepRevisedOpening(original,target,core){
  const before=photonRevisionReceipt(2);assert(before);
  assert.equal(original.matchBindingHash,before.matchBindingHash);assert.equal(original.journalHeadHash,before.journalHash);
  const action=core.proposalHash;assert.equal(hash(core.proposal),action);
  if(core.action.actionType!=='deploy'||target.side!=='player1')return {status:'unmapped',reason:'此入口接受部署前的完整部署动作'};
  const chancePending=!!core.result.chancePending;
  for(const known of [null,'ownentry']){
    const r=photonRevisionReceipt(3,known);
    if(r?.proposalHash===action)return {status:'verified',scene:'q'+(known??'')+'3',receipt:r.journalHash,hand:3,unit:core.action.pieceId};
  }
  const label='d'+hash([original.matchBindingHash,original.journalHeadHash,action])+'x';
  const request={label,binding:original.matchBindingHash,parent:original.journalHeadHash,before:original.stateHash,kind:'deploy',
    unit:core.action.pieceId,side:target.side,action,proposal:core.proposal,ruleAction:hash(core.action),chancePending,after:chancePending?null:(core.result.postStateHash??null),trainingTruth:false};
  fs.mkdirSync(new URL(label+'/',folder),{recursive:true});
  const dest=file(label,'request.public.json');
  if(fs.existsSync(dest))assert.deepEqual(readOpeningInput(label),request);
  else writeJson(dest,request,{flush:true});
  return openingInputStatus(label);
}
export function openingInputStatus(label){
  const req=readOpeningInput(label),s=photonContinuationStatus(label);
  return {label,status:s?'verified':'queued',unit:req.unit,hand:s?.hand??null,round:s?.round??null,terminal:s?.terminal??false,
    receipt:s?.choice??null,scene:s?'q'+label+'3':null,latestScene:s?'q'+label+s.hand:null};
}
export function requestedOpeningCoverage(){
  const rows=[];
  if(!fs.existsSync(folder))return rows;
  for(const label of fs.readdirSync(folder).filter(isRequestedOpening).sort()){
    if(!fs.existsSync(file(label,'request.public.json')))continue;
    const req=readOpeningInput(label),status=openingInputStatus(label),p=req.proposal.parameters;
    const leader=p.path?.at(-1);
    rows.push({...status,parent:req.parent,binding:req.binding,action:req.action,segment:p.entrySegmentId??null,
      leader:leader?[leader.xMilliInches/1000,leader.yMilliInches/1000]:null,members:p.placements?.length??null});
  }
  return rows;
}

export function openingQueueReady(){
  return availablePolandWriter(new URL('player-input-runner.sqlite',folder))&&!!nextOpeningInput();
}

export function nextOpeningInput(){
  if(!fs.existsSync(folder))return null;
  const live=[];
  for(const label of fs.readdirSync(folder).filter(isRequestedOpening)){
    if(!fs.existsSync(file(label,'request.public.json'))||!availablePolandWriter(file(label,'writer.sqlite')))continue;
    const statusFile=file(label,'status.public.json'),s=fs.existsSync(statusFile)?read(statusFile):null;
    if(!s?.terminal)live.push({label,hand:s?.hand??2});
  }
  live.sort((a,b)=>a.hand-b.hand||a.label.localeCompare(b.label));return live[0]?.label??null;
}
