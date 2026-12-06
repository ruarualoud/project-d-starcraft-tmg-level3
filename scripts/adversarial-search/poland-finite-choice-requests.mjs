import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalChoiceRequest,originalChoiceStatus,originalChoicesAt} from './poland-original-choice-requests.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,hasOriginalValueAudit,reachedEndings,terminalFrontiersAfter} from './poland-original-graph-replay.mjs';
import {savedForcedEndingChoice} from './poland-forced-ending-choice.mjs';
import {readOriginalMenu} from './poland-original-menu-proof.mjs';
import {endingOptions} from './poland-ending-menu.mjs';
import {casualtySelectionModels} from './poland-casualty-evidence.mjs';
import {savedReactionArmour} from './poland-reaction-armour-comparison.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';

const match=new URL('equipped-match/',directory),requests=new URL('finite-forks/requests/',match);
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const unknown={player1:['0/1','1/1'],player2:['0/1','1/1']};

export function finiteChoiceRequests(){
  if(!fs.existsSync(requests))return [];
  return fs.readdirSync(requests).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort().map(n=>{
    const r=JSON.parse(fs.readFileSync(new URL(n,requests)));
    assert.equal(n,hash([r.root,r.parent,r.action])+'.json');return r;
  });
}

export function finiteContinuation(line){
  if(!line?.continuationTask)return null;
  const req=originalChoiceRequest(line.continuationTask),last=line.steps.at(-1);
  assert.equal(req.root,line.root);assert.equal(req.receipt.journalHash,last.journal);
  assert.equal(req.receipt.postStateRevision,last.hand);assert.equal(req.receipt.matchBindingHash,line.binding);
  return originalChoiceStatus(req);
}

export function finiteRequestedProgress(graph,valuesVerified=false){
  const rows=new Map(graph.coverage.map(p=>[p.journal,p])),rootRevision=rows.get(graph.root).revision,menus=new Map();
  return finiteChoiceRequests().map(q=>{
    assert.equal(q.root,graph.root);assert.equal(q.binding,graph.binding);
    const p=rows.get(q.parent);
    let menu=menus.get(q.parent);
    if(!menu){
      const proof=readOriginalMenu(q.parent);assert.equal(proof.menu.binding,q.binding);
      menu={proof,options:new Map(endingOptions(proof.menu).map(o=>[hash(o.proposal),o]))};menus.set(q.parent,menu);
    }
    const option=menu.options.get(q.action);assert(option);
    if(p?.declaredLegalActions)assert(p.declaredLegalActions.includes(q.action));
    const id=hash([q.root,q.parent,q.action]),dest=new URL('finite-forks/'+id+'.json',match);
    const line=fs.existsSync(dest)?JSON.parse(fs.readFileSync(dest)):null,a=p?.actions.find(o=>o.action===q.action);
    if(line){assert.equal(line.parent,q.parent);assert.equal(line.action,q.action);assert.equal(line.id,id);}
    const last=line?.steps.at(-1),first=line?.steps[0],receipt=a?.outcomes[0].child;
    if(first&&receipt)assert(a.outcomes.some(o=>o.child===first.journal));
    const follow=finiteContinuation(line),head=follow?.journal??last?.journal,end=head&&graph.endings.find(e=>e.journal===head);
    if(end)assert.equal(end.revision,follow?.revision??last.hand);
    const proof=menu.proof,revision=proof.witness.preStateRevision;
    const finite=proof.finiteActions.find(f=>f.actionKey===option.proposal.actionKey);
    const bounds=valuesVerified&&a?a.bounds:unknown;
    const exact=!!a&&valuesVerified&&Object.values(bounds).every(([lo,hi])=>lo===hi);
    return {id,root:q.root,parent:q.parent,action:q.action,side:proof.menu.side,hand:revision+1,step:revision-rootRevision,
      legal:proof.actions.length,tried:p?.actions.length??0,source:proof.witness.journalHash,receipt:receipt??null,
      unit:option.piece,ability:option.ability,payment:option.proposal.parameters?.paymentCardInstanceIds,
      firstActor:finite?.action.chosenFirstActorSideKey,head:follow?.revision??last?.hand??(receipt?revision+1:null),
      status:follow?.status??line?.status??(exact?'verified_value':receipt?'signed':'queued'),bounds,exact,end:end??null};
  });
}

