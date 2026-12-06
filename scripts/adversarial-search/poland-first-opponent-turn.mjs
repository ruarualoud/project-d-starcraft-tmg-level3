import {openingStatusBudget} from './poland-opening-status-budget.mjs';
import {opponentBudgets,storeOpponentBudget} from './poland-opponent-budgets.mjs';
import {opponentGridStatus} from './poland-opponent-position-grid.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {originalChoiceRequest,originalChoiceStatus,originalChoicesAt} from './poland-original-choice-requests.mjs';
import {originalReplyRequest,originalReplyProgress} from './poland-opening-reply-requests.mjs';
import {signedLineEdge} from './poland-original-opening-replies.mjs';
import {readOriginalLineStatus} from './poland-original-line-ledger.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {originalGraph,hasOriginalValueAudit,describeOriginalAction} from './poland-original-graph-replay.mjs';

const match=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const valid=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);

export function firstOpponentTurn(request,progress){
  const first=request.receipt??request.seed.at(-1),folder=new URL('original-score-lines/'+request.task+'/',match);
  if(!(progress.revision>first.postStateRevision))return null;
  const ledger=readOriginalLineStatus(folder,request),path=[first];
  const offset=ledger.steps[0].revision;
  assert.equal(ledger.steps[first.postStateRevision-offset]?.journal,first.journalHash);
  for(let n=first.postStateRevision+1;n<=progress.revision;n++){
    const {receipt}=JSON.parse(fs.readFileSync(new URL(n+'.json',folder)));
    assert.equal(ledger.steps[n-offset]?.journal,receipt.journalHash);
    const prior=path.at(-1);signedLineEdge(receipt,prior);assert.deepEqual(receipt.preGameClock,prior.postGameClock);
    if(receipt.applyingSeatKey!==first.applyingSeatKey)return {path,prior,receipt,folder};
    path.push(receipt);
  }
  return {path,prior:path.at(-1),receipt:null,folder};
}

