import {verifiedRefusalContinuation} from './poland-photon-source-evidence.mjs';
import {openingReplyRoots,signedOpeningReply} from './poland-original-spatial-budget.mjs';
import {readOriginalLineStatus} from './poland-original-line-ledger.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {openingReplyInput,signedEdge,signedLineEdge} from './poland-original-opening-replies.mjs';
import {describeOriginalAction,originalGraph,indexedOriginalReceipt,hasOriginalValueAudit} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {rollKernel} from './poland-regress.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';

const folder=new URL('../../build/fixed-match-budget-v2/equipped-match/',import.meta.url);
const requests=new URL('original-reply-requests/',folder);
const read=url=>JSON.parse(fs.readFileSync(url));
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export const replyTask=(binding,root,placement,reply)=>hash(['original-opening-reply-to-terminal-v1',binding,root,placement,reply]);
export function originalReplyRequest(task){
  assert(valid(task));
  return checkReplyRequest(read(new URL(task+'.json',requests)),task,read(new URL('steps/2.json',folder)).receipt);
}
function checkReplyRequest(data,task,root){
  assert.equal(data.task,task);assert.equal(data.root,root.journalHash);assert.equal(data.binding,root.matchBindingHash);
  assert.equal(task,replyTask(data.binding,data.root,data.placement,data.reply));
  assert(data.seed.length===2||data.seed.length===3);
  assert.equal(data.seed[0].action.actionType,'deploy');assert.equal(data.seed[0].journalHash,data.placement);
  if(data.seed.length===3){assert.equal(data.seed[1].action.actionType,'finish_activation');assert.equal(data.seed[1].applyingSeatKey,data.seed[0].applyingSeatKey);}
  let prior=root;for(const r of data.seed){signedEdge(r,prior);prior=r;}
  assert.equal(prior.journalHash,data.reply);assert.notEqual(prior.applyingSeatKey,data.seed[0].applyingSeatKey);
  return data;
}
export function originalLineIdle(task){
  assert(valid(task));return availablePolandWriter(new URL('original-score-lines/'+task+'/writer.sqlite',folder));
}
export function availablePolandWriter(file){
  if(!fs.existsSync(file))return true;
  const db=new DatabaseSync(file instanceof URL?fileURLToPath(file):file);
  try{
    try{db.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return false;throw e;}
    db.exec('ROLLBACK');return true;
  }finally{db.close();}
}
export function originalReplyProgress(task,request){
  assert(valid(task));
  const file=new URL('original-score-lines/'+task+'/status.public.json',folder);
  if(!fs.existsSync(file))return {task,status:originalLineIdle(task)?'queued':'initializing'};
  const s=readOriginalLineStatus(new URL('.',file),request??(()=>originalReplyRequest(task)));assert.equal(s.task,task);assert((s.sourceReply||s.sourceChoice)&&s.aim==='terminal');
  let status=s.terminal||!originalLineIdle(task)?'running':'waiting_for_budget',winner=s.winner;
  let rejection;
  if(!s.terminal&&s.refereeRefusal){
    assert.equal(s.refereeRefusal.file,"referee-refusal-"+s.journal+".json");
    const proof=read(new URL(s.refereeRefusal.file,new URL(".",file)));
    assert.equal(hash(proof),s.refereeRefusal.digest);assert.equal(proof.task,task);assert.equal(proof.binding,s.binding);
    assert.equal(proof.state,s.state);assert.equal(proof.journal,s.journal);assert.equal(proof.revision,s.revision);
    assert(proof.independentReplay&&proof.failures.length);status="referee_rejected";
    const revised=verifiedRefusalContinuation(s);
    rejection={hand:s.revision+1,reasons:[...new Set(proof.failures.map(f=>f.detail))],...(revised?{revised}:{})};
  }
  if(s.terminal){
    const r=read(new URL('original-score-lines/'+task+'/'+s.revision+'.json',folder)).receipt;
    const {refereeSignature,journalHash,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(journalHash,s.journal);assert.equal(r.postStateHash,s.state);assert.equal(r.matchBindingHash,s.binding);
    const verdict=r.events.find(e=>e.type==='mission_end_game_checked'&&e.terminal);
    winner=verdict?terminalOutcome({terminal:true,winner:s.winner,scores:s.scores},r.events):'unknown';
    status=winner==='unknown'?'terminal_pending_ruling':'terminal';
  }
  return {task,status,...(rejection?{rejection}:{}),revision:s.revision,round:s.round,journal:s.journal,
    ...(s.recovery?{recovery:s.recovery}:{}),placement:s.candidate,reply:s.sourceReply,choice:s.sourceChoice,sourceJournal:s.sourceJournal,binding:s.binding,terminal:s.terminal,winner,reason:s.reason,scores:s.scores};
}
// A finite action key belongs to its native legal space. Compare the signed resolved action across positions.
const sameInput=(a,b)=>openingReplyInput(a)===openingReplyInput(b);
function matchingReplyRequests(root,tasks){
  if(!valid(root)||!Array.isArray(tasks)||tasks.length!==2||!tasks.every(valid)||tasks[0]===tasks[1])return null;
  if(tasks.some(task=>!fs.existsSync(new URL(task+'.json',requests))))return null;
  const pair=tasks.map(originalReplyRequest),[left,right]=pair;
  if(left.root!==root||right.root!==root||left.binding!==right.binding||left.placement===right.placement)return null;
  const [a,b]=pair.map(q=>q.seed.at(-1));
  return a.postStateRevision===b.postStateRevision&&sameInput(a,b)&&hash(a.postGameClock)===hash(b.postGameClock)?pair:null;
}
const checkedPairEndings=new Map();
function pairEnding(q,p){
  if(p.status!=='terminal')return null;
  const key=q.task+'/'+p.journal;
  if(checkedPairEndings.has(key))return checkedPairEndings.get(key);
  const dir=new URL('original-score-lines/'+q.task+'/',folder),r=read(new URL(p.revision+'.json',dir)).receipt;
  assert.equal(r.journalHash,p.journal);assert.equal(r.matchBindingHash,q.binding);
  const cp=checkedEndingCheckpoint(r,new URL(p.revision+'.deflate',dir));
  if(!cp)return null;
  assert(cp.terminal);assert.equal(cp.terminal.outcome,p.winner);assert.deepEqual(cp.terminal.scores,p.scores);
  const end={hand:r.postStateRevision,journal:r.journalHash,checkpoint:cp.checkpoint,...cp.terminal};
  if(checkedPairEndings.size>=16)checkedPairEndings.delete(checkedPairEndings.keys().next().value);
  checkedPairEndings.set(key,end);return end;
}
const crossedFolder=new URL('crossed-reply-inputs/',folder);
const crossedFile=(root,original,source)=>new URL(hash([root,original,source])+'.json',crossedFolder);
export function rememberCrossedReply(r){
  assert(['verified','rejected'].includes(r.status));
  const identity={root:r.root,original:r.original,source:r.source};
  const record=r.status==='verified'?{...identity,status:r.status,action:r.action,journal:r.journal,checkpoint:r.checkpoint,task:r.line.task??null}:
    {...identity,status:r.status,menu:r.menu,state:r.state,binding:r.binding,proposal:r.proposal,reason:r.reason,detail:r.detail,overlaps:r.overlaps??[],
      refereeFailure:r.refereeFailure,independentlyChecked:r.independentlyChecked};
  const file=crossedFile(r.root,r.original,r.source);
  fs.mkdirSync(crossedFolder,{recursive:true});
  if(fs.existsSync(file)){
    const old=read(file);assert.equal(old.status??'verified',record.status);
    if(record.status==='verified'){assert.equal(old.checkpoint,record.checkpoint);assert.equal(old.journal,record.journal);}
    else if(old.overlaps===undefined&&Array.isArray(record.overlaps)){
      const {overlaps,...previous}=record;assert.deepEqual(old,previous);writeJson(file,record,{flush:true});
    }else assert.deepEqual(old,record);
    return;
  }
  writeJson(file,record,{flush:true});
}
function crossedReplyFor(root,original,source,prior){
  const file=crossedFile(root,original.journalHash,source.journalHash);
  if(!fs.existsSync(file))return null;
  const saved=read(file);assert.equal(saved.root,root);assert.equal(saved.original,original.journalHash);assert.equal(saved.source,source.journalHash);
  if(saved.status==='rejected'){
    assert.equal(saved.state,prior.postStateHash);assert.equal(saved.binding,original.matchBindingHash);
    assert.equal(saved.menu,original.legalSpaceHash);assert.equal(saved.proposal.kind,source.proposal.kind);
    assert.deepEqual(saved.proposal.parameters,source.proposal.parameters);assert.equal(saved.independentlyChecked,true);
    assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(saved.reason));
    return {...saved,parent:prior.journalHash,hand:original.postStateRevision,sourceAction:source.proposalHash};
  }
  const req=saved.task?originalChoiceRequest(saved.task):null;
  const r=req?.receipt??indexedOriginalReceipt(root,saved.journal);
  assert(r);if(req)assert.equal(req.root,root);
  signedLineEdge(r,prior);assert.equal(r.journalHash,saved.journal);assert.equal(r.proposalHash,saved.action);
  assert.equal(r.legalSpaceHash,original.legalSpaceHash);assert.equal(r.applyingSeatKey,source.applyingSeatKey);
  assert.deepEqual(r.preGameClock,source.preGameClock);assert.equal(r.action.actionType,source.action.actionType);
  assert.equal(r.action.pieceId,source.action.pieceId);assert.deepEqual(r.proposal.parameters,source.proposal.parameters);
  if(source.proposal.kind==='finite')assert.deepEqual(r.action,source.action);
  assert.equal(checkedEndingCheckpoint(r)?.checkpoint,saved.checkpoint);
  const graph=originalGraph(),parent=graph.rows.get(prior.journalHash);
  assert.equal(graph.data.root,root);assert.equal(parent.state,r.preStateHash);
  const audited=hasOriginalValueAudit(graph);
  const status=req?originalChoiceStatus(req):{status:'terminal',journal:r.journalHash};
  return {root,hand:r.postStateRevision,parent:r.previousJournalHash,original:saved.original,source:saved.source,sourceAction:source.proposalHash,
    status:'verified',menu:r.legalSpaceHash,journal:saved.journal,checkpoint:saved.checkpoint,action:r.proposalHash,line:status,
    before:audited?parent.bounds:null,originalBounds:audited?parent.actions.find(a=>a.action===original.proposalHash)?.bounds??null:null,
    bounds:audited?parent.actions.find(a=>a.action===r.proposalHash)?.bounds??null:null,sampledChance:Boolean(r.chanceReveal)};
}
// Stop at the first unequal input, clock or revealed die, or at the shorter signed line.
export function compareOriginalReplyLines({root,tasks}){
  const pair=matchingReplyRequests(root,tasks);if(!pair)return null;
  const [left]=pair;let prior=pair.map(q=>q.seed.at(-1));
  const first=prior[0].postStateRevision;
  const heads=pair.map(q=>originalReplyProgress(q.task,q)),through=Math.min(...heads.map(h=>h.revision??first));
  const result={root,binding:left.binding,tasks,first,matchedThrough:first,untilTerminal:fs.existsSync(terminalPairFile(root,tasks)),heads:heads.map(h=>h.revision??first),
    endings:pair.map((q,i)=>pairEnding(q,heads[i])),localMenuKeys:[],difference:null};
  function recordMenuKeys(hand,a,b){
    if(a.proposalHash===b.proposalHash)return;
    assert(a.proposal.kind==='finite'&&b.proposal.kind==='finite');assert.deepEqual(a.action,b.action);
    result.localMenuKeys.push({hand,kind:a.action.actionType,side:a.applyingSeatKey});
  }
  recordMenuKeys(first,...prior);
  for(let hand=first+1;hand<=through;hand++){
    const rows=tasks.map((task,i)=>{
      const r=read(new URL('original-score-lines/'+task+'/'+hand+'.json',folder)).receipt;
      signedLineEdge(r,prior[i]);assert.equal(r.postStateRevision,hand);assert.deepEqual(r.preGameClock,prior[i].postGameClock);return r;
    });
    const [a,b]=rows;let reason=null;
    if(hash(a.preGameClock)!==hash(b.preGameClock))reason='clock';
    else if(!sameInput(a,b))reason='input';
    else if(rows.some(r=>r.chanceReveal||r.action.chance)){
      const dice=rows.map(r=>rollKernel(r));
      if(rows.some(r=>!r.chanceReveal)||dice.some(d=>d.outcomes.length!==1)||dice[0].total!==dice[1].total)reason='chance_space';
      else if(dice[0].outcomes[0].id!==dice[1].outcomes[0].id)reason='roll';
    }
    if(!reason&&hash(a.postGameClock)!==hash(b.postGameClock))reason='clock';
    if(reason){
      const actions=rows.map(r=>{
        const p=r.proposal.parameters??{},path=p.path?.map(q=>[q.xMilliInches/1000,q.yMilliInches/1000]);
        return {...describeOriginalAction(r),clock:r.postGameClock,dice:r.chanceReveal?.reveals?.map(d=>d.outcome)??null,
          path,entry:p.entrySegmentId,lead:p.leadingModelId};
      });
      const comparable=reason==='input'&&a.applyingSeatKey===b.applyingSeatKey&&hash(a.preGameClock)===hash(b.preGameClock);
      result.difference={hand,reason,actions,comparable,...(comparable?{crossed:rows.map((r,i)=>crossedReplyFor(root,r,rows[1-i],prior[i]))}:{})};break;
    }
    recordMenuKeys(hand,a,b);result.matchedThrough=hand;prior=rows;
  }
  return result;
}