function latestCasualtyFork(root,parent,graph){
  const file=new URL('casualty-replies/'+parent+'/choices.public.json',match);
  if(!fs.existsSync(file))return null;
  const group=JSON.parse(fs.readFileSync(file));
  assert.equal(group.root,root);assert.equal(group.parent,parent);assert.equal(group.binding,graph.data.binding);
  assert.equal(group.rows.length,group.legal);
  const recorded=group.rows.filter(r=>r.recorded);assert.equal(recorded.length,1);
  const line=recorded[0].task;assert(hex(line));
  const folder=new URL('original-score-lines/'+line+'/',match);
  const readAt=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',folder))).receipt;
  const source={receipt:readAt(group.hand-1),file:new URL((group.hand-1)+'.deflate',folder)};
  const moves=new Map();
  for(const move of group.rows){
    const req=move.recorded?null:originalChoiceRequest(move.task);
    if(req)assert.equal(req.root,root);
    const r=req?.receipt??readAt(group.hand);
    if(move.recorded){
      const {journalHash,refereeSignature,audit,...receipt}=r;
      assert(verifyPolandReceipt(receipt,refereeSignature));assert.equal(hash({receipt,refereeSignature}),journalHash);
      assert.equal(hash(r.proposal),r.proposalHash);
    }
    assert.equal(r.applyingSeatKey,group.side);assert.equal(r.postStateRevision,group.hand);
    assert.equal(r.journalHash,move.receipt);assert.equal(r.proposalHash,move.action);
    assert.equal(r.previousJournalHash,parent);assert.equal(r.preStateHash,group.state);
    assert.equal(r.matchBindingHash,group.binding);assert.equal(r.postStateHash,move.state);
    assert.equal(r.proposal.parameters.casualtySelectionHash,move.selection);
    moves.set(move.action,move);
  }
  return {group,moves,source};
}