export function firstOpponentEvidence({root,task}){
  if(!valid(root)||!valid(task))return null;
  const choice=fs.existsSync(new URL('original-graph-requests/'+task+'.json',match));
  if(!choice&&!fs.existsSync(new URL('original-reply-requests/'+task+'.json',match)))return null;
  const request=choice?originalChoiceRequest(task):originalReplyRequest(task);
  if(request.root!==root)return null;
  const progress=choice?originalChoiceStatus(request):originalReplyProgress(task,request);
  const turn=firstOpponentTurn(request,progress),selected=(request.receipt??request.seed.at(-1)).postStateRevision;
  const graph=turn?originalGraph():null;
  if(graph)assert.equal(graph.data.root,root);
  const audited=graph&&hasOriginalValueAudit(graph);
  const valueOf=(node,r)=>node?.actions.find(a=>a.action===r.proposalHash&&a.outcomes.some(o=>o.weight>0&&o.child===r.journalHash));
  const intervening=(turn?.path??[]).slice(1).map(r=>{
    const node=audited?graph.rows.get(r.previousJournalHash):null,observed=valueOf(node,r);
    if(node)assert.equal(node.state,r.preStateHash);
    const space=savedDecisionSpace(spaces,r.previousJournalHash)?.space;
    if(space){assert.equal(space.legalSpaceHash,r.legalSpaceHash);assert.equal(space.stateHash,r.preStateHash);assert.equal(space.sideKey,r.applyingSeatKey);}
    const abilities=openingStatusBudget(root,r.previousJournalHash,r.preStateHash,r.matchBindingHash);
    const alternatives=abilities?.attempts.filter(a=>a.status==='verified').map(a=>{
      const q=originalChoiceRequest(a.task);assert.equal(q.root,root);assert.equal(q.receipt.previousJournalHash,r.previousJournalHash);
      assert.equal(q.receipt.journalHash,a.receipt);assert.equal(q.receipt.proposalHash,a.action);
      const value=valueOf(node,q.receipt);
      return {task:a.task,receipt:a.receipt,ability:a.ability,payment:a.proposal.parameters.paymentCardInstanceIds,
        bounds:value?.bounds??null,bestFor:value?.bestFor??[]};
    })??[];
    return {hand:r.postStateRevision,parent:r.previousJournalHash,journal:r.journalHash,side:r.applyingSeatKey,kind:r.action.actionType,
      before:node?.bounds??null,observed:observed?.bounds??null,bestFor:observed?.bestFor??[],
      finite:space?.finiteActions.length??null,domains:space?.parameterDomains.length??null,
      abilities:[...new Set(space?.parameterDomains.map(d=>d.abilityName).filter(Boolean)??[])],alternatives,
      abilityDomains:abilities?.domains??[]};
  });
  if(!turn?.receipt)return {selected,status:progress.status,through:progress.revision??selected,intervening,reply:null};
  const {receipt,prior}=turn;
  const packet=savedDecisionSpace(spaces,prior.journalHash),space=packet?.space;
  if(space){
    assert.equal(space.legalSpaceHash,receipt.legalSpaceHash);assert.equal(space.stateHash,receipt.preStateHash);
    assert.equal(space.sideKey,receipt.applyingSeatKey);assert.equal(space.matchBindingHash,receipt.matchBindingHash);
  }
  const seen=new Set(),finite=new Set(),domains=new Set();
  const node=audited?graph.rows.get(prior.journalHash):null;
  if(node)assert.equal(node.state,receipt.preStateHash);
  const options=[];
  for(const entry of [{receipt,task},...originalChoicesAt(root,prior.journalHash)]){
    const r=entry.receipt;
    if(seen.has(r.journalHash))continue;
    signedLineEdge(r,prior);assert.equal(r.legalSpaceHash,receipt.legalSpaceHash);
    assert.equal(r.applyingSeatKey,receipt.applyingSeatKey);assert.deepEqual(r.preGameClock,receipt.preGameClock);
    seen.add(r.journalHash);
    if(r.proposal.kind==='finite'){
      if(space)assert(space.finiteActions.some(a=>a.actionKey===r.proposal.actionKey));
      finite.add(r.proposal.actionKey);
    }else{
      if(space)assert(space.parameterDomains.some(d=>d.domainId===r.proposal.domainId));
      domains.add(r.proposal.domainId);
    }
    const action=valueOf(node,r);
    options.push({...describeOriginalAction(r),task:entry.task,bounds:action?.bounds??null,bestFor:action?.bestFor??[],
      sampledChance:!!r.chanceReveal,observed:r.journalHash===receipt.journalHash});
  }
  const requested=opponentBudgets(root).find(b=>b.task===task);
  if(requested)assert.equal(requested.parent,prior.journalHash);
  return {selected,status:progress.status,through:progress.revision,intervening,requestedThrough:requested?.through??null,reply:{hand:receipt.postStateRevision,side:receipt.applyingSeatKey,
    parent:prior.journalHash,menu:receipt.legalSpaceHash,grid:opponentGridStatus(root,prior.journalHash,receipt.proposalHash,receipt.journalHash,true),before:node?.bounds??null,observed:receipt.proposalHash,
    finiteTried:finite.size,finiteTotal:space?.finiteActions.length??null,domainsTried:domains.size,domainsTotal:space?.parameterDomains.length??null,options}};
}

export function requestOpponentBudget({root,task,parent,through}){
  const x=firstOpponentEvidence({root,task}),r=x?.reply;
  if(!r||r.parent!==parent||!Number.isSafeInteger(through)||through<0)return null;
  const observed=r.options.find(o=>o.observed),current=r.grid?.through??0;
  const limit=observed.kind==='deploy'?Math.min(current+8,r.grid?r.grid.capacity:Infinity):0;
  const existing=x.requestedThrough??0;
  if(through>Math.max(limit,existing))return null;
  return storeOpponentBudget(root,task,parent,through);
}

export function firstOpponentBudgetReport(root){
  return opponentBudgets(root).map(b=>{
    const x=firstOpponentEvidence({root,task:b.task}),r=x?.reply;
    assert(r&&r.parent===b.parent);
    return {task:b.task,parent:r.parent,selected:x.selected,hand:r.hand,side:r.side,target:b.through,
      finiteTried:r.finiteTried,finiteTotal:r.finiteTotal,domainsTried:r.domainsTried,domainsTotal:r.domainsTotal,
      actions:new Set(r.options.map(o=>o.hash)).size,grid:r.grid,
      strongest:r.options.filter(o=>o.bestFor.includes(r.side)).map(o=>o.journal)};
  });
}