const pairBudgets=new URL('original-reply-pair-budgets.sqlite',folder);
const terminalPairs=new URL('original-terminal-reply-pairs/',folder);
const terminalPairFile=(root,tasks)=>new URL(hash([root,[...tasks].sort()])+'.json',terminalPairs);
function terminalPairGoals(){
  if(!fs.existsSync(terminalPairs))return [];
  return fs.readdirSync(terminalPairs).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).map(n=>{
    const f=new URL(n,terminalPairs),g=read(f);
    assert(g.goal==='terminal'&&valid(g.root)&&Array.isArray(g.tasks)&&g.tasks.length===2&&g.tasks.every(valid)&&g.tasks[0]<g.tasks[1]);
    assert.equal(terminalPairFile(g.root,g.tasks).href,f.href);
    return g;
  });
}
// An existing terminal goal already receives continuation budget as the line advances.
export function ensureTerminalReplyPair({root,binding,tasks}){
  assert(valid(root)&&valid(binding)&&tasks.length===2&&tasks.every(valid)&&tasks[0]!==tasks[1]);
  const sorted=[...tasks].sort(),file=terminalPairFile(root,sorted);
  if(fs.existsSync(file)){
    assert.deepEqual(read(file),{goal:'terminal',root,binding,tasks:sorted});
    if(fs.existsSync(pairBudgets)){
      const db=new DatabaseSync(fileURLToPath(pairBudgets),{readOnly:true});
      try{
        db.exec('PRAGMA busy_timeout=5000');
        if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='budget'").get()&&
          db.prepare('SELECT 1 FROM budget WHERE root=? AND a=? AND b=?').get(root,...sorted))return true;
      }finally{db.close();}
    }
  }
  return requestReplyPairBudget({root,tasks,untilTerminal:true})?.untilTerminal===true;
}
export function requestReplyPairBudget({root,tasks,through,untilTerminal=false}){
  const pair=matchingReplyRequests(root,tasks);
  if(!pair||typeof untilTerminal!=='boolean'||(untilTerminal?through!==undefined:!Array.isArray(through)||through.length!==2))return null;
  const branches=pair.map((q,i)=>{
    const first=q.seed.at(-1).postStateRevision,p=originalReplyProgress(q.task,q),current=p.revision??first;
    return {task:q.task,target:untilTerminal?current+(p.status==='terminal'?0:8):through[i],first,current};
  });
  if(branches.some(b=>!Number.isSafeInteger(b.target)||b.target<b.first||b.target>b.current+8))return null;
  const [a,b]=branches.slice().sort((a,b)=>a.task.localeCompare(b.task));
  const db=new DatabaseSync(fileURLToPath(pairBudgets));
  try{
    db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS budget (root TEXT, a TEXT, b TEXT, untilA INTEGER NOT NULL, untilB INTEGER NOT NULL, PRIMARY KEY(root,a,b))');
    const saved=db.prepare('INSERT INTO budget VALUES (?,?,?,?,?) ON CONFLICT(root,a,b) DO UPDATE SET untilA=max(untilA,excluded.untilA),untilB=max(untilB,excluded.untilB) RETURNING untilA,untilB').get(root,a.task,b.task,a.target,b.target);
    const file=terminalPairFile(root,tasks);
    if(untilTerminal){
      const goal={goal:'terminal',root,binding:pair[0].binding,tasks:[a.task,b.task]};
      fs.mkdirSync(terminalPairs,{recursive:true});
      if(fs.existsSync(file))assert.deepEqual(read(file),goal);else writeJson(file,goal,{flush:true});
    }
    return {root,tasks,untilTerminal:fs.existsSync(file),through:tasks.map(t=>t===a.task?saved.untilA:saved.untilB)};
  }finally{db.close();}
}
export function nextRequestedReplyBudget(skip=new Set()){
  if(!fs.existsSync(pairBudgets))return null;
  const db=new DatabaseSync(fileURLToPath(pairBudgets),{readOnly:true});let rows;
  try{
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='budget'").get())return null;
    rows=db.prepare('SELECT root,a,b,untilA,untilB FROM budget').all();
  }finally{db.close();}
  const goals=new Map(terminalPairGoals().map(g=>[hash([g.root,g.tasks]),g]));
  const ready=[],states=new Map();
  for(const row of rows){
    const goal=goals.get(hash([row.root,[row.a,row.b]]));
    for(const [task,target] of [[row.a,row.untilA],[row.b,row.untilB]]){
      if(skip.has(task))continue;
      if(!states.has(task)){const q=originalReplyRequest(task);states.set(task,{q,p:originalReplyProgress(task,q)});}
      const {q,p}=states.get(task);assert.equal(q.root,row.root);
      const hand=p.revision??q.seed.at(-1).postStateRevision;
      const through=goal?Math.max(target,hand+8):target;
      if(goal)assert.equal(goal.binding,q.binding);
      if(hand>=through||!['queued','waiting_for_budget'].includes(p.status)||p.recovery?.latestReceipt>p.recovery?.verifiedThrough)continue;
      ready.push({task,hand,through,steps:Math.min(8,through-hand),...(goal?{untilTerminal:true,pair:goal.tasks,root:goal.root}:{})});
    }
  }
  return ready.sort((a,b)=>a.hand-b.hand||b.through-a.through||a.task.localeCompare(b.task))[0]??null;
}

