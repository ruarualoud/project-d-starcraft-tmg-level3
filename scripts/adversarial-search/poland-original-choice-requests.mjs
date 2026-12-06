import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {indexedOriginalReceipt,originalGraph} from './poland-original-graph-replay.mjs';
import {signedLineEdge} from './poland-original-opening-replies.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {readOriginalLineStatus} from './poland-original-line-ledger.mjs';
import {originalReplyProgress} from './poland-opening-reply-requests.mjs';

const folder=new URL('equipped-match/original-graph-requests/',directory);
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const key=(binding,root,parent,action,receipt)=>hash(['original-graph-choice-to-terminal-v1',binding,root,parent,action,receipt]);
export function savedChoiceProgress(binding,root,parent,action,receipt){
  const task=key(binding,root,parent,action,receipt);
  return fs.existsSync(new URL(task+'.json',folder))?originalChoiceStatus(originalChoiceRequest(task)):null;
}
export function firstChoiceContinuation(binding,root,parent,action,journal){
  const task=key(binding,root,parent,action,journal);
  const dir=new URL('../original-score-lines/'+task+'/',folder);
  if(!fs.existsSync(new URL('status.public.json',dir))||!fs.existsSync(new URL(task+'.json',folder)))return null;
  const req=originalChoiceRequest(task),status=originalChoiceStatus(req),prior=req.receipt;
  if(!(status.revision>prior.postStateRevision))return null;
  const hand=prior.postStateRevision+1,ledger=readOriginalLineStatus(dir,req);
  const step=JSON.parse(fs.readFileSync(new URL(hand+'.json',dir))),r=step.receipt;
  assert.equal(ledger.steps[1]?.revision,hand);assert.equal(ledger.steps[1].journal,r.journalHash);
  assert.equal(ledger.steps[1].decision,step.decision);signedLineEdge(r,prior);
  return {r,status,decision:step.decision,ref:'original-score-lines/'+task+'/'+hand+'.json'};
}
export function choiceParentReceipts(request){
  if(!request.deploymentScoreLine)return request.signedParents??(request.signedParent?[request.signedParent]:[]);
  const task=request.deploymentScoreLine,r=request.receipt;
  assert(hex(task));assert.equal(r.action.actionType,'score_mission');
  const dir=new URL('../original-score-lines/'+task+'/',folder);
  const status=JSON.parse(fs.readFileSync(new URL('status.public.json',dir)));
  assert.equal(status.task,task);assert.equal(status.binding,r.matchBindingHash);
  const score=r.events.find(e=>e.type==='mission_victory_points_scored');
  assert.equal(score?.round,2);assert.equal(status.goalRound??score.round,score.round);
  assert.deepEqual(score.resultingScores,status.goal.scores);
  const first=status.deploymentHand;
  assert(Number.isSafeInteger(first)&&first>0);assert.equal(status.actionRevision??first,first);
  if(status.sourceAction!==undefined)assert.equal(status.sourceAction,'deploy');
  const seed=JSON.parse(fs.readFileSync(new URL(first+'.json',dir))).receipt;
  assert.equal(seed.action.actionType,'deploy');assert.equal(seed.journalHash,status.candidate);
  assert.equal(seed.postStateRevision,first);assert.equal(seed.matchBindingHash,status.binding);
  assert.equal(status.steps[0]?.journal,seed.journalHash);assert.equal(status.status,'scored');
  assert.equal(status.goal.journal,r.journalHash);assert.equal(status.journal,r.journalHash);assert.equal(status.revision,r.postStateRevision);
  const graph=originalGraph();assert.equal(graph.data.binding,status.binding);assert.equal(graph.data.root,request.root);
  const parents=[];
  let child=r;
  while(!graph.rows.has(child.previousJournalHash)){
    const hand=child.preStateRevision,index=hand-first;
    assert(index>=0,'Deployment score has no path to the published graph');
    const parent=JSON.parse(fs.readFileSync(new URL(hand+'.json',dir))).receipt;
    assert.equal(status.steps[index]?.journal,parent.journalHash);assert.equal(parent.postStateRevision,hand);
    assert.equal(parent.journalHash,child.previousJournalHash);
    parents.push(parent);child=parent;
  }
  return parents.reverse();
}
function verifySignedParents(root,parents,r){
  assert(Array.isArray(parents)&&parents.length);
  const first=parents[0];
  let prior=first.previousJournalHash===root?verifiedEquippedStep(first.preStateRevision)?.receipt:indexedOriginalReceipt(root,first.previousJournalHash);
  assert(prior);assert.equal(prior.journalHash,first.previousJournalHash);
  for(const parent of parents){signedLineEdge(parent,prior);prior=parent;}
  signedLineEdge(r,prior);
}
export function choiceDeskDrafts(request){
  return [request.playerDraft,...(request.otherPlayerDrafts??[])].filter(Boolean);
}
function checkDeskDraft(d,r){
  assert.equal(d.ruleAction,hash(r.action));assert(hex(d.checkpoint)&&hex(d.deskProposal));
  if(d.proposal){
    assert.equal(hash(d.proposal),d.deskProposal);assert.equal(d.deskState,r.preStateHash);assert.equal(d.deskRevision,0);
    assert(hex(d.deskBinding)&&hex(d.deskJournal));assert.equal(d.proposal.kind,r.proposal.kind);
    assert.deepEqual(d.proposal.parameters,r.proposal.parameters);
  }
}
export function originalChoiceRequest(task){
  assert(hex(task));const data=JSON.parse(fs.readFileSync(new URL(task+'.json',folder)));
  const r=data.receipt,{journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(hash(r.proposal),r.proposalHash);assert.equal(data.task,task);assert.equal(key(r.matchBindingHash,data.root,r.previousJournalHash,r.proposalHash,r.journalHash),task);
  if(data.deploymentScoreLine!==undefined){
    assert(hex(data.deploymentScoreLine));assert.equal(r.action.actionType,'score_mission');
    assert(r.events.some(e=>e.type==='mission_victory_points_scored'&&e.round===2));
  }
  assert(!(data.signedParent&&data.signedParents));
  if(data.signedParent||data.signedParents||data.deploymentScoreLine){
    const parents=choiceParentReceipts(data);
    if(parents.length)verifySignedParents(data.root,parents,r);
  }
  for(const draft of choiceDeskDrafts(data))checkDeskDraft(draft,r);
  return data;
}
// Request filenames bind the immutable receipt. Cache only their parents; recheck every returned request.
const requestParents=new Map();
export function originalChoicesAt(root,parent){
  if(!fs.existsSync(folder))return [];
  const matches=[];
  for(const name of fs.readdirSync(folder)){
    if(!/^[a-f0-9]{64}\.json$/.test(name))continue;
    const id=name.slice(0,-5);
    if(!requestParents.has(id)){
      const q=JSON.parse(fs.readFileSync(new URL(name,folder)));
      requestParents.set(id,q.receipt.previousJournalHash);
    }
    if(requestParents.get(id)!==parent)continue;
    const request=originalChoiceRequest(id);
    assert.equal(request.receipt.previousJournalHash,parent);if(request.root===root)matches.push(request);
  }
  return matches;
}
export function originalChoiceRequests(){
  if(!fs.existsSync(folder))return [];
  return fs.readdirSync(folder).filter(s=>/^[a-f0-9]{64}\.json$/.test(s)).map(s=>originalChoiceRequest(s.slice(0,-5)));
}
export function playerOpeningRequests(binding,root){
  return originalChoicesAt(root,root).filter(req=>choiceDeskDrafts(req).some(d=>d.proposal)&&
    req.receipt.matchBindingHash===binding&&req.receipt.previousJournalHash===root&&req.receipt.action.actionType==='deploy');
}
export function originalChoiceStatus(req){
  const progress=originalReplyProgress(req.task,req);
  if(progress.revision!=null){
    assert.equal(progress.choice,req.receipt.journalHash);assert.equal(progress.placement,progress.choice);
    assert.equal(progress.sourceJournal,req.receipt.previousJournalHash);assert.equal(progress.binding,req.receipt.matchBindingHash);
  }
  return progress;
}
export function requestOriginalChoice({root,parent,action,receipt},draft=null){
  if(![root,parent,action,receipt].every(hex))return null;
  const r=indexedOriginalReceipt(root,receipt);
  const graph=originalGraph();if(graph?.data.root!==root)return null;
  if(!r)return savedChoiceProgress(graph.data.binding,root,parent,action,receipt);
  if(r.previousJournalHash!==parent||r.proposalHash!==action)return null;
  const pos=graph.rows.get(receipt);
  if(pos.menu==='terminal'){
    if(draft)saveOriginalChoice(graph,r,draft);
    const winner=graph.data.endings.find(e=>e.journal===receipt).outcome;
    return {status:winner==='unknown'?'terminal_pending_ruling':'terminal',root,journal:receipt,revision:pos.revision,winner};
  }
  return saveOriginalChoice(graph,r,draft);
}
export function saveOriginalChoice(graph,r,draft=null,ancestors=[],deploymentScoreLine=null){
  const parents=Array.isArray(ancestors)?ancestors:(ancestors?[ancestors]:[]);
  const root=graph.data.root,parent=r.previousJournalHash;
  const p=graph.rows.get(parent);
  if(parents.length)verifySignedParents(root,parents,r);
  if(p||!parents.length)assert(p&&p.state===r.preStateHash&&p.revision===r.preStateRevision);
  assert.equal(graph.data.binding,r.matchBindingHash);
  const task=key(r.matchBindingHash,root,parent,r.proposalHash,r.journalHash),file=new URL(task+'.json',folder);
  if(draft)checkDeskDraft(draft,r);
  if(!draft&&!deploymentScoreLine&&fs.existsSync(file))return originalChoiceStatus(originalChoiceRequest(task));
  fs.mkdirSync(folder,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',folder)));
  try{
    lock.exec('PRAGMA busy_timeout=15000; BEGIN IMMEDIATE');
    const exists=fs.existsSync(file);
    const record=exists?originalChoiceRequest(task):{task,root,rootRevision:graph.rows.get(root).revision,receipt:r,
      ...(parents.length===1?{signedParent:parents[0]}:parents.length?{signedParents:parents}:{}),trainingTruth:false};
    let changed=!exists;
    if(deploymentScoreLine&&!record.deploymentScoreLine){record.deploymentScoreLine=deploymentScoreLine;changed=true;}
    if(draft&&!choiceDeskDrafts(record).some(d=>hash(d)===hash(draft))){
      if(!record.playerDraft)record.playerDraft=draft;
      else if(!record.playerDraft.proposal&&draft.proposal){
        record.otherPlayerDrafts=[record.playerDraft,...(record.otherPlayerDrafts??[])];record.playerDraft=draft;
      }else record.otherPlayerDrafts=[...(record.otherPlayerDrafts??[]),draft];
      changed=true;
    }
    if(changed)writeJson(file,record);
  }finally{lock.close();}
  return originalChoiceStatus(originalChoiceRequest(task));
}