export function finiteChoiceMenu({root,parent},graph=originalGraph()){
  if(!hex(root)||!hex(parent)||root!==graph?.data.root)return null;
  const live=latestCasualtyFork(root,parent,graph);
  const row=graph.rows.get(parent)??(live?{journal:parent,state:live.group.state,side:live.group.side,revision:live.group.hand-1,actions:[],bounds:unknown}:null);
  if(!row)return null;
  const proof=readOriginalMenu(parent);
  if(!proof)return null;
  assert.equal(proof.menu.state,row.state);assert.equal(proof.menu.side,row.side);
  assert.equal(proof.menu.binding,graph.data.binding);
  if(row.declaredLegalActions)assert.deepEqual([...proof.actions].sort(),[...row.declaredLegalActions].sort());
  if(live)assert.deepEqual([...proof.actions].sort(),[...live.moves.keys()].sort());
  const valuesVerified=graph.rows.has(parent)&&hasOriginalValueAudit(graph);
  const known=new Map(row.actions.map(a=>[a.action,a]));
  const outstanding=new Map();
  if(!live&&proof.actions.some(action=>!known.has(action)))for(const req of originalChoicesAt(root,parent)){
    const r=req.receipt;assert.equal(r.preStateHash,row.state);assert.equal(r.legalSpaceHash,proof.menu.legalSpace);
    assert(proof.actions.includes(r.proposalHash));outstanding.set(r.proposalHash,{receipt:r.journalHash,task:req.task});
  }
  const witnesses=reachedEndings(graph);
  const finite=new Map(proof.finiteActions.map(f=>[f.actionKey,f.action]));
  const modelSelections=casualtySelectionModels(graph,parent,proof,live?.source);
  const options=endingOptions(proof.menu).map(o=>{
    const action=hash(o.proposal),a=known.get(action),id=hash([root,parent,action]);
    const requestFile=new URL(id+'.json',requests),lineFile=new URL('finite-forks/'+id+'.json',match);
    const queued=fs.existsSync(requestFile),line=fs.existsSync(lineFile)?JSON.parse(fs.readFileSync(lineFile)):null;
    if(line){assert.equal(line.id,id);assert.equal(line.binding,graph.data.binding);}
    const recent=live?.moves.get(action)??outstanding.get(action);
    const first=a?.outcomes[0]?.child??recent?.receipt,last=line?.steps.at(-1),follow=finiteContinuation(line);
    if(recent&&a)assert.equal(first,recent.receipt);
    if(last&&graph.rows.has(last.journal))assert.equal(graph.rows.get(last.journal).state,last.state);
    const casualty=modelSelections?.get(o.proposal.parameters?.casualtySelectionHash);
    const evidence=savedForcedEndingChoice(root,graph.data.binding,parent,row.state,action,first);
    const local=valuesVerified?evidence:null;
    const signed=first??evidence?.proof.steps[0].journal;
    const bounds=local?local.proof.bounds:valuesVerified&&a?a.bounds:unknown;
    if(local&&a)for(const side of ['player1','player2']){
      const end=bounds[side][0]==='0/1'?0:1;
      assert.equal(a.bounds[side][end],bounds[side][end]);
    }
    return {action,id,kind:o.kind,unit:o.piece,ability:o.ability,parameters:o.proposal.parameters,...(casualty?{casualty}:{}),
      ...(evidence?.replayTask&&!graph.rows.has(signed)?{replayJob:evidence.replayTask}:recent&&!graph.rows.has(first)?{replayJob:recent.task}:{}),
      actionKey:o.proposal.actionKey,first:finite.get(o.proposal.actionKey)?.chosenFirstActorSideKey,
      frontiers:valuesVerified&&a&&!Object.values(bounds).every(([lo,hi])=>lo===hi)?terminalFrontiersAfter(graph,parent,action):[],
      reached:[...(witnesses.get(parent+'/'+action)?.values()??[])],
      ...(a?{coveredWeight:a.total-a.missing,totalWeight:a.total}:{}),
      ...(last?{progress:{hand:follow?.revision??last.hand,status:follow?.status??line.status,published:graph.rows.has(follow?.journal??last.journal),continuationTask:line.continuationTask??null}}:{}),
      ...(local?{forcedProof:{id:local.id,digest:local.digest,replayTask:local.replayTask,steps:local.proof.steps,terminal:local.proof.terminal}}:{}),
      bounds,bestFor:valuesVerified?(a?.bestFor??[]):[],receipt:signed??null,status:signed?'visited':line?.status??(queued?'queued':'untried')};
  });
  const {round,phase}=proof.witness.preGameClock;
  const tough=savedReactionArmour(root,parent);
  if(tough){
    assert.equal(tough.binding,graph.data.binding);assert.equal(tough.state,row.state);
    assert.deepEqual([tough.baseAction,tough.abilityAction].sort(),[...proof.actions].sort());
  }
  return {root,parent,binding:graph.data.binding,side:row.side,round,phase,hand:row.revision+1,valuesVerified,graphSha256:graph.sha256,before:valuesVerified?row.bounds:unknown,options,...(tough?{tough}: {})};
}

export function requestFiniteChoice({root,parent,action}){
  if(!hex(action))return null;
  const menu=finiteChoiceMenu({root,parent}),entry=menu?.options.find(o=>o.action===action);
  if(!entry)return null;
  if(entry.status==='untried'){
    fs.mkdirSync(requests,{recursive:true});
    writeJson(new URL(entry.id+'.json',requests),{binding:menu.binding,root,parent,action},{flush:true});
  }
  return {root,parent,action,id:entry.id,status:entry.status==='untried'?'queued':entry.status,
    receipt:entry.receipt,bounds:entry.bounds};
}