export function requestedOriginalReplies(){
  if(!fs.existsSync(requests))return [];
  return fs.readdirSync(requests).filter(f=>/^[a-f0-9]{64}\.json$/.test(f)).map(f=>originalReplyRequest(f.slice(0,-5)));
}
function saveReplyRequest(selected,rootReceipt){
  const {binding,root,placement,reply}=selected,task=replyTask(binding,root,placement,reply);
  const file=new URL(task+'.json',requests);
  if(fs.existsSync(file))return {task,created:false};
  const record={task,...selected,trainingTruth:false};
  checkReplyRequest(record,task,rootReceipt);
  fs.mkdirSync(requests,{recursive:true});writeJson(file,record,{flush:true});
  return {task,created:true};
}
// A reply is eligible as soon as the native parent menu and its receipt are saved.
export function registerOpeningGroup(rootReceipt,prefix,group,receipts=group.receipts){
  const deploy=prefix[0],parent=prefix.at(-1);
  assert.equal(group.placement,deploy.journalHash);assert.equal(group.parent,parent.journalHash);
  assert.equal(group.state,parent.postStateHash);assert.notEqual(group.side,deploy.applyingSeatKey);
  const created=[];
  for(const r of receipts){
    if(receipts!==group.receipts)assert(group.receipts.some(saved=>saved.journalHash===r.journalHash));
    assert.equal(r.previousJournalHash,group.parent);assert.equal(r.applyingSeatKey,group.side);
    assert.equal(r.legalSpaceHash,group.menuHash);
    const entry=saveReplyRequest({root:rootReceipt.journalHash,binding:deploy.matchBindingHash,
      placement:deploy.journalHash,reply:r.journalHash,seed:[...prefix,r]},rootReceipt);
    if(entry.created)created.push(entry.task);
  }
  return created;
}
// Recover an interruption between publishing a signed menu and publishing its continuation.
export function reconcileOpeningReplyRequests(placements=null){
  const summary={groups:0,receipts:0,created:[]};
  if(!fs.existsSync(new URL('score-opening-comparison.public.json',folder)))return summary;
  const root=read(new URL('steps/2.json',folder)).receipt;
  for(const row of openingReplyRoots(placements)){
    assert.equal(row.root,root.journalHash);
    summary.created.push(...registerOpeningGroup(root,row.prefix,row.group));
    summary.groups++;summary.receipts+=row.group.receipts.length;
  }
  return summary;
}
export function openingReplyContinuationCoverage(root,binding){
  const counts={menus:0,signed:0,registered:0,advanced:0,terminal:0,refereeRejected:0,pendingRuling:0};
  for(const row of openingReplyRoots()){
    assert.equal(row.root,root);assert.equal(row.binding,binding);counts.menus++;
    for(const r of row.group.receipts){
      signedEdge(r,row.prefix.at(-1));counts.signed++;
      const task=replyTask(binding,root,row.placement,r.journalHash);
      if(!fs.existsSync(new URL(task+'.json',requests)))continue;
      const request=originalReplyRequest(task);assert.equal(request.seed.at(-1).journalHash,r.journalHash);
      const line=originalReplyProgress(task,request);counts.registered++;
      if(line.revision>r.postStateRevision)counts.advanced++;
      if(line.status==='terminal')counts.terminal++;
      if(line.status==='referee_rejected')counts.refereeRejected++;
      if(line.status==='terminal_pending_ruling')counts.pendingRuling++;
    }
  }
  return counts;
}
export function requestOriginalReply({root,placement,reply}){
  if(![root,placement,reply].every(valid))return null;
  const selected=signedOpeningReply(root,placement,reply);
  if(!selected)return null;
  const {task}=saveReplyRequest(selected,read(new URL('steps/2.json',folder)).receipt);
  return originalReplyProgress(task,originalReplyRequest(task));
}
